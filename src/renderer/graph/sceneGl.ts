import type { ISceneFraming } from 'common/sceneFraming';
import type { IScenePack } from 'common/scenePacks';
import type { ISceneRhythm } from 'common/sceneRhythm';
import type { IWorldReport, TWorldNote } from 'common/worldNotes';
import {
  assembleFragmentSource,
  SPECTRUM_TEXELS,
  uniformNameForParam,
  WAVEFORM_TEXELS,
} from 'common/sceneUniformContract';
import {
  PALETTE_TEXELS,
  uniformNameForPalette,
  type IScenePaletteValue,
} from 'common/scenePalette';
import { colourLinear, uniformNameForColour } from 'common/sceneColourControl';
import { createSlowSpectrum, frameSignals, frameStepMs } from './sceneSignals';
import { createSpectrumFullGl } from './sceneSpectrumFullGl';
import type { ISceneSpectrumFull } from './sceneSpectrumFullFrame';
import { createScenePaletteSlots } from './scenePalettes';
import { framedFrame } from './sceneFramingView';
import {
  FULL_VIEW,
  panelSize,
  placesByPixel,
  sizeAheadFor,
  type TSceneView,
} from './sceneView';
import { SCENE_CONTEXT_ATTRIBUTES } from './sceneHealth';
import { linkSceneProgram } from './sceneCompile';
import { markSceneStep, timeSceneStep } from './sceneLoadMarks';
import compileWorldScene from './sceneWorldLoader';
import type { IEngineLookInput } from './engineLooks/engineLookInput';
import { createLookGl } from './engineLooks/lookGl';

/**
 * The GL side of a scene: one program, audio textures, optional artwork, one triangle.
 *
 * Deliberately no library. The whole surface is a fullscreen fragment shader
 * with a dozen uniforms, and a wrapper would be the largest new dependency in
 * the tree for a hundred lines of setup this file does once.
 *
 * NOT UNIT-TESTED, by decision. jsdom answers null for every context, and a
 * fake `WebGL2RenderingContext` would test the fake. Everything on either side
 * of this file is tested; this file is verified by looking at the window.
 */

export interface ISceneFrame {
  timeSeconds: number;
  deltaMs?: number;
  level: number;
  beat: number;
  bands: readonly [number, number, number];
  /**
   * The big musical moment as the listener heard it: its envelope 0..1 and
   * the number of the moment, for a scene that wants a fresh seed each time.
   * Derived here from beats once, which made it a beat every five seconds
   * rather than a moment.
   */
  musicAccent: readonly [number, number];
  /** The flywheel the music winds: turns (inside one), and turns a second. */
  musicRun: readonly [number, number];
  accent: readonly [number, number, number];
  fade: number;
  /**
   * Whether anything is being played to the scene: the music, or the
   * Studio's made-up music. Not silence, and not a desktop's calm motion,
   * which nobody plays. A scene played nothing for a while rests
   * (`sceneRest.ts`), in every place alike. Never handed to a scene; absent
   * where nothing is played at all (a still, the lamps).
   */
  playing?: boolean;
  spectrum: Uint8Array;
  /**
   * Contract 11: the whole spectrum, 10 Hz to wherever the measurement
   * stops (`common/sceneSpectrumFull.ts`). Absent where its producer
   * measured nothing wider than `spectrum`: that is laid on the full axis
   * instead, with nothing past 20 Hz-20 kHz (`sceneSpectrumFullFrame.ts`).
   */
  spectrumFull?: ISceneSpectrumFull;
  spectrumRect?: readonly [number, number, number, number];
  /**
   * Where the scene's panel stands on the canvas (`sceneView.ts`). Absent is
   * the panel filling it, which is everywhere but the Backdrop.
   */
  view?: TSceneView;
  /**
   * The size the scene is told, over this frame's own (`sceneSizeAhead`).
   * Absent is a picture told of the size it has.
   */
  sizeAhead?: number;
  /**
   * What the scene keeps in view on a panel narrower or wider than it was
   * composed for (`common/sceneFraming.ts`): its pack's, handed with each
   * frame so a save that changes only this is drawn at once, without the
   * program being built again. The draw frames the picture round the panel
   * (`framedFrame`); the scene never sees the field.
   */
  framing?: ISceneFraming;
  waveform: Uint8Array;
  params: Readonly<Record<string, number>>;
  /**
   * Contract 9: the scene's palettes as the member has them, by id. Absent,
   * or a palette left out, is the pack's own colours. Its program makes its
   * textures again only when these differ from what it last drew.
   */
  palettes?: Readonly<Record<string, IScenePaletteValue>>;
  /**
   * Contract 9: the scene's single colours as the member has them, by id,
   * `#rrggbb`. Absent, or a colour left out, is the pack's own.
   */
  colours?: Readonly<Record<string, string>>;
  /**
   * Contract 8: the music's time and shape (`sceneRhythm.ts`). Absent on a
   * surface that hears no music of its own - a still, a lamp - and read as
   * nothing heard.
   */
  rhythm?: ISceneRhythm;
  /** Where the music leans, -1 left to 1 right, and how wide it is, 0..1. */
  stereo?: readonly [number, number];
  /**
   * The singing voice (`voiceReading.ts`): how open, the note (0 at 80 Hz to
   * 1 at 1 kHz), how sure. Absent where nothing is heard: no voice.
   */
  voice?: readonly [number, number, number];
  /** The pointer over the panel: x, y in uv, held 0..1, over the panel 0..1. */
  pointer?: readonly [number, number, number, number];
  /** The last tap: x, y in uv, seconds since (to the limit), how many so far. */
  tap?: readonly [number, number, number, number];
  /** The viewer's camera: yaw and pitch in radians, zoom (1 as authored). */
  camera?: readonly [number, number, number];
  /**
   * The music's own clock, in real seconds, which reduced motion does not
   * slow as it slows `timeSeconds`: the Studio's made-up music is played on
   * it, as real music would play. Never handed to a scene. Absent where the
   * two clocks are one (a still, the lamps).
   */
  musicSeconds?: number;
  /**
   * One of FluidEQ's own looks, laid out by the page (`engineLooks/`): what
   * its shader paints from. Absent for every other scene.
   */
  look?: IEngineLookInput;
}

