/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IWorldAxis } from './sceneWorldAxis';

/**
 * A 3D scene, as data: what a scene pack's optional `world` holds.
 *
 * A pack with a world still carries its shader, and the shader keeps two
 * jobs. It is the sky the world stands in front of — drawn once per pixel in
 * the same pass that finishes the world, so it costs what it always cost —
 * and it is the whole scene on any FluidEQ older than this one, which ignores
 * a field it has not heard of (`normalizeScenePack`). A world that cannot be
 * built here, on a GPU that refuses something in it, falls back the same
 * way: the shader alone, never a blank panel.
 *
 * Everything that moves is a formula (`worldExpression.ts`) over the music
 * the shader is already given — level, beat, the three bands, the accent, the
 * flywheel, the spectrum and the waveform — so a world answers the music in
 * as many ways as its author writes, and still carries no code.
 *
 * Read forgivingly, like the rest of a pack (`sceneWorldRead.ts`): a part this
 * version cannot use is dropped and the rest is still a world.
 */

export type TWorldExpr = string | number;
export type TWorldVec3 = readonly [TWorldExpr, TWorldExpr, TWorldExpr];

/**
 * A colour: a fixed sRGB hex, three formulas (hue 0..1 or sRGB 0..1), or
 * one of the pack's palettes at a formula's 0..1 (contract 9).
 */
export type TWorldColour =
  | { hex: string }
  | { hsl: TWorldVec3 }
  | { rgb: TWorldVec3 }
  | { palette: string; at: TWorldExpr };

export interface IWorldCamera {
  /** Vertical field of view, in degrees. */
  fov: TWorldExpr;
  position: TWorldVec3;
  target: TWorldVec3;
  /** Radians about the line of sight. */
  roll: TWorldExpr;
  near: number;
  far: number;
}

export interface IWorldVariable {
  name: string;
  value: TWorldExpr;
}

export interface IWorldFog {
  colour: string;
  near: number;
  far: number;
  /**
   * Fade into the shader's sky rather than into `colour`: a distant object
   * thins to transparent, so the backdrop shows through it.
   */
  toBackdrop: boolean;
}

export interface IWorldBloom {
  strength: TWorldExpr;
  /** 0..1: how far the glow spreads. */
  radius: number;
  /** Linear light above which a pixel glows. */
  threshold: number;
}

export type TWorldToneMapping = 'aces' | 'agx' | 'neutral' | 'none';

export type TWorldEnvironment = 'studio' | 'none';

/** A rectangle of the pack's artwork, in its pixels, top-left origin. */
export interface IWorldAtlasRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * A sheet of `count` frames laid out left to right and top to bottom,
 * `columns` to a row, all the same size, filling the map's region. One
 * picture of every pose, not a picture per frame: the animal stays the same
 * animal in every frame, and the whole cycle is one region of the artwork.
 */
export interface IWorldMaterialFrames {
  count: number;
  columns: number;
  /**
   * Which frame shows, counted from 0 and wrapped round the cycle: `time *
   * 8` plays eight a second, `integrate(6 + bass * 4)` walks faster with
   * the bass, `drumKick > 0.5 ? 1 : 0` holds a pose on each kick.
   */
  frame: TWorldExpr;
}

export type TWorldMaterialKind = 'standard' | 'physical' | 'basic' | 'glow';

