/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  AddEquation,
  BackSide,
  ClampToEdgeWrapping,
  Color,
  CustomBlending,
  DoubleSide,
  FrontSide,
  MeshBasicMaterial,
  MeshDepthMaterial,
  MeshDistanceMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NormalBlending,
  OneFactor,
  PointsMaterial,
  RGBADepthPacking,
  SRGBColorSpace,
  ShaderChunk,
  SrcAlphaFactor,
  ZeroFactor,
  type IUniform,
  type Material,
  type Texture,
} from 'three';
import type {
  IWorldAtlasRegion,
  IWorldMaterialFrames,
  IWorldMaterial,
  IWorldPointsNode,
  TWorldExpr,
} from 'common/sceneWorld';
import {
  createColourFormula,
  createFormula,
  type IWorldColourFormula,
  type IWorldFormula,
} from './worldFormula';
import createDotTexture from './worldDot';
import type { IWorldInputs } from './worldInputs';
import { needsHooks, spliceWorldHooks } from './worldShaderHooks';

/**
 * A world's materials, built from its descriptions: three's physically based
 * surfaces with the music driving their numbers every frame, and the
 * author's GLSL spliced in where there is any.
 */

export interface IWorldMaterialContext {
  inputs: IWorldInputs;
  /** `uniform float uParam_*; uniform float uVar_*;` for the GLSL hooks. */
  declarations: string;
  /** The pack's artwork as a colour picture, for cut-out regions. */
  atlas: Texture | null;
  fogToBackdrop: boolean;
  /** The floor's reflection (`worldMirror.ts`), when a material asks for one. */
  mirror: Record<string, IUniform> | null;
}

export interface IWorldMaterialHandle {
  material: Material;
  update(): void;
  dispose(): void;
  /** Whether it shows the floor's reflection: its mesh is the mirror. */
  reflects?: boolean;
  /**
   * Whether it moves its vertices (its own GLSL, or the terrain's), so that
   * no bounds worked out from the geometry say where it is drawn.
   */
  moves?: boolean;
  /**
   * What a shadow is drawn with when the material moves its vertices (its
   * own GLSL, or the terrain's): three draws a caster's shadow with a depth
   * material of its own, which knew nothing of either, so a shape bent by
   * `worldDisplace` cast the shadow of the shape it was before and darkened
   * itself with it, and a terrain's ridges cast none.
   */
  shadow?: { depth: Material; distance: Material };
  /** Whether a formula of it keeps state (`IWorldFormula.remembers`). */
  remembers: boolean;
}

export interface IWorldMaterialVariant {
  /** The terrain's own uniforms; the material then builds ground from them. */
  terrain?: Record<string, IUniform>;
  vertexColours?: boolean;
  /**
   * The world's one reflecting floor (`worldNodes.ts`). Only it reads the
   * reflection: anything else wearing the same material drew into the
   * reflection's picture while sampling it, a feedback loop the driver
   * refuses every frame, and was missing from its own reflection.
   */
  mirror?: boolean;
  /**
   * A words node's letters (`worldWords.ts`): a one-byte texture, in its red,
   * that the material's alpha is multiplied by. Below `maskCutoff` a pixel
   * is not drawn, so the plane round the letters writes no depth to hide
   * what stands behind it.
   */
  mask?: Texture;
  maskCutoff?: number;
}

/**
 * Three's alpha map read from the texture's red instead of its green: a
 * one-byte texture has only red, and WebGL 2 cannot swizzle one. Empty if a
 * three.js of another shape no longer reads green there, which a test
 * catches before the letters vanish.
 */
export const MASK_FROM_RED = ShaderChunk.alphamap_fragment.includes(').g;')
  ? ShaderChunk.alphamap_fragment.replace(').g;', ').r;')
  : '';

/**
 * Makes `material`'s alpha map a one-byte mask: its program reads the red,
 * and is cached apart from the same material reading green.
 */
export const readMaskFromRed = (material: Material): void => {
  /* eslint-disable no-param-reassign -- a material is set up by assigning its hooks */
  const before = material.onBeforeCompile.bind(material);
  const keyOf = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    Object.assign(shader, {
      fragmentShader: shader.fragmentShader.replace(
        '#include <alphamap_fragment>',
        MASK_FROM_RED,
      ),
    });
  };
  material.customProgramCacheKey = () => `${keyOf()}\u0000mask-from-red`;
  /* eslint-enable no-param-reassign */
};

/** Far below anything visible, and above 0: see `gated`. */
const FEATURE_FLOOR = 1e-4;

