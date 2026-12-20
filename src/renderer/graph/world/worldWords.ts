/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  DataTexture,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshDepthMaterial,
  MeshDistanceMaterial,
  PlaneGeometry,
  Quaternion,
  RGBADepthPacking,
  RedFormat,
  UnsignedByteType,
  type Camera,
} from 'three';
import type {
  ISceneWorld,
  IWorldWordsNode,
  TWorldFont,
} from 'common/sceneWorld';
import {
  WORDS_LINE_BOX,
  WORDS_PADDING,
  worldFont,
  wordsLines,
  wordsTextureSize,
  type IWordsTexture,
} from 'common/sceneWorldWords';
import type { IWorldFontFile } from './worldFontFiles';
import { createFormula } from './worldFormula';
import type { IWorldInputs } from './worldInputs';
import {
  GLOW_MATERIAL,
  buildWorldMaterial,
  readMaskFromRed,
  type IWorldMaterialContext,
} from './worldMaterials';

/**
 * Words in a world, drawn: the text is drawn once, in
 * white on black, into a one-byte texture the size `wordsTextureSize` gave
 * the reader, and stands in the world as a plane of its material with the
 * texture as the material's alpha. Nothing about it is drawn again per
 * frame; a world rebuilt with the same words reuses what was drawn.
 *
 * The fonts are the app's own (`sceneWorldWords.ts`), registered in the
 * worker's font set before the world is built (`loadWorldFonts`, from
 * `worldProgram.ts`), so the canvas draws with them and with nothing a PC
 * happens to have, except for a script no shipped font covers.
 */

/** Below this much letter, a pixel is not drawn at all, nor its depth. */
const MASK_CUTOFF = 0.01;
/** Where a shadow's edge falls across a letter's soft rim. */
const SHADOW_CUTOFF = 0.5;
/** Anisotropic filtering asked for, three keeps it to the GPU's own most. */
const ANISOTROPY = 8;

// ---------------------------------------------------------------- fonts

interface IFontScope {
  importScripts?: (...urls: string[]) => void;
  location?: { href: string };
  fluidEqWorldFonts?: unknown;
  fonts?: FontFaceSet;
}

/**
 * The font files, from the `scene-fonts` worker script (`worldFontsEntry.ts`),
 * fetched the first time a world with words is built and never before: a
 * megabyte of fonts no world without words needs. Empty where nothing can
 * fetch it (a page's own thread, a test) or the fetch fails, and the words
 * are then drawn in the canvas's own fonts.
 */
let bundled: readonly IWorldFontFile[] | undefined;
const bundledFontFiles = (): readonly IWorldFontFile[] => {
  if (bundled) {
    return bundled;
  }
  const scope = globalThis as IFontScope;
  if (!scope.fluidEqWorldFonts && scope.importScripts && scope.location) {
    try {
      // Beside the scene workers and the 3D engine, like every script the
      // worker build writes (`webpack.dspWorklet.ts`, `sceneWorldLoader.ts`).
      scope.importScripts(
        new URL(
          process.env.NODE_ENV === 'production'
            ? './scene-fonts.js'
            : './scene-fonts.dev.js',
          scope.location.href,
        ).href,
      );
    } catch {
      // Still words, in the canvas's own fonts; asked again by no later world.
      bundled = [];
      return bundled;
    }
  }
  bundled = Array.isArray(scope.fluidEqWorldFonts)
    ? (scope.fluidEqWorldFonts as IWorldFontFile[])
    : [];
  return bundled;
};

/** A font file's bytes from the data URL the build inlined it as. */
const fontSource = (url: string): ArrayBuffer | string => {
  const comma = url.indexOf(',');
  if (url.startsWith('data:') && url.slice(0, comma).endsWith(';base64')) {
    const text = atob(url.slice(comma + 1));
    const bytes = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i += 1) {
      bytes[i] = text.charCodeAt(i);
    }
    return bytes.buffer;
  }
  // A file the page can fetch, as a dev server serves one.
  return `url(${JSON.stringify(url)})`;
};

