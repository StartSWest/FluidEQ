/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  ClampToEdgeWrapping,
  DataTexture,
  LinearFilter,
  Matrix4,
  RGBAFormat,
  RedFormat,
  SRGBColorSpace,
  Texture,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
  type IUniform,
} from 'three';
import type { IScenePack } from 'common/scenePacks';
import {
  WORLD_SIGNALS,
  worldInstanceScopeNames,
  worldParamName,
  worldScopeNames,
  worldVarUniform,
} from 'common/sceneWorld';
import { SCENE_WORLD_DRAWN, SCENE_WORLD_PARAM } from 'common/sceneWorldFront';
import {
  SPECTRUM_TEXELS,
  WAVEFORM_TEXELS,
  uniformNameForParam,
} from 'common/sceneUniformContract';
import type {
  IExpressionRuntime,
  IExpressionScope,
} from 'common/worldExpression';
import { PALETTE_TEXELS, uniformNameForPalette } from 'common/scenePalette';
import { colourLinear, uniformNameForColour } from 'common/sceneColourControl';
import { SPECTRUM_FULL_TEXELS } from 'common/sceneSpectrumFull';
import type { ISceneFrame } from '../sceneGl';
import { createSpectrumFullOfFrame } from '../sceneSpectrumFullFrame';
import { createScenePaletteSlots } from '../scenePalettes';
import { HOME_CAMERA, NO_POINTER, NO_TAP } from '../sceneFrameRest';
import { createSlowSpectrum, frameSignals, frameStepMs } from '../sceneSignals';
import {
  FULL_VIEW,
  panelSize,
  placesByPixel,
  sizeAheadFor,
} from '../sceneView';
import { createFormula, type IWorldFormula } from './worldFormula';

/**
 * The music a world is given each frame, in the two forms it is read in: the
 * uniforms the shader contract names (for the sky and for every material's
 * GLSL), and the plain numbers the formulas run on.
 *
 * The same measurements, eased the same way, as the shader-only path
 * (`sceneGl.ts`): a scene that moves its sky and its pillars off the same
 * spectrum must see them move together.
 */

export interface IWorldInputs {
  /** By uniform name; materials and the sky share these very objects. */
  uniforms: Record<string, IUniform>;
  runtime: IExpressionRuntime;
  /** A second runtime for per-copy formulas, over `instanceEnv`. */
  instanceRuntime: IExpressionRuntime;
  instanceEnv: Float64Array;
  /** Where the per-copy names start in `instanceEnv`. */
  instanceBase: number;
  scope: IExpressionScope;
  instanceScope: IExpressionScope;
  /** The spectrum as last given, 0..255, for anything that keeps history. */
  spectrumBytes: Uint8Array;
  /** The viewer's turn of the camera as last given: yaw, pitch, zoom. */
  view: [number, number, number];
  /**
   * Palette `id`'s colour at `t` (contract 9), in linear light, into `out`;
   * false for a palette the scene does not have.
   */
  paletteColour(id: string, t: number, out: [number, number, number]): boolean;
  update(frame: ISceneFrame, width: number, height: number): void;
  settled(): boolean;
  dispose(): void;
}

const createLineTexture = (
  width: number,
  data: Uint8Array = new Uint8Array(width),
) => {
  const texture = new DataTexture(data, width, 1, RedFormat, UnsignedByteType);
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
};

/** Linear interpolation into bytes, as a sampler reads them, 0..1. */
const sampleBytes = (bytes: ArrayLike<number>, u: number, scale: number) => {
  const last = bytes.length - 1;
  const at = Math.min(1, Math.max(0, u)) * last;
  const low = Math.floor(at);
  const high = Math.min(last, low + 1);
  const t = at - low;
  return (bytes[low] + (bytes[high] - bytes[low]) * t) * scale;
};

/**
 * Linear interpolation into bytes whose texel CENTRES hold their positions,
 * as a fetch of `uSpectrumFull` reads them (`common/sceneSpectrumFull.ts`),
 * 0..1.
 */
const sampleCentres = (bytes: ArrayLike<number>, u: number, scale: number) => {
  const last = bytes.length - 1;
  const at = Math.min(last, Math.max(0, u * bytes.length - 0.5));
  const low = Math.floor(at);
  const high = Math.min(last, low + 1);
  const t = at - low;
  return (bytes[low] + (bytes[high] - bytes[low]) * t) * scale;
};