export interface IWorldMaterial {
  kind: TWorldMaterialKind;
  colour: TWorldColour;
  emissive: TWorldColour;
  emissiveIntensity: TWorldExpr;
  roughness: TWorldExpr;
  metalness: TWorldExpr;
  opacity: TWorldExpr;
  clearcoat: TWorldExpr;
  clearcoatRoughness: TWorldExpr;
  transmission: TWorldExpr;
  thickness: TWorldExpr;
  iridescence: TWorldExpr;
  sheen: TWorldExpr;
  ior: number;
  /**
   * A physical material's specular strength, 0..1; absent, three's own 1.
   * At 0 a surface reflects no light at any angle - an ior of 1 still does
   * at grazing ones, through Fresnel - which is what a floor painted with
   * the photograph behind it needs to vanish into it where nothing shades
   * it (measured: a night floor's blacks lifted from 2 to 25 of 255 by the
   * key light's grazing reflection). Optional, so a world without it reads
   * and plays exactly as before, and an older FluidEQ ignores it.
   */
  specularIntensity?: number;
  transparent: boolean;
  wireframe: boolean;
  flatShading: boolean;
  side: 'front' | 'back' | 'double';
  /** Additive light that never hides what is behind it. */
  additive: boolean;
  fog: boolean;
  map?: IWorldAtlasRegion;
  emissiveMap?: IWorldAtlasRegion;
  /**
   * The map's region as a sheet of an animation's frames, played in order:
   * a walk, a wing beat, a tail. Optional, so a world without it reads and
   * plays exactly as before, and an older FluidEQ shows the whole sheet.
   */
  frames?: IWorldMaterialFrames;
  repeat: readonly [number, number];
  /**
   * How much of the world a flat floor reflects, 0..1: wet asphalt under
   * the neon. Only the first plane or ring mesh wearing a mirror is one:
   * the reflection is taken about its flat face.
   */
  mirror: TWorldExpr;
  /** 0 a polished mirror, 1 a reflection softened to a glow. */
  mirrorBlur: number;
  /**
   * GLSL defining `vec3 worldDisplace(vec3 position, vec3 normal,
   * WorldVertex v)`: where each vertex goes, in the object's own space.
   */
  vertex?: string;
  /**
   * GLSL defining `void worldSurface(inout vec4 colour, inout vec3 emissive,
   * WorldSurface s)`: the surface's colour and its own light.
   */
  fragment?: string;
}

export type TWorldGeometryKind =
  | 'box'
  | 'sphere'
  | 'icosahedron'
  | 'octahedron'
  | 'tetrahedron'
  | 'dodecahedron'
  | 'torus'
  | 'torusKnot'
  | 'cylinder'
  | 'cone'
  | 'plane'
  | 'ring'
  | 'capsule';

/**
 * A primitive's measurements. One shape for every kind so a reader has one
 * set of bounds: `size` is a box's or plane's extent, `radius` a round
 * shape's (a cylinder's top), `tube` a torus's thickness, a ring's inner
 * radius or a cylinder's bottom radius.
 */
export interface IWorldGeometry {
  kind: TWorldGeometryKind;
  size: readonly [number, number, number];
  radius: number;
  tube: number;
  detail: number;
  segments: readonly [number, number];
  knot: readonly [number, number];
  open: boolean;
}

export type TWorldLayoutKind =
  'grid' | 'ring' | 'spiral' | 'line' | 'scatter' | 'sphere';

/**
 * Where a set of copies starts before its formulas move them. Each copy gets
 * `x`, `y`, `z` from here, `i` and `n`, `u` = i / (n - 1), a repeatable
 * `rand`, `rand2` and `rand3`, and `angle` round the vertical axis.
 */
export interface IWorldLayout {
  kind: TWorldLayoutKind;
  /** Copies per axis for a grid; the first alone for everything else. */
  count: readonly [number, number, number];
  spacing: readonly [number, number, number];
  radius: number;
  /** Radians a ring or spiral sweeps. */
  arc: number;
  turns: number;
  height: number;
  from: readonly [number, number, number];
  to: readonly [number, number, number];
  box: readonly [number, number, number];
  seed: number;
}

export interface IWorldInstanceMotion {
  position: TWorldVec3;
  rotation: TWorldVec3;
  scale: TWorldVec3;
  colour?: TWorldColour;
}

export type TWorldLightKind =
  'ambient' | 'hemisphere' | 'directional' | 'point' | 'spot';