/** Which fonts each set already has, so a rebuild adds none twice. */
const added = new WeakMap<FontFaceSet, Set<TWorldFont>>();

/**
 * Adds the faces of `fonts` to `set` (`self.fonts` in a worker,
 * `document.fonts` in a page) and waits until each is ready to draw. A
 * face that fails is left out; its words are drawn in the next font that
 * has their letters. Each file is variable, so one face holds every weight
 * from 400 to 700.
 */
export const loadWorldFonts = async (
  fonts: readonly TWorldFont[],
  set: FontFaceSet | undefined = (globalThis as IFontScope).fonts,
  files: readonly IWorldFontFile[] = fonts.length > 0 ? bundledFontFiles() : [],
): Promise<void> => {
  if (!set || fonts.length === 0 || typeof FontFace === 'undefined') {
    return;
  }
  const has = added.get(set) ?? new Set<TWorldFont>();
  added.set(set, has);
  const wanted = fonts.filter((font) => !has.has(font));
  wanted.forEach((font) => has.add(font));
  const faces = files
    .filter((file) => wanted.includes(file.font))
    .map((file) => {
      const face = new FontFace(
        worldFont(file.font).family,
        fontSource(file.url),
        {
          style: file.style,
          weight: '400 700',
          unicodeRange: file.unicodeRange,
          display: 'block',
        },
      );
      set.add(face);
      return face.load().catch(() => undefined);
    });
  await Promise.all(faces);
};

// ---------------------------------------------------------------- drawing

type TWordsDrawn = Pick<
  IWorldWordsNode,
  | 'text'
  | 'font'
  | 'weight'
  | 'italic'
  | 'align'
  | 'lineSpacing'
  | 'letterSpacing'
>;

/** What `drawWords` asks of a canvas: an `OffscreenCanvas` does it all. */
export interface IWordsCanvas {
  width: number;
  height: number;
  getContext(kind: '2d'): IWordsContext | null;
}

export type IWordsContext = Pick<
  OffscreenCanvasRenderingContext2D,
  | 'fillStyle'
  | 'fillRect'
  | 'fillText'
  | 'font'
  | 'letterSpacing'
  | 'textAlign'
  | 'textBaseline'
  | 'measureText'
  | 'getImageData'
>;

/** The canvas font for `words` with letters `size` pixels tall. */
export const wordsCanvasFont = (words: TWordsDrawn, size: number): string => {
  const font = worldFont(words.font);
  return `${words.italic ? 'italic ' : ''}${String(words.weight)} ${String(
    size,
  )}px "${font.family}", ${font.generic}`;
};

const ALIGNED = { start: 'left', centre: 'center', end: 'right' } as const;

const context2d = (canvas: IWordsCanvas): IWordsContext => {
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('words: no 2D canvas');
  }
  return context;
};

const setFont = (context: IWordsContext, words: TWordsDrawn, size: number) =>
  Object.assign(context, {
    font: wordsCanvasFont(words, size),
    letterSpacing: `${String(words.letterSpacing * size)}px`,
  });

/**
 * The texture the words are drawn into: as measured in their font, never
 * larger than the reader counted (`wordsTextureSize`). Words wider than it
 * counted, or taller than the side it is capped at (many lines far apart,
 * even at the fewest pixels a line is counted at), are drawn smaller to fit
 * both ways; narrower, the texture is cut to them.
 */
export const fitWords = (
  words: TWordsDrawn,
  counted: IWordsTexture,
  canvas: IWordsCanvas,
): IWordsTexture => {
  const context = context2d(canvas);
  setFont(context, words, counted.linePixels);
  const lines = wordsLines(words.text);
  const widest = Math.max(
    1,
    ...lines.map((line) => context.measureText(line).width),
  );
  const widthEm = widest / counted.linePixels + 2 * WORDS_PADDING;
  const heightEm =
    (lines.length - 1) * words.lineSpacing + WORDS_LINE_BOX + 2 * WORDS_PADDING;
  const linePixels = Math.min(
    counted.linePixels,
    counted.width / widthEm,
    counted.height / heightEm,
  );
  // Each side a hair under, so a product a millionth past a whole pixel is
  // not given one more than the reader counted.
  const pixels = (ems: number, most: number) =>
    Math.min(most, Math.max(1, Math.ceil(ems * linePixels - 1e-6)));
  return {
    width: pixels(widthEm, counted.width),
    height:
      linePixels === counted.linePixels
        ? counted.height
        : pixels(heightEm, counted.height),
    linePixels,
  };
};