const DEFAULT_MATERIAL: IWorldMaterial = {
  kind: 'standard',
  colour: { hex: '#9aa3b5' },
  emissive: { hex: '#000000' },
  emissiveIntensity: 1,
  roughness: 0.55,
  metalness: 0.1,
  opacity: 1,
  clearcoat: 0,
  clearcoatRoughness: 0.1,
  transmission: 0,
  thickness: 0.5,
  iridescence: 0,
  sheen: 0,
  ior: 1.5,
  transparent: false,
  wireframe: false,
  flatShading: false,
  side: 'front',
  additive: false,
  fog: true,
  repeat: [1, 1],
  mirror: 0,
  mirrorBlur: 0.3,
};

/** A ribbon with no material of its own glows in its own colours. */
export const GLOW_MATERIAL: IWorldMaterial = {
  ...DEFAULT_MATERIAL,
  kind: 'glow',
  colour: { hex: '#ffffff' },
  emissiveIntensity: 2,
  additive: true,
  side: 'double',
};

/** djb2, enough to tell two hook sources apart in three's program cache. */
const hashText = (text: string): string => {
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 33 + text.charCodeAt(i)) % 4294967296;
  }
  return hash.toString(36);
};

/**
 * Light added on top of what is behind it, never hiding it: colour adds,
 * coverage stays as it was. Three's own additive mode adds to the alpha too,
 * which would punch a dark hole in the sky behind every glow.
 */
const makeAdditive = (material: Material) => {
  Object.assign(material, {
    transparent: true,
    depthWrite: false,
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: SrcAlphaFactor,
    blendDst: OneFactor,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: OneFactor,
  });
};

const regionTexture = (
  atlas: Texture | null,
  region: IWorldAtlasRegion | undefined,
  repeat: readonly [number, number],
): Texture | null => {
  if (!atlas || !region) {
    return null;
  }
  const image = atlas.image as { width: number; height: number };
  const texture = atlas.clone();
  // The artwork is decoded flipped (`sceneArtwork.ts`), so the region's top
  // row is the texture's highest.
  texture.offset.set(
    region.x / image.width,
    1 - (region.y + region.height) / image.height,
  );
  const whole = region.width === image.width && region.height === image.height;
  texture.repeat.set(
    (region.width / image.width) * (whole ? repeat[0] : 1),
    (region.height / image.height) * (whole ? repeat[1] : 1),
  );
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = ClampToEdgeWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
};

/**
 * A map played as a sheet of frames: the texture shows one cell of its
 * region, and `show` moves it to the frame a formula names. Only the
 * texture's offset moves; three rebuilds the uv transform from it at draw.
 */
const frameSheet = (
  texture: Texture | null,
  region: IWorldAtlasRegion | undefined,
  frames: IWorldMaterialFrames,
) => {
  if (!texture || !region) {
    return undefined;
  }
  const image = texture.image as { width: number; height: number };
  const rows = Math.ceil(frames.count / frames.columns);
  const cellWidth = region.width / frames.columns;
  const cellHeight = region.height / rows;
  texture.repeat.set(cellWidth / image.width, cellHeight / image.height);
  return (frame: number) => {
    // Wrapped both ways: a formula counting down plays the cycle backwards.
    const index =
      ((Math.floor(frame) % frames.count) + frames.count) % frames.count;
    const column = index % frames.columns;
    const row = Math.floor(index / frames.columns);
    // The artwork is decoded flipped: a lower row is a lower offset.
    texture.offset.set(
      (region.x + column * cellWidth) / image.width,
      1 - (region.y + (row + 1) * cellHeight) / image.height,
    );
  };
};

const SIDES = { front: FrontSide, back: BackSide, double: DoubleSide } as const;

