/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Words in a world, drawn: the text drawn once into a
 * one-byte mask in the fonts the app ships, standing in the world as a plane
 * of its material. A fake 2D canvas records what is drawn.
 */

import { readFileSync, readdirSync } from 'fs';
import path from 'path';
import {
  Mesh,
  PerspectiveCamera,
  Quaternion,
  RedFormat,
  ShaderChunk,
  type Group,
  type MeshBasicMaterial,
} from 'three';
import type { IScenePack } from 'common/scenePacks';
import type { IWorldWordsNode } from 'common/sceneWorld';
import normalizeSceneWorld from 'common/sceneWorldRead';
import {
  WORDS_PADDING,
  WORDS_TEXTURE_SIDE,
  WORLD_FONTS,
  wordsTextureSize,
} from 'common/sceneWorldWords';
import { WORLD_FONT_FILES } from 'renderer/graph/world/worldFontFiles';
import { createWorldInputs } from 'renderer/graph/world/worldInputs';
import { MASK_FROM_RED } from 'renderer/graph/world/worldMaterials';
import { buildWorldNodes } from 'renderer/graph/world/worldNodes';
import {
  drawWords,
  fitWords,
  forgetDrawnWords,
  loadWorldFonts,
  type IWordsCanvas,
} from 'renderer/graph/world/worldWords';

interface IDrawn {
  text: string;
  x: number;
  y: number;
  font: string;
  align: string;
  baseline: string;
  spacing: string;
}

/** Every line any fake canvas drew, in order. */
let drawn: IDrawn[] = [];

/** A 2D context that records every line it draws into `drawn`. */
const fakeContext = () => {
  const context = {
    font: '10px sans-serif',
    letterSpacing: '0px',
    textAlign: 'start',
    textBaseline: 'alphabetic',
    fillStyle: '#000000',
    fillRect: jest.fn(),
    fillText: (text: string, x: number, y: number) => {
      drawn.push({
        text,
        x,
        y,
        font: context.font,
        align: context.textAlign,
        baseline: context.textBaseline,
        spacing: context.letterSpacing,
      });
    },
    /** Every character 0.6 of the size: narrower than the reader counted. */
    measureText: (text: string) => {
      const size = Number(/(\d+(?:\.\d+)?)px/.exec(context.font)?.[1] ?? 10);
      return { width: Array.from(text).length * size * 0.6 };
    },
    getImageData: (_x: number, _y: number, width: number, height: number) => ({
      data: new Uint8ClampedArray(width * height * 4),
    }),
  };
  return context;
};

const fakeCanvas = (width: number, height: number): IWordsCanvas => {
  const context = fakeContext();
  return { width, height, getContext: () => context as never };
};

/**
 * `OffscreenCanvas` as the worker calls it, with `new`: a function, because
 * an arrow cannot be constructed, and one that returns its object, which is
 * then what `new` gives.
 */
function FakeOffscreenCanvas(width: number, height: number) {
  return fakeCanvas(width, height);
}

/** The globals a case puts in place, and what stood there before. */
const stubbed = new Map<string, PropertyDescriptor | undefined>();
const stubGlobal = (name: string, value: unknown) => {
  if (!stubbed.has(name)) {
    stubbed.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
  }
  Object.defineProperty(globalThis, name, {
    value,
    configurable: true,
    writable: true,
  });
};

beforeEach(() => {
  drawn = [];
  forgetDrawnWords();
  stubGlobal('OffscreenCanvas', FakeOffscreenCanvas);
});

afterEach(() => {
  stubbed.forEach((before, name) => {
    if (before) {
      Object.defineProperty(globalThis, name, before);
    } else {
      Reflect.deleteProperty(globalThis, name);
    }
  });
  stubbed.clear();
});

const WORDS: Omit<IWorldWordsNode, 'text' | 'align'> = {
  type: 'words',
  font: 'oswald',
  weight: 700,
  italic: false,
  height: 1,
  anchor: 'middle',
  lineSpacing: 1.5,
  letterSpacing: 0.1,
  material: '',
  faceCamera: false,
  position: [0, 0, 0],
  rotation: [0, 0, 0],
  scale: [1, 1, 1],
  visible: 1,
  castShadow: false,
  receiveShadow: false,
  children: [],
};