/**
 * Draws `words` in white on black into `canvas`, at `size`: each line's
 * middle a line's spacing below the last, aligned within the padding.
 */
export const drawWords = (
  words: TWordsDrawn,
  size: IWordsTexture,
  canvas: IWordsCanvas,
): void => {
  Object.assign(canvas, { width: size.width, height: size.height });
  const context = context2d(canvas);
  const pixels = size.linePixels;
  const padding = WORDS_PADDING * pixels;
  context.fillStyle = '#000000';
  context.fillRect(0, 0, size.width, size.height);
  context.fillStyle = '#ffffff';
  setFont(context, words, pixels);
  context.textBaseline = 'middle';
  context.textAlign = ALIGNED[words.align];
  let x = size.width / 2;
  if (words.align === 'start') {
    x = padding;
  } else if (words.align === 'end') {
    x = size.width - padding;
  }
  wordsLines(words.text).forEach((line, index) => {
    context.fillText(
      line,
      x,
      padding + (WORDS_LINE_BOX / 2 + index * words.lineSpacing) * pixels,
    );
  });
};

/** A drawing kept for the next build: its pixels, bottom row first. */
interface IWordsMask {
  size: IWordsTexture;
  pixels: Uint8Array;
}

/**
 * Drawings kept, newest last, up to a world's worth of texture pixels:
 * the Studio rebuilds a world on every save, and the words of the last one
 * are almost always the next one's.
 */
const drawn = new Map<string, IWordsMask>();
let drawnPixels = 0;
const KEEP_PIXELS = 16 * 1024 * 1024;

/** Forgets every drawing kept: for tests. */
export const forgetDrawnWords = (): void => {
  drawn.clear();
  drawnPixels = 0;
};

export type TWordsCanvasFactory = (
  width: number,
  height: number,
) => IWordsCanvas;

const offscreen: TWordsCanvasFactory = (width, height) =>
  new OffscreenCanvas(width, height) as unknown as IWordsCanvas;

/**
 * `words` as a one-byte mask: drawn the first time these words in this font
 * at this size are asked for, kept after.
 */
const wordsMask = (
  words: TWordsDrawn,
  makeCanvas: TWordsCanvasFactory,
): IWordsMask => {
  const counted = wordsTextureSize(words);
  const key = JSON.stringify([
    words.text,
    words.font,
    words.weight,
    words.italic,
    words.align,
    words.lineSpacing,
    words.letterSpacing,
  ]);
  const known = drawn.get(key);
  if (known) {
    // Newest last.
    drawn.delete(key);
    drawn.set(key, known);
    return known;
  }
  const canvas = makeCanvas(1, 1);
  const size = fitWords(words, counted, canvas);
  drawWords(words, size, canvas);
  const { data } = context2d(canvas).getImageData(
    0,
    0,
    size.width,
    size.height,
  );
  // Its red, one byte a pixel, and its rows bottom first as GL reads them.
  const pixels = new Uint8Array(size.width * size.height);
  for (let row = 0; row < size.height; row += 1) {
    const from = (size.height - 1 - row) * size.width * 4;
    const to = row * size.width;
    for (let column = 0; column < size.width; column += 1) {
      pixels[to + column] = data[from + column * 4];
    }
  }
  const mask = { size, pixels };
  drawn.set(key, mask);
  drawnPixels += pixels.length;
  // Oldest first, until the masks kept fit again; never the one just drawn.
  Array.from(drawn).some(([oldest, kept]) => {
    if (drawnPixels <= KEEP_PIXELS || kept === mask) {
      return true;
    }
    drawn.delete(oldest);
    drawnPixels -= kept.pixels.length;
    return false;
  });
  return mask;
};