export interface ISceneProgram {
  /** Upload this frame's measurement and draw one triangle. */
  draw(frame: ISceneFrame, width: number, height: number): void;
  isSettled(): boolean;
  /**
   * The musical accent's envelope as the scene last received it, 0..1. It is
   * derived here, not in the frame, so the Studio's meter reads it from here.
   */
  musicAccent(): number;
  /**
   * Gives back what the next frame can make again, while the window cannot
   * be seen: a 3D world's pictures are its largest use of the GPU's memory,
   * from 70 MB at 1080p to several hundred at 4K. A shader has nothing worth
   * giving back and leaves this out.
   */
  rest?(): void;
  /**
   * Renders once what every band of a still of `frame` lays down, a strip at
   * a time, before the bands are drawn (`sceneStillKeep.ts`), and what that
   * cost the GPU: a 3D world's scene, which a band only reveals. A shader
   * shades each band itself and leaves this out.
   */
  prepareStill?(
    frame: ISceneFrame,
    width: number,
    height: number,
  ): { spentMs: number; longestMs: number };
  dispose(): void;
}

/**
 * A scene's picture as a build is handed it: decoded already, or still being
 * decoded, so that the build can start its link and wait for the picture only
 * where the picture is needed (`decodeSceneArtwork`). The build only reads it;
 * whoever decoded it closes it once the build has settled.
 */
export type TSceneArtworkArrival =
  ImageBitmap | PromiseLike<ImageBitmap | undefined> | undefined;

export type TSceneCompileResult =
  | {
      ok: true;
      program: ISceneProgram;
      /**
       * What became of a pack's 3D world: drawn, or its shader drawn in its
       * place, and anything left out, for the scene's author.
       */
      world?: IWorldReport;
    }
  | { ok: false; log: string };

/** A world's own compile: its program, or why not, for its author. */
export type TWorldCompileResult =
  | { ok: true; program: ISceneProgram; notes: TWorldNote[] }
  | { ok: false; notes: TWorldNote[] };

export const createSceneContext = (
  canvas: HTMLCanvasElement | OffscreenCanvas,
): WebGL2RenderingContext | null => {
  try {
    return canvas.getContext(
      'webgl2',
      SCENE_CONTEXT_ATTRIBUTES,
    ) as WebGL2RenderingContext | null;
  } catch {
    return null;
  }
};

const createDataTexture = (
  gl: WebGL2RenderingContext,
  width: number,
): WebGLTexture | null => {
  const texture = gl.createTexture();
  if (!texture) {
    return null;
  }
  gl.bindTexture(gl.TEXTURE_2D, texture);
  // A row width that is not a multiple of four otherwise reads adjacent
  // memory as padding, silently. Both widths here happen to be, but the
  // assumption should not be load-bearing.
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.R8,
    width,
    1,
    0,
    gl.RED,
    gl.UNSIGNED_BYTE,
    null,
  );
  // LINEAR without mipmaps. `LINEAR_MIPMAP_*` on a texture with one level is
  // "incomplete" and samples pure black — the classic silent WebGL failure.
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
};