export interface IWorldLight {
  kind: TWorldLightKind;
  colour: TWorldColour;
  groundColour: TWorldColour;
  intensity: TWorldExpr;
  distance: number;
  decay: number;
  angle: number;
  penumbra: number;
  /**
   * Where a directional or spot light aims, in the space the light is
   * placed in (the world's, at the top), never relative to the light.
   */
  target: readonly [number, number, number];
  shadow: boolean;
}

interface IWorldNodeCommon {
  name?: string;
  position: TWorldVec3;
  rotation: TWorldVec3;
  scale: TWorldVec3;
  visible: TWorldExpr;
  castShadow: boolean;
  receiveShadow: boolean;
  children: TWorldNode[];
}

export interface IWorldMeshNode extends IWorldNodeCommon {
  type: 'mesh';
  geometry: IWorldGeometry;
  material: string;
}

export interface IWorldInstancesNode extends IWorldNodeCommon {
  type: 'instances';
  geometry: IWorldGeometry;
  material: string;
  layout: IWorldLayout;
  instance: IWorldInstanceMotion;
}

export interface IWorldPointsNode extends IWorldNodeCommon {
  type: 'points';
  layout: IWorldLayout;
  instance: IWorldInstanceMotion;
  /** World units across at a distance of one, formula over the scene. */
  size: TWorldExpr;
  colour: TWorldColour;
  opacity: TWorldExpr;
  additive: boolean;
}

export interface IWorldRibbonNode extends IWorldNodeCommon {
  type: 'ribbon';
  segments: number;
  /** Where the ribbon runs, with `u` 0..1 along it. */
  point: TWorldVec3;
  width: TWorldExpr;
  colour: TWorldColour;
  material: string;
}

export interface IWorldTerrainNode extends IWorldNodeCommon {
  type: 'terrain';
  /** Width across the spectrum, and depth into the past. */
  size: readonly [number, number];
  segments: readonly [number, number];
  height: TWorldExpr;
  /** Spectra kept, the nearest row the newest. */
  rows: number;
  /** Rows written a second of scene time. */
  rate: number;
  /** The spectrum from the centre outwards, both ways: a valley. */
  mirror: boolean;
  /** Where along the spectrum the ground reads, u 0..1 each end. */
  band: readonly [number, number];
  /**
   * The share of the width kept low down the middle, 0..0.9: a floor for a
   * road to run along between the ridges. 0 leaves the whole width to rise.
   */
  valley: number;
  material: string;
}

export interface IWorldModelNode extends IWorldNodeCommon {
  type: 'model';
  model: string;
  clip?: string | number;
  speed: TWorldExpr;
}

export interface IWorldLightNode extends IWorldNodeCommon {
  type: 'light';
  light: IWorldLight;
}

export interface IWorldGroupNode extends IWorldNodeCommon {
  type: 'group';
}

/** Where each line sits across the words: the reading's start, or its end. */
export type TWorldWordsAlign = 'start' | 'centre' | 'end';
/** Which part of the words stands at the node's position. */
export type TWorldWordsAnchor = 'top' | 'middle' | 'bottom';

/**
 * The fonts a words node may name, each one the app ships
 * (`sceneWorldWords.ts` lists them). Declared here, with the node, so this
 * file imports nothing: the server flattens these modules into one file
 * and refuses two that need each other.
 */
export type TWorldFont =
  | 'montserrat'
  | 'open-sans'
  | 'eb-garamond'
  | 'rokkitt'
  | 'jetbrains-mono'
  | 'oswald';

/**
 * Fixed lettering standing in the world (`sceneWorldWords.ts`): flat, on a
 * plane facing the node's +z, made of its material with the words as the
 * material's alpha, so they can glow, be lit like any surface, or be flat
 * colour. Optional to every older reader, which leaves it out.
 */