// ---------------------------------------------------------------- building

/** What `buildWords` needs of a world's build (`worldNodes.ts`). */
export interface IWordsBuildState {
  world: ISceneWorld;
  inputs: IWorldInputs;
  context: IWorldMaterialContext;
  camera: Camera;
  frame: ((dt: number) => void)[];
  /** Run after every node is placed for the frame: turning to the camera. */
  late: ((dt: number) => void)[];
  disposers: (() => void)[];
}

/**
 * Where the plane stands round the node's origin, in ems: the text's start,
 * middle or end at the origin across, and its top, middle or bottom down.
 */
export const wordsOffset = (
  node: Pick<IWorldWordsNode, 'align' | 'anchor'>,
  width: number,
  height: number,
): { x: number; y: number } => {
  const across = width / 2 - WORDS_PADDING;
  const down = height / 2 - WORDS_PADDING;
  const x = { start: across, centre: 0, end: -across }[node.align];
  const y = { top: -down, middle: 0, bottom: down }[node.anchor];
  return { x, y };
};

/**
 * A words node, built: a group the node's formulas place, holding the
 * plane, which is the letters' size (`height`) and, if asked, turned to the
 * camera after everything else is placed for the frame.
 */
export const buildWords = (
  node: IWorldWordsNode,
  state: IWordsBuildState,
  makeCanvas: TWordsCanvasFactory = offscreen,
): Group => {
  const mask = wordsMask(node, makeCanvas);
  const { size } = mask;
  const texture = new DataTexture(
    mask.pixels,
    size.width,
    size.height,
    RedFormat,
    UnsignedByteType,
  );
  Object.assign(texture, {
    unpackAlignment: 1,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
    anisotropy: ANISOTROPY,
    needsUpdate: true,
  });

  const width = size.width / size.linePixels;
  const height = size.height / size.linePixels;
  const offset = wordsOffset(node, width, height);
  const geometry = new PlaneGeometry(width, height).translate(
    offset.x,
    offset.y,
    0,
  );
  const described = Object.prototype.hasOwnProperty.call(
    state.world.materials,
    node.material,
  )
    ? state.world.materials[node.material]
    : GLOW_MATERIAL;
  const material = buildWorldMaterial(described, state.context, {
    mask: texture,
    maskCutoff: MASK_CUTOFF,
  });
  const mesh = new Mesh(geometry, material.material);
  mesh.castShadow = node.castShadow;
  mesh.receiveShadow = node.receiveShadow;
  if (node.castShadow) {
    // A shadow of the letters, not of the plane they are drawn on.
    const depth = new MeshDepthMaterial({
      depthPacking: RGBADepthPacking,
      alphaMap: texture,
      alphaTest: SHADOW_CUTOFF,
    });
    const distance = new MeshDistanceMaterial({
      alphaMap: texture,
      alphaTest: SHADOW_CUTOFF,
    });
    readMaskFromRed(depth);
    readMaskFromRed(distance);
    Object.assign(mesh, {
      customDepthMaterial: depth,
      customDistanceMaterial: distance,
    });
    state.disposers.push(() => {
      depth.dispose();
      distance.dispose();
    });
  }
  state.frame.push(material.update);

  const { runtime, scope } = state.inputs;
  const letters = createFormula(node.height, runtime, scope);
  const scale = () => mesh.scale.setScalar(Math.max(0, letters.value()));
  scale();
  if (letters.constant === undefined) {
    state.frame.push(scale);
  }

  const group = new Group();
  group.add(mesh);
  if (node.faceCamera) {
    // Its bounds are the plane's unturned: never skipped for them.
    mesh.frustumCulled = false;
    const held = new Quaternion();
    const seen = new Quaternion();
    state.late.push(() => {
      group.getWorldQuaternion(held).invert();
      state.camera.getWorldQuaternion(seen);
      mesh.quaternion.copy(held.multiply(seen));
    });
  }
  state.disposers.push(() => {
    geometry.dispose();
    material.dispose();
    texture.dispose();
  });
  return group;
};