const PACK = {
  schema: 1,
  id: 'title',
  version: 1,
  contract: 8,
  names: { en: 'Title' },
  fallbackStyle: 'skyline',
  swatch: [],
  source: '',
  params: [],
} as unknown as IScenePack;

/** `nodes` read as a world and built, with the camera it was built for. */
const build = (nodes: unknown[]) => {
  const world = normalizeSceneWorld(
    {
      materials: { neon: { kind: 'glow', colour: '#ff3cac' } },
      nodes,
    },
    [],
  );
  if (!world) {
    throw new Error('no world');
  }
  const inputs = createWorldInputs({ ...PACK, world } as IScenePack, null);
  const camera = new PerspectiveCamera(50, 16 / 9, 0.1, 100);
  const built = buildWorldNodes(
    world,
    inputs,
    {
      inputs,
      declarations: '',
      atlas: null,
      fogToBackdrop: false,
      mirror: null,
    },
    {},
    camera,
  );
  /** The plane of the `index`th node, inside the group its formulas place. */
  const plane = (index: number) =>
    (built.root.children[index] as Group).children[0] as Mesh;
  return { built, camera, plane };
};

describe('words drawn in a world', () => {
  it('draws each line at its spacing and alignment', () => {
    const size = { width: 600, height: 400, linePixels: 100 };
    const lines = { ...WORDS, text: 'One\nTwo\nThree' };
    // A line's middle is the padding and half a line box down, then a
    // line's spacing for each line after: 25 + 75, then 150 more each.
    const ys = [100, 250, 400];

    const canvas = fakeCanvas(1, 1);
    drawWords({ ...lines, align: 'start' }, size, canvas);
    expect([canvas.width, canvas.height]).toEqual([600, 400]);
    expect(drawn.map((line) => [line.text, line.x, line.y])).toEqual([
      ['One', 25, ys[0]],
      ['Two', 25, ys[1]],
      ['Three', 25, ys[2]],
    ]);
    expect(drawn[0]).toMatchObject({
      font: '700 100px "Oswald", sans-serif',
      align: 'left',
      baseline: 'middle',
      spacing: '10px',
    });

    drawn = [];
    drawWords({ ...lines, align: 'centre' }, size, canvas);
    expect(drawn.map((line) => [line.x, line.align])).toEqual([
      [300, 'center'],
      [300, 'center'],
      [300, 'center'],
    ]);

    drawn = [];
    drawWords(
      { ...lines, align: 'end', font: 'eb-garamond', italic: true },
      size,
      canvas,
    );
    expect(drawn.map((line) => [line.x, line.align])).toEqual([
      [575, 'right'],
      [575, 'right'],
      [575, 'right'],
    ]);
    expect(drawn[0].font).toBe('italic 700 100px "EB Garamond", serif');
  });

  // A hundred short lines far apart need more height than the longest side
  // a texture may have, even at the fewest pixels a line is counted at: the
  // reader caps the texture there. Every line must still be drawn inside it,
  // smaller, never the last ones cut off below its edge.
  it('draws every line of words taller than a texture may be, smaller', () => {
    const tall = {
      ...WORDS,
      align: 'centre' as const,
      text: Array.from({ length: 100 }, () => 'a').join('\n'),
      lineSpacing: 4,
    };
    const counted = wordsTextureSize(tall);
    expect(counted.height).toBe(WORDS_TEXTURE_SIDE);
    const canvas = fakeCanvas(1, 1);
    const size = fitWords(tall, counted, canvas);
    expect(size.height).toBeLessThanOrEqual(counted.height);
    expect(size.width).toBeLessThanOrEqual(counted.width);
    drawWords(tall, size, canvas);
    expect(drawn).toHaveLength(100);
    // The last line's middle, and half a line box below it, inside.
    expect(
      drawn[drawn.length - 1].y + 0.75 * size.linePixels,
    ).toBeLessThanOrEqual(size.height);
    // Words that fit are drawn at the size the reader counted, as before.
    const short = { ...WORDS, align: 'centre' as const, text: 'One\nTwo' };
    const fits = wordsTextureSize(short);
    expect(fitWords(short, fits, canvas).linePixels).toBe(fits.linePixels);
  });

  it('the plane’s shape is the texture’s, and its anchor moves it', () => {
    const { plane } = build([
      { ...WORDS, text: 'Top', align: 'start', anchor: 'top' },
      { ...WORDS, text: 'Middle', align: 'centre', anchor: 'middle' },
      { ...WORDS, text: 'Bottom', align: 'end', anchor: 'bottom' },
    ]);
    const boxes = [0, 1, 2].map((index) => {
      const mesh = plane(index);
      mesh.geometry.computeBoundingBox();
      const box = mesh.geometry.boundingBox!;
      const mask = (mesh.material as MeshBasicMaterial).alphaMap!;
      const { width, height } = mask.image as { width: number; height: number };
      // The plane is the texture's shape, in the letters' size.
      expect((box.max.x - box.min.x) / (box.max.y - box.min.y)).toBeCloseTo(
        width / height,
        6,
      );
      return box;
    });
    const pad = WORDS_PADDING;
    // Its text's top, middle or bottom stands at the node; the padding
    // reaches past it.
    expect(boxes[0].max.y).toBeCloseTo(pad, 6);
    expect(boxes[1].max.y).toBeCloseTo(-boxes[1].min.y, 6);
    expect(boxes[2].min.y).toBeCloseTo(-pad, 6);
    // So does its start, middle or end, across.
    expect(boxes[0].min.x).toBeCloseTo(-pad, 6);
    expect(boxes[1].max.x).toBeCloseTo(-boxes[1].min.x, 6);
    expect(boxes[2].max.x).toBeCloseTo(pad, 6);
  });

  it('the letters are the material’s alpha, read from a one-byte texture', () => {
    const { plane } = build([
      { ...WORDS, text: 'Glow', align: 'centre', material: 'neon' },
      { ...WORDS, text: 'Plain', align: 'centre', material: 'missing' },
    ]);
    const material = plane(0).material as MeshBasicMaterial;
    const mask = material.alphaMap!;
    expect(mask.format).toBe(RedFormat);
    expect(mask.generateMipmaps).toBe(true);
    expect(material.transparent).toBe(true);
    expect(material.alphaTest).toBeGreaterThan(0);
    // Three reads an alpha map's green; this program reads its red.
    expect(ShaderChunk.alphamap_fragment).toContain(').g;');
    expect(MASK_FROM_RED).toContain(').r;');
    expect(MASK_FROM_RED).not.toContain(').g;');
    const shader = {
      uniforms: {},
      vertexShader: '',
      fragmentShader: 'void main() {\n#include <alphamap_fragment>\n}',
    };
    material.onBeforeCompile(shader as never, undefined as never);
    expect(shader.fragmentShader).toContain(MASK_FROM_RED);
    // A material the world does not have is a white glow, as a ribbon's.
    expect((plane(1).material as MeshBasicMaterial).color.getHexString()).toBe(
      'ffffff',
    );
  });

  it('the texture is drawn once, not per frame', () => {
    const nodes = [{ ...WORDS, text: 'Once', align: 'centre' }];
    const first = build(nodes);
    expect(drawn.map((line) => line.text)).toEqual(['Once']);
    for (let frame = 0; frame < 30; frame += 1) {
      first.built.update(1 / 60);
    }
    expect(drawn).toHaveLength(1);
    // The same words, rebuilt as the Studio rebuilds a world on a save.
    first.built.dispose();
    build(nodes);
    expect(drawn).toHaveLength(1);
    // Other words are drawn.
    build([{ ...WORDS, text: 'Twice', align: 'centre' }]);
    expect(drawn.map((line) => line.text)).toEqual(['Once', 'Twice']);
  });

  it('fonts load into the set it is given', async () => {
    const made: { family: string; source: unknown; descriptors: unknown }[] =
      [];
    /** Constructed with `new`, like `FakeOffscreenCanvas`. */
    function FakeFontFace(
      family: string,
      source: unknown,
      descriptors: unknown,
    ) {
      const face = {
        family,
        source,
        descriptors,
        load: () => Promise.resolve(face),
      };
      made.push(face);
      return face;
    }
    stubGlobal('FontFace', FakeFontFace);
    const set = { add: jest.fn() } as unknown as FontFaceSet;

    await loadWorldFonts(['oswald', 'eb-garamond'], set, WORLD_FONT_FILES);
    const wanted = WORLD_FONT_FILES.filter(
      (file) => file.font === 'oswald' || file.font === 'eb-garamond',
    );
    expect(set.add).toHaveBeenCalledTimes(wanted.length);
    expect(made.map((face) => face.family).sort()).toEqual(
      wanted
        .map((file) => (file.font === 'oswald' ? 'Oswald' : 'EB Garamond'))
        .sort(),
    );
    expect(made[0].descriptors).toMatchObject({
      weight: '400 700',
      style: wanted[0].style,
      unicodeRange: wanted[0].unicodeRange,
    });

    // Never twice into the same set; into another, again.
    await loadWorldFonts(['oswald'], set, WORLD_FONT_FILES);
    expect(set.add).toHaveBeenCalledTimes(wanted.length);
    const other = { add: jest.fn() } as unknown as FontFaceSet;
    await loadWorldFonts(['oswald'], other, WORLD_FONT_FILES);
    expect(other.add).toHaveBeenCalled();

    // A file inlined by the build is given to the face as its bytes.
    made.length = 0;
    await loadWorldFonts(['montserrat'], { add: jest.fn() } as never, [
      {
        font: 'montserrat',
        style: 'normal',
        unicodeRange: 'U+0000-00FF',
        url: 'data:font/woff2;base64,AAEC',
      },
    ]);
    expect([...new Uint8Array(made[0].source as ArrayBuffer)]).toEqual([
      0, 1, 2,
    ]);
  });

  it('every font the app ships has its files and its licence', () => {
    const world = path.join(__dirname, '../../../renderer/graph/world');
    const folder = path.join(world, 'fonts');
    // Jest stands one stub in for every font file, so which file each entry
    // names is read from the list's own imports.
    const source = readFileSync(path.join(world, 'worldFontFiles.ts'), 'utf8');
    const imported = new Map(
      [
        ...source.matchAll(
          /^import (\w+) from '\.\/fonts\/([\w-]+)\/([\w.-]+\.woff2)';$/gm,
        ),
      ].map(([, name, id, file]) => [name, { id, file }]),
    );
    const entries = [
      ...source.matchAll(
        /font: '([\w-]+)',\s*style: '(normal|italic)',\s*unicodeRange:\s*'[^']*',\s*url: (\w+),/g,
      ),
    ].map(([, font, style, name]) => ({ font, style, ...imported.get(name) }));
    expect(entries).toHaveLength(WORLD_FONT_FILES.length);
    expect(entries.length).toBe(imported.size);
    entries.forEach((entry) => {
      // Each entry names a file of its own font, in its own style.
      expect(entry.id).toBe(entry.font);
      expect(entry.file).toContain(`-${entry.style}-`);
    });
    WORLD_FONTS.forEach((font) => {
      const files = readdirSync(path.join(folder, font.id));
      expect(files).toContain('OFL.txt');
      const fonts = files.filter((file) => file.endsWith('.woff2')).sort();
      const listed = WORLD_FONT_FILES.filter((file) => file.font === font.id);
      // Every file on disk is listed, and nothing else.
      expect(
        entries
          .filter((entry) => entry.font === font.id)
          .map((entry) => entry.file)
          .sort(),
      ).toEqual(fonts);
      // Upright and, where the font has one, italic, for Latin at least.
      expect(listed.some((file) => file.style === 'normal')).toBe(true);
      expect(listed.some((file) => file.style === 'italic')).toBe(font.italic);
      // Cyrillic files exactly for the fonts that say they draw Cyrillic.
      expect(listed.some((file) => file.unicodeRange.includes('U+0400'))).toBe(
        font.scripts.includes('cyrillic'),
      );
    });
  });

  it('faceCamera turns it toward the camera', () => {
    const { built, camera, plane } = build([
      {
        ...WORDS,
        text: 'Facing',
        align: 'centre',
        faceCamera: true,
        rotation: [0.4, 'time', 0.2],
        children: [],
      },
      { ...WORDS, text: 'Still', align: 'centre', rotation: [0, 1, 0] },
    ]);
    camera.position.set(5, 3, 10);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    built.update(1 / 60);
    const seen = camera.getWorldQuaternion(new Quaternion());
    const facing = plane(0).getWorldQuaternion(new Quaternion());
    expect(facing.angleTo(seen)).toBeLessThan(1e-6);
    // Never skipped for bounds that are not where it is drawn.
    expect(plane(0).frustumCulled).toBe(false);
    // Words that do not face the camera keep the turn their node gives them.
    const still = plane(1).getWorldQuaternion(new Quaternion());
    expect(still.angleTo(seen)).toBeGreaterThan(0.1);
    expect(plane(1).frustumCulled).toBe(true);
  });
});