/**
 * The first texture unit a palette takes: 0 to 3 are the spectrum, the
 * waveform, the artwork and the eased spectrum.
 */
const PALETTE_FIRST_UNIT = 4;

const compileShaderScene = async (
  gl: WebGL2RenderingContext,
  pack: IScenePack,
  arriving: TSceneArtworkArrival,
  signal?: AbortSignal,
  /** Fired when no window is on screen to poll the link on (`linkSceneProgram`). */
  hurry?: AbortSignal,
): Promise<TSceneCompileResult> => {
  const { source, sourceLineOffset } = assembleFragmentSource(pack);

  // Linked first, the picture awaited only once the link is done: the two
  // run side by side, the link on the driver's threads and the decode on the
  // browser's image threads. Awaited the other way round, the decode of
  // Hanami's 3040x2702 picture and Alpine's 4096x2048 one (170-290 ms on
  // software GL) came before the link even started, which a cold Alpine or
  // Hanami then began 0.2-0.3 s late (harness, 2026-11-25).
  const linked = await timeSceneStep('link', () =>
    linkSceneProgram(gl, source, sourceLineOffset, signal, hurry),
  );
  if (!linked.ok) {
    return linked;
  }
  const { program } = linked;
  let artwork: ImageBitmap | undefined;
  try {
    artwork = await arriving;
  } catch (error) {
    gl.deleteProgram(program);
    throw error;
  }
  if (pack.artwork && !artwork) {
    gl.deleteProgram(program);
    return { ok: false, log: 'scene artwork was not decoded' };
  }

  const spectrumTexture = createDataTexture(gl, SPECTRUM_TEXELS);
  const waveformTexture = createDataTexture(gl, WAVEFORM_TEXELS);
  const slowLocation = gl.getUniformLocation(program, 'uSpectrumSlow');
  const slowTexture = slowLocation
    ? createDataTexture(gl, SPECTRUM_TEXELS)
    : null;
  // Contract 11, only for a scene that reads it.
  const full = createSpectrumFullGl(gl, program);
  if (
    !spectrumTexture ||
    !waveformTexture ||
    (slowLocation && !slowTexture) ||
    full === null
  ) {
    gl.deleteTexture(spectrumTexture);
    gl.deleteTexture(waveformTexture);
    gl.deleteTexture(slowTexture);
    full?.dispose();
    gl.deleteProgram(program);
    return { ok: false, log: 'could not create textures' };
  }

  const artworkTexture = artwork ? gl.createTexture() : null;
  if (artwork && !artworkTexture) {
    gl.deleteTexture(spectrumTexture);
    gl.deleteTexture(waveformTexture);
    gl.deleteTexture(slowTexture);
    full?.dispose();
    gl.deleteProgram(program);
    return { ok: false, log: 'could not create artwork texture' };
  }
  if (artwork && artworkTexture) {
    const uploadStartedAt = performance.now();
    gl.bindTexture(gl.TEXTURE_2D, artworkTexture);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      artwork,
    );
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);
    markSceneStep('artwork-upload', uploadStartedAt);
  }

  const location = (name: string) => gl.getUniformLocation(program, name);
  const uniforms = {
    time: location('uTime'),
    resolution: location('uResolution'),
    level: location('uLevel'),
    beat: location('uBeat'),
    musicAccent: location('uMusicAccent'),
    musicRun: location('uMusicRun'),
    bands: location('uBands'),
    accent: location('uAccent'),
    fade: location('uSceneFade'),
    spectrum: location('uSpectrum'),
    spectrumRect: location('uSpectrumRect'),
    waveform: location('uWaveform'),
    artwork: location('uArtwork'),
    rhythm: location('uRhythm'),
    drums: location('uDrums'),
    song: location('uSong'),
    stereo: location('uStereo'),
    voice: location('uVoice'),
    pointer: location('uPointer'),
    tap: location('uTap'),
    camera: location('uCamera'),
    view: location('uView'),
  };
  const paramLocations = pack.params.map((param) => ({
    id: param.id,
    location: location(uniformNameForParam(param.id)),
    fallback: param.value,
  }));
  // Contract 9: each single colour a vec3 in linear light, worked out again
  // only when the colour changes.
  const colourSlots = (pack.colours ?? []).map((colour) => ({
    id: colour.id,
    fallback: colour.value,
    location: location(uniformNameForColour(colour.id)),
    hex: '',
    linear: [0, 0, 0] as [number, number, number],
  }));
  // Contract 9: each palette a 256x1 SRGB8_ALPHA8 row on a unit of its own
  // after the four the contract's textures take, so the GPU hands the shader
  // linear light, filtered after decoding.
  const paletteSlots = createScenePaletteSlots(pack);
  const byPixel = placesByPixel(pack.source);
  const paletteTextures = paletteSlots.slots.map((slot, index) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + PALETTE_FIRST_UNIT + index);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.SRGB8_ALPHA8,
      PALETTE_TEXELS,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      slot.texels,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return {
      id: slot.id,
      texture,
      unit: PALETTE_FIRST_UNIT + index,
      location: location(uniformNameForPalette(slot.id)),
    };
  });

  // One of FluidEQ's own looks, which paints from the layout the page sends.
  const look = createLookGl(gl, program);
  // A vertex array is required in WebGL2 even with no attributes bound.
  const vao = gl.createVertexArray();
  const slow = createSlowSpectrum();
  let previousTime: number | undefined;
  // What the scene was last given, for the runner's own checks.
  let lastAccent = 0;

  return {
    ok: true,
    program: {
      draw: (frame, width, height) => {
        gl.viewport(0, 0, width, height);
        gl.useProgram(program);
        gl.bindVertexArray(vao);

        [lastAccent] = frame.musicAccent;
        if (uniforms.musicAccent) {
          gl.uniform2f(
            uniforms.musicAccent,
            frame.musicAccent[0],
            frame.musicAccent[1],
          );
        }
        if (uniforms.musicRun) {
          gl.uniform2f(uniforms.musicRun, frame.musicRun[0], frame.musicRun[1]);
        }

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, spectrumTexture);
        // `texSubImage2D`, never `texImage2D`: reallocating two textures sixty
        // times a second is what would make this approach expensive.
        gl.texSubImage2D(
          gl.TEXTURE_2D,
          0,
          0,
          0,
          SPECTRUM_TEXELS,
          1,
          gl.RED,
          gl.UNSIGNED_BYTE,
          frame.spectrum,
        );
        gl.uniform1i(uniforms.spectrum, 0);

        if (slowTexture) {
          slow.ease(frame.spectrum, frameStepMs(frame, previousTime));
          previousTime = frame.timeSeconds;
          gl.activeTexture(gl.TEXTURE3);
          gl.bindTexture(gl.TEXTURE_2D, slowTexture);
          gl.texSubImage2D(
            gl.TEXTURE_2D,
            0,
            0,
            0,
            SPECTRUM_TEXELS,
            1,
            gl.RED,
            gl.UNSIGNED_BYTE,
            slow.bytes,
          );
          gl.uniform1i(slowLocation, 3);
        }
        full?.upload(frame);

        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, waveformTexture);
        gl.texSubImage2D(
          gl.TEXTURE_2D,
          0,
          0,
          0,
          WAVEFORM_TEXELS,
          1,
          gl.RED,
          gl.UNSIGNED_BYTE,
          frame.waveform,
        );
        gl.uniform1i(uniforms.waveform, 1);
        if (artworkTexture) {
          gl.activeTexture(gl.TEXTURE2);
          gl.bindTexture(gl.TEXTURE_2D, artworkTexture);
          gl.uniform1i(uniforms.artwork, 2);
        }

        gl.uniform1f(uniforms.time, frame.timeSeconds);
        // The panel's size, not the canvas's: under the Backdrop the canvas
        // is the window and the scene is still framed by the graph.
        const view = frame.view ?? FULL_VIEW;
        const panel = panelSize(width, height, view);
        const ahead = sizeAheadFor(byPixel, frame.sizeAhead);
        gl.uniform2f(
          uniforms.resolution,
          panel.width * ahead,
          panel.height * ahead,
        );
        gl.uniform4f(uniforms.view, ...view);
        gl.uniform4f(
          uniforms.spectrumRect,
          ...(frame.spectrumRect ?? [0, 1, 0, 1]),
        );
        gl.uniform1f(uniforms.level, frame.level);
        gl.uniform1f(uniforms.beat, frame.beat);
        gl.uniform3f(
          uniforms.bands,
          frame.bands[0],
          frame.bands[1],
          frame.bands[2],
        );
        gl.uniform3f(
          uniforms.accent,
          frame.accent[0],
          frame.accent[1],
          frame.accent[2],
        );
        gl.uniform1f(uniforms.fade, frame.fade);
        const signals = frameSignals(frame);
        gl.uniform4f(uniforms.rhythm, ...signals.rhythm);
        gl.uniform3f(uniforms.drums, ...signals.drums);
        gl.uniform4f(uniforms.song, ...signals.song);
        gl.uniform2f(uniforms.stereo, ...signals.stereo);
        gl.uniform3f(uniforms.voice, ...signals.voice);
        gl.uniform4f(uniforms.pointer, ...signals.pointer);
        gl.uniform4f(uniforms.tap, ...signals.tap);
        gl.uniform3f(uniforms.camera, ...signals.camera);
        paramLocations.forEach(({ id, location: where, fallback }) => {
          gl.uniform1f(where, frame.params[id] ?? fallback);
        });
        colourSlots.forEach((slot) => {
          const hex = frame.colours?.[slot.id] ?? slot.fallback;
          if (hex !== slot.hex) {
            slot.hex = hex;
            slot.linear = colourLinear(hex);
          }
          gl.uniform3f(slot.location, ...slot.linear);
        });
        const repainted = paletteSlots.update(frame.palettes);
        paletteTextures.forEach((palette) => {
          gl.activeTexture(gl.TEXTURE0 + palette.unit);
          gl.bindTexture(gl.TEXTURE_2D, palette.texture);
          const slot = repainted.find((each) => each.id === palette.id);
          if (slot) {
            gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
            gl.texSubImage2D(
              gl.TEXTURE_2D,
              0,
              0,
              0,
              PALETTE_TEXELS,
              1,
              gl.RGBA,
              gl.UNSIGNED_BYTE,
              slot.texels,
            );
          }
          gl.uniform1i(palette.location, palette.unit);
        });

        if (!look) {
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        } else if (frame.look) {
          look.draw(frame.look, panel, uniforms.resolution);
        } else {
          // A look with no layout yet has nothing to paint: clear, not
          // whatever the target last held.
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
        }
      },
      dispose: () => {
        look?.dispose();
        gl.deleteVertexArray(vao);
        gl.deleteTexture(spectrumTexture);
        gl.deleteTexture(waveformTexture);
        gl.deleteTexture(artworkTexture);
        gl.deleteTexture(slowTexture);
        full?.dispose();
        paletteTextures.forEach((palette) => gl.deleteTexture(palette.texture));
        gl.deleteProgram(program);
      },
      isSettled: () => slow.settled() && (full?.settled() ?? true),
      musicAccent: () => lastAccent,
    },
  };
};