export interface IWorldWordsNode extends IWorldNodeCommon {
  type: 'words';
  /** One line, or several split on `\n`; at most `wordsCharacters`. */
  text: string;
  font: TWorldFont;
  weight: 400 | 700;
  italic: boolean;
  /** The letters' size in world units, as a font's size: a capital is about 0.7 of it. */
  height: TWorldExpr;
  /** `start` is the left in a left-to-right script. */
  align: TWorldWordsAlign;
  anchor: TWorldWordsAnchor;
  /** From one line's middle to the next, in the letters' size. */
  lineSpacing: number;
  /** Added between letters, in the letters' size. */
  letterSpacing: number;
  material: string;
  /** Turned to face the camera every frame, wherever the camera goes. */
  faceCamera: boolean;
}

export type TWorldNode =
  | IWorldMeshNode
  | IWorldInstancesNode
  | IWorldPointsNode
  | IWorldRibbonNode
  | IWorldTerrainNode
  | IWorldModelNode
  | IWorldLightNode
  | IWorldGroupNode
  | IWorldWordsNode;

export interface IWorldModel {
  /** A binary glTF, base64: everything embedded, nothing fetched. */
  data: string;
}

export interface ISceneWorld {
  camera: IWorldCamera;
  vars: IWorldVariable[];
  /** `shader` puts the pack's own scene behind the world; a hex, a colour. */
  backdrop: 'shader' | string;
  fog?: IWorldFog;
  environment: TWorldEnvironment;
  environmentIntensity: number;
  exposure: TWorldExpr;
  toneMapping: TWorldToneMapping;
  bloom?: IWorldBloom;
  /** 0..1: how far the corners are darkened. */
  vignette: number;
  /**
   * Whether the world's edges are multisampled four times. A world made of
   * glows and soft sprites has no hard edge to smooth, and multisampling
   * still writes every sample of every glow: on Intel UHD at 1080p that was
   * Galaxy's world 16 ms where 1.1 drew the picture to within a few levels
   * at the rims of its stars, and Supernova's lost the context. Such a world
   * says false.
   */
  multisample: boolean;
  materials: Readonly<Record<string, IWorldMaterial>>;
  models: Readonly<Record<string, IWorldModel>>;
  nodes: TWorldNode[];
  /** A graph world's line from 20 Hz to 20 kHz (`sceneWorldAxis.ts`). */
  axis?: IWorldAxis;
}

/** Bounds on what a world may ask a GPU for, whatever its author wrote. */
export const WORLD_LIMITS = {
  nodes: 512,
  depth: 8,
  /** Copies and points across the whole world. */
  instances: 60000,
  ribbonSegments: 2048,
  terrainSegments: 256,
  terrainRows: 256,
  materials: 64,
  /** Frames on one material's sheet (`IWorldMaterialFrames`). */
  frames: 256,
  models: 16,
  /**
   * Decoded glTF bytes across every model: 8 MB as base64, inside the 10 MB
   * a whole pack may be (`MAX_PACK_BYTES`). At 8 MB decoded a world's models
   * alone made a pack no listener could download.
   */
  modelBytes: 6 * 1024 * 1024,
  /** Triangles across every model, counted before one is parsed. */
  modelTriangles: 500_000,
  /** A model's nodes, its morph targets per mesh and its busiest clip. */
  modelNodes: 1024,
  modelMorphTargets: 8,
  modelChannels: 1024,
  /**
   * Its images, from their own headers: an image is decoded at the size it
   * says, which its bytes say nothing about (a 1 MB PNG of one colour is
   * 1 GB decoded). Four 2048-pixel textures, or one at the widest side.
   */
  modelImageSide: 4096,
  modelImagePixels: 16_777_216,
  lights: 16,
  shadowLights: 2,
  vars: 32,
  hookBytes: 32 * 1024,
  /** Every material's GLSL together: what a scene's own shader may be. */
  hookTotalBytes: 256 * 1024,
  geometrySegments: 256,
  extent: 10000,
  /**
   * Vertices a frame across every mesh, copy, point, ribbon and terrain, a
   * mirror counting the world twice (`sceneWorldCost.ts`). The heaviest world
   * FluidEQ ships drew 0.85 million; one written to the other bounds alone
   * could ask for four billion.
   */
  frameVertices: 2_000_000,
  /** Per-copy and per-point formulas worked out a frame; 30,000 at most shipped. */
  frameFormulas: 100_000,
  /** Slots `smooth`, `decay` and `integrate` keep across every copy (8 MB). */
  formulaState: 1_000_000,
  /** Words nodes across the whole world (`IWorldWordsNode`). */
  wordsNodes: 8,
  /** Characters in one words node's text. */
  wordsCharacters: 200,
  /**
   * Texture pixels across every words node (`wordsTextureSize`): eight short
   * titles, or four of the largest blocks. A byte a pixel (the words are a
   * mask), so about 21 MB of the GPU's memory with their mipmaps.
   */
  wordsPixels: 16 * 1024 * 1024,
} as const;