export const createWorldInputs = (
  pack: IScenePack,
  artwork: Texture | null,
): IWorldInputs => {
  const { world } = pack;
  /** The sky's GLSL and every material's, for what one of them reads. */
  const everySource = `${pack.source}${JSON.stringify(world ?? {})}`;
  const byPixel = placesByPixel(everySource);
  const paramIds = pack.params.map((param) => param.id);
  const varNames = (world?.vars ?? []).map((known) => known.name);
  const names = worldScopeNames(paramIds, varNames);
  const instanceNames = worldInstanceScopeNames(paramIds, varNames);
  const env = new Float64Array(names.length);
  const instanceEnv = new Float64Array(instanceNames.length);

  const spectrum = createLineTexture(SPECTRUM_TEXELS);
  const easedSpectrum = createSlowSpectrum();
  const slow = createLineTexture(SPECTRUM_TEXELS, easedSpectrum.bytes);
  const waveform = createLineTexture(WAVEFORM_TEXELS);
  // Contract 11: the whole spectrum, as the shader path hands it.
  const full = createLineTexture(SPECTRUM_FULL_TEXELS);
  const fullBytes = full.image.data as Uint8Array;
  const fullOf = createSpectrumFullOfFrame();
  const easedFull = createSlowSpectrum(SPECTRUM_FULL_TEXELS);
  const fullSlow = createLineTexture(SPECTRUM_FULL_TEXELS, easedFull.bytes);
  const spectrumBytes = spectrum.image.data as Uint8Array;
  const waveBytes = waveform.image.data as Uint8Array;
  // The contract always declares the artwork; a scene without one samples
  // a single black texel, which is what the shader-only path's unbound
  // unit reads as.
  const blank = new DataTexture(new Uint8Array(4), 1, 1);
  blank.needsUpdate = true;

  const sampler = {
    spectrum: (u: number) => sampleBytes(spectrumBytes, u, 1 / 255),
    slow: (u: number) => sampleBytes(easedSpectrum.values, u, 1 / 255),
    wave: (u: number) => sampleBytes(waveBytes, u, 1 / 255),
    full: (u: number) => sampleCentres(fullBytes, u, 1 / 255),
    slowFull: (u: number) => sampleCentres(easedFull.values, u, 1 / 255),
  };
  // Contract 9: what a colour read from a palette reads.
  const palettes = createScenePaletteSlots(pack);
  const runtime: IExpressionRuntime = {
    env,
    state: new Float64Array(1),
    stateBase: 0,
    dt: 0,
    ...sampler,
    palette: palettes.colourAt,
  };
  const instanceRuntime: IExpressionRuntime = {
    env: instanceEnv,
    state: new Float64Array(1),
    stateBase: 0,
    dt: 0,
    ...sampler,
    palette: palettes.colourAt,
  };

  const uniforms: Record<string, IUniform> = {
    uTime: { value: 0 },
    uResolution: { value: new Vector2(1, 1) },
    uLevel: { value: 0 },
    uBeat: { value: 0 },
    uBands: { value: new Vector3() },
    uAccent: { value: new Vector3(1, 1, 1) },
    uSceneFade: { value: 1 },
    uSpectrum: { value: spectrum },
    uSpectrumSlow: { value: slow },
    uSpectrumFull: { value: full },
    uSpectrumFullSlow: { value: fullSlow },
    uSpectrumFullData: { value: new Vector2() },
    uMusicAccent: { value: new Vector2() },
    uMusicRun: { value: new Vector2() },
    uWaveform: { value: waveform },
    uArtwork: { value: artwork ?? blank },
    uSpectrumRect: { value: new Vector4(0, 1, 0, 1) },
    uRhythm: { value: new Vector4() },
    uDrums: { value: new Vector3() },
    uSong: { value: new Vector4() },
    uStereo: { value: new Vector2() },
    uVoice: { value: new Vector3() },
    uPointer: { value: new Vector4(...NO_POINTER) },
    uTap: { value: new Vector4(...NO_TAP) },
    uCamera: { value: new Vector3(...HOME_CAMERA) },
    // Half the panel's height, for a point's size at a distance
    // (`buildPointsMaterial`).
    uWorldPointScale: { value: 1 },
    // The camera as the band measures it, written once the graph fit has
    // run (`worldGraphCamera.ts`): a graph world solves its heights by it.
    // Zeros until then, as an older FluidEQ hands it: the hook keeps its own
    // placement rather than solve through an identity no camera has.
    uWorldGraphCamera: { value: new Matrix4().makeScale(0, 0, 0) },
    // Where the scene's panel stands on the canvas (`sceneView.ts`): the
    // composite reads its sky and its vignette across the panel, and the
    // world's own picture across the canvas.
    fqw_view: { value: new Vector4(...FULL_VIEW) },
  };
  pack.params.forEach((param) => {
    uniforms[uniformNameForParam(param.id)] = { value: param.value };
  });
  // Contract 9: each single colour a vec3 in linear light, the renderer's.
  const colourSlots = (pack.colours ?? []).map((colour) => {
    const uniform: IUniform = {
      value: new Vector3(...colourLinear(colour.value)),
    };
    uniforms[uniformNameForColour(colour.id)] = uniform;
    return {
      id: colour.id,
      fallback: colour.value,
      hex: colour.value,
      uniform,
    };
  });
  // Contract 9: each palette a 256x1 row the GPU decodes from sRGB, so the
  // sky and every material read it in linear light, as the flat path does.
  const paletteTextures = palettes.slots.map((slot) => {
    const texture = new DataTexture(
      slot.texels,
      PALETTE_TEXELS,
      1,
      RGBAFormat,
      UnsignedByteType,
    );
    texture.colorSpace = SRGBColorSpace;
    texture.minFilter = LinearFilter;
    texture.magFilter = LinearFilter;
    texture.wrapS = ClampToEdgeWrapping;
    texture.wrapT = ClampToEdgeWrapping;
    texture.generateMipmaps = false;
    texture.needsUpdate = true;
    uniforms[uniformNameForPalette(slot.id)] = { value: texture };
    return { id: slot.id, texture };
  });
  varNames.forEach((name) => {
    uniforms[worldVarUniform(name)] = { value: 0 };
  });

  const scope = { names };
  // Each variable reads those before it: compiled against the whole scope,
  // evaluated in order, so a later name is still 0 when an earlier one runs.
  const vars: { index: number; formula: IWorldFormula; uniform: IUniform }[] = (
    world?.vars ?? []
  ).map((known) => ({
    index: names.indexOf(known.name),
    formula: createFormula(known.value, runtime, scope),
    uniform: uniforms[worldVarUniform(known.name)],
  }));
  const paramSlots = pack.params.map((param) => ({
    id: param.id,
    fallback: param.value,
    index: names.indexOf(worldParamName(param.id)),
    uniform: uniforms[uniformNameForParam(param.id)],
  }));
  const slots = Object.fromEntries(
    WORLD_SIGNALS.map((name) => [name, names.indexOf(name)]),
  ) as Record<(typeof WORLD_SIGNALS)[number], number>;
  /** Consecutive signals from `first`, set from `values` in order. */
  const setRun = (
    first: (typeof WORLD_SIGNALS)[number],
    values: readonly number[],
  ) => {
    env.set(values, slots[first]);
  };

  const view: [number, number, number] = [...HOME_CAMERA];
  let previousTime: number | undefined;

  return {
    uniforms,
    runtime,
    instanceRuntime,
    instanceEnv,
    instanceBase: names.length,
    scope,
    instanceScope: { names: instanceNames },
    spectrumBytes,
    view,
    paletteColour: palettes.colourAt,
    update: (frame, width, height) => {
      colourSlots.forEach((slot) => {
        const hex = frame.colours?.[slot.id] ?? slot.fallback;
        if (hex !== slot.hex) {
          slot.hex = hex;
          (slot.uniform.value as Vector3).set(...colourLinear(hex));
        }
      });
      // Before the formulas run, so a colour read from a palette this frame
      // is this frame's palette.
      palettes.update(frame.palettes).forEach((slot) => {
        const painted = paletteTextures.find((each) => each.id === slot.id);
        if (painted) {
          painted.texture.needsUpdate = true;
        }
      });
      const elapsed = frameStepMs(frame, previousTime);
      spectrumBytes.set(frame.spectrum.subarray(0, SPECTRUM_TEXELS));
      waveBytes.set(frame.waveform.subarray(0, WAVEFORM_TEXELS));
      easedSpectrum.ease(frame.spectrum, elapsed);
      previousTime = frame.timeSeconds;
      const heardFull = fullOf(frame);
      fullBytes.set(heardFull.texels.subarray(0, SPECTRUM_FULL_TEXELS));
      easedFull.ease(heardFull.texels, elapsed);
      (uniforms.uSpectrumFullData.value as Vector2).set(...heardFull.data);
      spectrum.needsUpdate = true;
      slow.needsUpdate = true;
      full.needsUpdate = true;
      fullSlow.needsUpdate = true;
      waveform.needsUpdate = true;

      uniforms.uTime.value = frame.timeSeconds;
      // The panel's, as the flat path gives it (`sceneGl.ts`): the camera
      // frames the panel and widens round it, so a point is the size it is
      // in the graph and the sky is worked out at the graph's aspect.
      const panelView = frame.view ?? FULL_VIEW;
      const panel = panelSize(width, height, panelView);
      const ahead = sizeAheadFor(byPixel, frame.sizeAhead);
      (uniforms.uResolution.value as Vector2).set(
        panel.width * ahead,
        panel.height * ahead,
      );
      uniforms.uWorldPointScale.value = panel.height * 0.5;
      (uniforms.fqw_view.value as Vector4).set(...panelView);
      uniforms.uLevel.value = frame.level;
      uniforms.uBeat.value = frame.beat;
      (uniforms.uBands.value as Vector3).set(...frame.bands);
      (uniforms.uAccent.value as Vector3).set(...frame.accent);
      uniforms.uSceneFade.value = frame.fade;
      (uniforms.uMusicAccent.value as Vector2).set(...frame.musicAccent);
      (uniforms.uMusicRun.value as Vector2).set(...frame.musicRun);
      (uniforms.uSpectrumRect.value as Vector4).set(
        ...(frame.spectrumRect ?? [0, 1, 0, 1]),
      );
      // As the shader-only path fills them (`sceneSignals.ts`).
      const signals = frameSignals(frame);
      [view[0], view[1], view[2]] = signals.camera;
      (uniforms.uRhythm.value as Vector4).set(...signals.rhythm);
      (uniforms.uDrums.value as Vector3).set(...signals.drums);
      (uniforms.uSong.value as Vector4).set(...signals.song);
      (uniforms.uStereo.value as Vector2).set(...signals.stereo);
      (uniforms.uVoice.value as Vector3).set(...signals.voice);
      (uniforms.uPointer.value as Vector4).set(...signals.pointer);
      (uniforms.uTap.value as Vector4).set(...signals.tap);
      (uniforms.uCamera.value as Vector3).set(...view);

      const dt = elapsed / 1000;
      runtime.dt = dt;
      instanceRuntime.dt = dt;
      env[slots.time] = frame.timeSeconds;
      env[slots.dt] = dt;
      env[slots.level] = frame.level;
      env[slots.beat] = frame.beat;
      [env[slots.bass], env[slots.mid], env[slots.treble]] = frame.bands;
      [env[slots.accent], env[slots.accentId]] = frame.musicAccent;
      [env[slots.run], env[slots.runSpeed]] = frame.musicRun;
      // The panel's, like `uResolution` and the camera above: under the
      // Backdrop the canvas is the window, and a formula that framed itself
      // by the canvas disagreed with the camera it was framing for.
      env[slots.aspect] = panel.width / Math.max(1, panel.height);
      setRun('beatPhase', signals.rhythm);
      setRun('drumKick', signals.drums);
      setRun('songIntensity', signals.song);
      setRun('stereoPan', signals.stereo);
      setRun('voiceOpen', signals.voice);
      setRun('pointerX', signals.pointer);
      setRun('tapX', signals.tap);
      setRun('viewYaw', view);
      paramSlots.forEach((param) => {
        // These inputs exist only while the world is drawn: here the
        // world-in-front control says so, whatever the frame carries, so the
        // sky leaves out the subject the world is showing.
        const value =
          param.id === SCENE_WORLD_PARAM
            ? SCENE_WORLD_DRAWN
            : (frame.params[param.id] ?? param.fallback);
        env[param.index] = value;
        param.uniform.value = value;
      });
      vars.forEach((known) => {
        const value = known.formula.value();
        env[known.index] = value;
        known.uniform.value = value;
      });
      instanceEnv.set(env);
    },
    settled: () => easedSpectrum.settled() && easedFull.settled(),
    dispose: () => {
      spectrum.dispose();
      slow.dispose();
      full.dispose();
      fullSlow.dispose();
      waveform.dispose();
      blank.dispose();
      paletteTextures.forEach((palette) => palette.texture.dispose());
    },
  };
};