export const buildWorldMaterial = (
  described: IWorldMaterial | undefined,
  context: IWorldMaterialContext,
  variant: IWorldMaterialVariant = {},
): IWorldMaterialHandle => {
  const def = described ?? DEFAULT_MATERIAL;
  const { inputs } = context;
  const scalar = (source: IWorldMaterial['roughness']) =>
    createFormula(source, inputs.runtime, inputs.scope);
  const colour = createColourFormula(def.colour, inputs.runtime, inputs.scope);
  const emissive = createColourFormula(
    def.emissive,
    inputs.runtime,
    inputs.scope,
  );
  const emissiveIntensity = scalar(def.emissiveIntensity);
  const opacity = scalar(def.opacity);
  const unlit = def.kind === 'basic' || def.kind === 'glow';
  const map = regionTexture(context.atlas, def.map, def.repeat);
  const emissiveMap = regionTexture(context.atlas, def.emissiveMap, def.repeat);
  const sheets = def.frames
    ? [
        frameSheet(map, def.map, def.frames),
        frameSheet(emissiveMap, def.emissiveMap, def.frames),
      ].filter((sheet) => sheet !== undefined)
    : [];
  const frame = def.frames ? scalar(def.frames.frame) : undefined;

  let material: MeshBasicMaterial | MeshStandardMaterial | MeshPhysicalMaterial;
  if (unlit) {
    material = new MeshBasicMaterial();
  } else if (def.kind === 'physical') {
    material = new MeshPhysicalMaterial();
  } else {
    material = new MeshStandardMaterial();
  }
  const translucent =
    def.transparent || opacity.constant === undefined || opacity.value() < 1;
  Object.assign(material, {
    side: SIDES[def.side],
    wireframe: def.wireframe,
    fog: def.fog,
    transparent: translucent,
    blending: NormalBlending,
    vertexColors: variant.vertexColours === true,
    ...(map ? { map } : {}),
    ...(variant.mask
      ? {
          alphaMap: variant.mask,
          transparent: true,
          alphaTest: variant.maskCutoff ?? 0,
        }
      : {}),
  });
  if (def.additive || def.kind === 'glow') {
    makeAdditive(material);
  }
  if (context.fogToBackdrop) {
    material.defines = { ...material.defines, WORLD_FOG_TO_BACKDROP: '' };
  }

  const scalars: { formula: IWorldFormula; key: string; floor?: number }[] = [];
  if (material instanceof MeshStandardMaterial) {
    Object.assign(material, {
      flatShading: def.flatShading,
      ...(emissiveMap ? { emissiveMap } : {}),
    });
    scalars.push(
      { formula: scalar(def.roughness), key: 'roughness' },
      { formula: scalar(def.metalness), key: 'metalness' },
      { formula: emissiveIntensity, key: 'emissiveIntensity' },
    );
  }
  if (material instanceof MeshPhysicalMaterial) {
    material.ior = def.ior;
    if (def.specularIntensity !== undefined) {
      material.specularIntensity = def.specularIntensity;
    }
    // Each of these switches a part of three's program on as it rises
    // above 0, and three builds the other program then, synchronously, in
    // the middle of the song. One that moves is kept a hair above 0, so the
    // program it needs is the one built before the first frame.
    const gated = (source: TWorldExpr, key: string) => {
      const formula = scalar(source);
      return {
        formula,
        key,
        ...(formula.constant === undefined ? { floor: FEATURE_FLOOR } : {}),
      };
    };
    scalars.push(
      gated(def.clearcoat, 'clearcoat'),
      { formula: scalar(def.clearcoatRoughness), key: 'clearcoatRoughness' },
      gated(def.transmission, 'transmission'),
      { formula: scalar(def.thickness), key: 'thickness' },
      gated(def.iridescence, 'iridescence'),
      gated(def.sheen, 'sheen'),
    );
  }
  scalars.push({ formula: opacity, key: 'opacity' });

  const mirrorStrength = scalar(def.mirror);
  const reflects =
    variant.mirror === true &&
    !unlit &&
    context.mirror !== null &&
    (mirrorStrength.constant === undefined || mirrorStrength.constant > 0);
  const mirrorUniforms: Record<string, IUniform> = reflects
    ? {
        ...context.mirror,
        uMirrorStrength: { value: 0 },
        uMirrorBlur: { value: def.mirrorBlur },
      }
    : {};
  const hooks = {
    ...(def.vertex ? { vertex: def.vertex } : {}),
    ...(def.fragment ? { fragment: def.fragment } : {}),
    terrain: variant.terrain !== undefined,
    unlit,
    mirror: reflects,
  };
  if (needsHooks(hooks)) {
    const uniforms = {
      ...inputs.uniforms,
      ...(variant.terrain ?? {}),
      ...mirrorUniforms,
    };
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      Object.assign(
        shader,
        spliceWorldHooks(shader, hooks, context.declarations),
      );
    };
    const key = `world:${hashText(
      `${hooks.terrain}${unlit}${reflects}${def.vertex ?? ''}\u0000${
        def.fragment ?? ''
      }\u0000${context.declarations}`,
    )}`;
    material.customProgramCacheKey = () => key;
  }
  // After the hooks, which it wraps.
  if (variant.mask) {
    readMaskFromRed(material);
  }
  const moves = hooks.vertex !== undefined || hooks.terrain;
  const shadow = moves
    ? {
        depth: new MeshDepthMaterial({ depthPacking: RGBADepthPacking }),
        distance: new MeshDistanceMaterial(),
      }
    : undefined;
  if (shadow) {
    const shaped = {
      ...(hooks.vertex ? { vertex: hooks.vertex } : {}),
      terrain: hooks.terrain,
      unlit: true,
      mirror: false,
    };
    const uniforms = { ...inputs.uniforms, ...(variant.terrain ?? {}) };
    const key = `world-shadow:${hashText(
      `${hooks.terrain}${def.vertex ?? ''}\u0000${context.declarations}`,
    )}`;
    [shadow.depth, shadow.distance].forEach((caster) => {
      /* eslint-disable no-param-reassign -- a material is set up by assigning its hooks; these two are this function's own */
      caster.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        Object.assign(
          shader,
          spliceWorldHooks(shader, shaped, context.declarations),
        );
      };
      caster.customProgramCacheKey = () => key;
      /* eslint-enable no-param-reassign */
    });
  }

  const glow = def.kind === 'glow';
  const scratch = new Color();
  const writeColour = (formula: IWorldColourFormula) => {
    formula.apply(scratch);
    if (glow) {
      // A glow is its colour times its strength, in light rather than paint:
      // past 1 is exactly what the bloom picks out.
      scratch.multiplyScalar(emissiveIntensity.value());
    }
    material.color.copy(scratch);
  };
  const update = () => {
    if (frame) {
      const at = frame.value();
      sheets.forEach((show) => show(at));
    }
    writeColour(colour);
    if (material instanceof MeshStandardMaterial) {
      emissive.apply(material.emissive);
    }
    scalars.forEach(({ formula, key, floor }) => {
      const value = formula.value();
      Object.assign(material, {
        [key]: floor === undefined ? value : Math.max(floor, value),
      });
    });
    if (reflects) {
      mirrorUniforms.uMirrorStrength.value = Math.max(
        0,
        mirrorStrength.value(),
      );
    }
  };
  update();
  return {
    material,
    update,
    reflects,
    moves,
    ...(shadow ? { shadow } : {}),
    remembers: [colour, emissive, emissiveIntensity, mirrorStrength]
      .concat(scalars.map(({ formula }) => formula))
      .concat(frame ? [frame] : [])
      .some((formula) => formula.remembers),
    dispose: () => {
      material.dispose();
      shadow?.depth.dispose();
      shadow?.distance.dispose();
      map?.dispose();
      emissiveMap?.dispose();
    },
  };
};