/**
 * A program that draws each frame framed as its scene asks (`framedFrame`):
 * a flat scene and a 3D world alike, whoever draws them - the graph, the
 * desktop, the Studio, a still.
 */
const framedProgram = (program: ISceneProgram): ISceneProgram => {
  const { prepareStill } = program;
  return {
    ...program,
    draw: (frame, width, height) =>
      program.draw(framedFrame(frame, width, height), width, height),
    ...(prepareStill
      ? {
          prepareStill: (frame, width, height) =>
            prepareStill(framedFrame(frame, width, height), width, height),
        }
      : {}),
  };
};

const framing = (result: TSceneCompileResult): TSceneCompileResult =>
  result.ok ? { ...result, program: framedProgram(result.program) } : result;

/**
 * The scene's program: its 3D world when it has one and this GPU can build
 * it (`world/worldProgram.ts`), and its shader otherwise — which is the scene
 * every FluidEQ before worlds draws from the same pack, so a world that
 * cannot be built here still leaves the scene its author made for that case.
 */
export const compileScene = async (
  gl: WebGL2RenderingContext,
  pack: IScenePack,
  /** Its picture, or the decode of it still under way, awaited only once needed. */
  artwork?: TSceneArtworkArrival,
  signal?: AbortSignal,
  /** Fired when no window is on screen to poll the link on (`linkSceneProgram`). */
  hurry?: AbortSignal,
): Promise<TSceneCompileResult> => {
  if (!pack.world) {
    return framing(await compileShaderScene(gl, pack, artwork, signal, hurry));
  }
  const world = await compileWorldScene(gl, pack, artwork, signal, hurry);
  if (world.ok) {
    return {
      ok: true,
      program: framedProgram(world.program),
      world: { drawn: true, notes: world.notes },
    };
  }
  const shader = framing(
    await compileShaderScene(gl, pack, artwork, signal, hurry),
  );
  return shader.ok
    ? { ...shader, world: { drawn: false, notes: world.notes } }
    : shader;
};