/**
 * Whether a world draws itself a second time for a reflection: a lit
 * material with a mirror (`worldMirror.ts`). Counted in its budget as twice.
 */
export const worldHasMirror = (
  materials: Readonly<Record<string, IWorldMaterial>>,
): boolean =>
  Object.values(materials).some(
    (material) =>
      material.mirror !== 0 &&
      material.kind !== 'basic' &&
      material.kind !== 'glow',
  );

/**
 * Whether three draws the world's solid things a second time, behind glass:
 * a physical material with transmission (`worldMaterials.ts`). Counted in its
 * budget as another pass, like the mirror.
 */
export const worldHasGlass = (
  materials: Readonly<Record<string, IWorldMaterial>>,
): boolean =>
  Object.values(materials).some(
    (material) => material.kind === 'physical' && material.transmission !== 0,
  );

/** What a formula anywhere in a world may name. */
export const WORLD_SIGNALS = [
  'time',
  'dt',
  'level',
  'beat',
  'bass',
  'mid',
  'treble',
  'accent',
  'accentId',
  'run',
  'runSpeed',
  'aspect',
  // Contract 8, as the shader has them in uRhythm, uDrums, uSong, uStereo,
  // uVoice, uPointer, uTap and uCamera. Each is named with its group because
  // a variable named like a signal is dropped (`RESERVED`): `kick`, `drop` and
  // `pan` are what worlds already call their own variables, and a signal that
  // took one of those names would silently empty a world's GLSL of it. Each
  // group runs in its uniform's own order, and is set as one run.
  'beatPhase',
  'barPhase',
  'tempo',
  'tempoSure',
  'drumKick',
  'drumSnare',
  'drumHat',
  'songIntensity',
  'songBuild',
  'songDrop',
  'songDrops',
  'stereoPan',
  'stereoWidth',
  'voiceOpen',
  'voiceNote',
  'voiceSure',
  'pointerX',
  'pointerY',
  'pointerHeld',
  'pointerOver',
  'tapX',
  'tapY',
  'tapAge',
  'taps',
  'viewYaw',
  'viewPitch',
  'viewZoom',
] as const;

/** What a formula evaluated once per copy may name besides. */
export const WORLD_INSTANCE_SIGNALS = [
  'i',
  'n',
  'u',
  'rand',
  'rand2',
  'rand3',
  'x',
  'y',
  'z',
  'angle',
] as const;

/** A pack parameter as a formula names it. */
export const worldParamName = (id: string): string => `p.${id}`;

/** A world variable as a GLSL hook names it. */
export const worldVarUniform = (name: string): string => `uVar_${name}`;

/**
 * The names a world's formulas may use, in `env` order: the signals, the
 * pack's parameters, then its variables.
 */
export const worldScopeNames = (
  paramIds: readonly string[],
  varNames: readonly string[],
): string[] => [...WORLD_SIGNALS, ...paramIds.map(worldParamName), ...varNames];

/** The same, with the per-copy names after. */
export const worldInstanceScopeNames = (
  paramIds: readonly string[],
  varNames: readonly string[],
): string[] => [
  ...worldScopeNames(paramIds, varNames),
  ...WORLD_INSTANCE_SIGNALS,
];