export const buildPointsMaterial = (
  node: IWorldPointsNode,
  context: IWorldMaterialContext,
): IWorldMaterialHandle => {
  const { inputs } = context;
  const dot = createDotTexture();
  const size = createFormula(node.size, inputs.runtime, inputs.scope);
  const opacity = createFormula(node.opacity, inputs.runtime, inputs.scope);
  const colour = createColourFormula(node.colour, inputs.runtime, inputs.scope);
  const material = new PointsMaterial({
    map: dot,
    vertexColors: true,
    sizeAttenuation: true,
    transparent: true,
    depthWrite: false,
  });
  if (node.additive) {
    makeAdditive(material);
  }
  if (context.fogToBackdrop) {
    material.defines = { ...material.defines, WORLD_FOG_TO_BACKDROP: '' };
  }
  // Three sizes a point from the canvas it was made on, which here is the
  // worker's and never the size being drawn: every point came out a fraction
  // of a pixel. The drawn height is given instead, every frame.
  //
  // And a point is never drawn under three pixels across. Smaller, it falls
  // between pixel centres and samples only the dot's dim rim — a field of
  // two-pixel stars measured as all but invisible — so a point that should
  // be smaller is drawn at three and dimmed by the area it lost, which is
  // what the eye would have received from it.
  const pointScale = inputs.uniforms.uWorldPointScale;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWorldPointScale = pointScale;
    shader.vertexShader = shader.vertexShader
      .replace(
        'uniform float scale;',
        'uniform float scale;\nuniform float uWorldPointScale;\nvarying float vWorldPointShare;',
      )
      .replace(
        '( scale / - mvPosition.z )',
        '( uWorldPointScale / - mvPosition.z )',
      )
      .replace(
        '#include <logdepthbuf_vertex>',
        `float worldWanted = gl_PointSize;
  gl_PointSize = max(worldWanted, 3.0);
  vWorldPointShare = (worldWanted * worldWanted) / (gl_PointSize * gl_PointSize);
  #include <logdepthbuf_vertex>`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        'uniform float opacity;',
        'uniform float opacity;\nvarying float vWorldPointShare;',
      )
      .replace(
        '#include <alphatest_fragment>',
        `diffuseColor.a *= vWorldPointShare;
  #include <alphatest_fragment>`,
      );
  };
  material.customProgramCacheKey = () => 'world-points';
  const update = () => {
    material.size = Math.max(0, size.value());
    material.opacity = Math.min(1, Math.max(0, opacity.value()));
    colour.apply(material.color);
  };
  update();
  return {
    material,
    update,
    remembers: size.remembers || opacity.remembers || colour.remembers,
    dispose: () => {
      material.dispose();
      dot.dispose();
    },
  };
};
