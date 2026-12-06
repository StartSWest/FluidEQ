/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Words in a 3D world, as data: lettering that stands
 * in the scene, read the way the rest of a world is read. Everything is
 * bounded, a part this version cannot use is dropped, and the rest of the
 * world is still a world.
 */

import { WORLD_LIMITS, type IWorldWordsNode } from 'common/sceneWorld';
import normalizeSceneWorld from 'common/sceneWorldRead';
import {
  WORDS_TEXTURE_SIDE,
  WORLD_FONTS,
  wordsTextureSize,
} from 'common/sceneWorldWords';

const MATERIALS = {
  neon: { kind: 'glow', colour: '#ff3cac', emissiveIntensity: 3 },
};

const CUBE = {
  type: 'mesh',
  name: 'Cube',
  geometry: { kind: 'box' },
  material: 'neon',
};

const read = (nodes: unknown[]) => {
  const world = normalizeSceneWorld({ materials: MATERIALS, nodes }, []);
  if (!world) {
    throw new Error('no world');
  }
  return world.nodes;
};

const words = (node: unknown): IWorldWordsNode => {
  const read = node as IWorldWordsNode;
  expect(read.type).toBe('words');
  return read;
};

describe('a words node, as data', () => {
  it('reads a words node and fills its defaults', () => {
    const [plain] = read([{ type: 'words', text: 'Neon\nNights' }]);
    expect(plain).toEqual({
      type: 'words',
      text: 'Neon\nNights',
      font: WORLD_FONTS[0].id,
      weight: 400,
      italic: false,
      height: 1,
      align: 'centre',
      anchor: 'middle',
      lineSpacing: 1.2,
      letterSpacing: 0,
      material: '',
      faceCamera: false,
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      visible: 1,
      castShadow: false,
      receiveShadow: false,
      children: [],
    });

    const [told] = read([
      {
        type: 'words',
        name: 'Title',
        text: 'Après minuit',
        font: 'eb-garamond',
        weight: 700,
        italic: true,
        height: '1 + bass * 0.5',
        align: 'start',
        anchor: 'bottom',
        lineSpacing: 1.5,
        letterSpacing: 0.1,
        material: 'neon',
        faceCamera: true,
        position: [0, 2, -4],
        visible: 'beat > 0.5 ? 1 : 0',
        children: [CUBE],
      },
    ]);
    expect(words(told)).toMatchObject({
      name: 'Title',
      text: 'Après minuit',
      font: 'eb-garamond',
      weight: 700,
      italic: true,
      height: '1 + bass * 0.5',
      align: 'start',
      anchor: 'bottom',
      lineSpacing: 1.5,
      letterSpacing: 0.1,
      material: 'neon',
      faceCamera: true,
      position: [0, 2, -4],
      visible: 'beat > 0.5 ? 1 : 0',
    });
    expect(told.children).toHaveLength(1);
  });

  it('keeps the text as written, with one kind of line break and no control characters', () => {
    const [node] = read([
      { type: 'words', text: 'One\r\nTwo\rThree\tfour\u0007\u200b' },
    ]);
    // A tab is a space; a bell, a zero-width space and the like draw
    // nothing and are left out; every line break is "\n".
    expect(words(node).text).toBe('One\nTwo\nThree four');
  });

  // The zero-width joiner and non-joiner choose how Devanagari letters join
  // (Hindi is one of the app's languages) and build emoji: they draw no mark
  // of their own, but change what is drawn, so they stay.
  it('keeps the joiners that change how letters join', () => {
    const [node] = read([{ type: 'words', text: 'क्‍ष क्‌ष 👩‍🎤' }]);
    expect(words(node).text).toBe('क्‍ष क्‌ष 👩‍🎤');
  });

  it('drops a words node past the eighth, and cuts text past 200 characters', () => {
    const many = Array.from(
      { length: WORLD_LIMITS.wordsNodes + 2 },
      (_, i) => ({
        type: 'words',
        text: `Line ${String(i + 1)}`,
      }),
    );
    const nodes = read([...many, CUBE]);
    expect(nodes.filter((node) => node.type === 'words')).toHaveLength(
      WORLD_LIMITS.wordsNodes,
    );
    // The rest of the world is kept.
    expect(nodes[nodes.length - 1]).toMatchObject({
      type: 'mesh',
      name: 'Cube',
    });

    // Counted in characters, not in UTF-16 units: a character past the
    // 200th is cut, and one made of two units is never cut in half.
    expect(WORLD_LIMITS.wordsCharacters).toBe(200);
    const long = `${'a'.repeat(199)}😀b`;
    const [cut] = read([{ type: 'words', text: long }]);
    expect(words(cut).text).toBe(`${'a'.repeat(199)}😀`);
    expect(Array.from(words(cut).text)).toHaveLength(200);
  });

  it('an unknown font becomes the first font; an unknown weight becomes 400', () => {
    const [unknown, medium, spelled, oswald] = read([
      { type: 'words', text: 'A', font: 'comic-sans', weight: 900 },
      { type: 'words', text: 'B', font: 'oswald', weight: 500 },
      { type: 'words', text: 'C', font: 'montserrat', weight: '700' },
      // Oswald has no italic: the words are upright, never slanted by a
      // browser's guess at one.
      { type: 'words', text: 'D', font: 'oswald', weight: 700, italic: true },
    ]);
    expect(words(unknown)).toMatchObject({
      font: WORLD_FONTS[0].id,
      weight: 400,
    });
    expect(words(medium)).toMatchObject({ font: 'oswald', weight: 400 });
    expect(words(spelled)).toMatchObject({ font: 'montserrat', weight: 400 });
    expect(words(oswald)).toMatchObject({
      font: 'oswald',
      weight: 700,
      italic: false,
    });
    // Every font the app ships: OFL, upright and bold, its family named.
    expect(WORLD_FONTS.length).toBeGreaterThanOrEqual(6);
    WORLD_FONTS.forEach((font) => {
      expect(font.licence).toBe('OFL-1.1');
      expect(font.weights).toEqual([400, 700]);
      expect(font.family).not.toBe('');
    });
  });

  it('a words node with empty text is dropped', () => {
    const nodes = read([
      { type: 'words', text: '', children: [CUBE] },
      { type: 'words', text: '  \n \t ' },
      { type: 'words' },
      { type: 'words', text: 42 },
      { type: 'words', text: '\u200b\u0007' },
      CUBE,
    ]);
    // Nothing to draw, so nothing: its children go with it, as with any
    // node that is dropped.
    expect(nodes).toHaveLength(1);
    expect(nodes[0]).toMatchObject({ type: 'mesh', name: 'Cube' });
  });

  it('the texture is capped at 2048 and counted in the world’s cost', () => {
    expect(WORDS_TEXTURE_SIDE).toBe(2048);
    const sized = (text: string, extra: Partial<IWorldWordsNode> = {}) =>
      wordsTextureSize({
        text,
        font: 'montserrat',
        weight: 400,
        italic: false,
        lineSpacing: 1.2,
        letterSpacing: 0,
        ...extra,
      });

    // A long line meets the cap along its length, and its height follows.
    const line = sized('a'.repeat(200));
    expect(line.width).toBe(2048);
    expect(line.height).toBeLessThan(line.width);
    // So do many short lines, down the other side.
    const column = sized(Array.from({ length: 100 }, () => 'a').join('\n'));
    expect(column.height).toBeLessThanOrEqual(2048);
    expect(column.width).toBeLessThan(column.height);
    // A short word gets all the sharpness a line may have, and no more.
    const short = sized('Hi');
    expect(short.linePixels).toBe(512);
    expect(Math.max(short.width, short.height)).toBeLessThan(2048);
    // Wider letters, bold or spaced, ask for more.
    expect(sized('Wide', { weight: 700 }).width).toBeGreaterThan(
      sized('Wide').width,
    );
    expect(sized('Wide', { letterSpacing: 0.5 }).width).toBeGreaterThan(
      sized('Wide').width,
    );

    // The world's texture pixels are a budget: the block that would take
    // it past is dropped, like a copy past the copy limit, and what fits
    // is kept.
    const block = Array.from({ length: 11 }, () => 'W'.repeat(17)).join('\n');
    const { width, height } = sized(block);
    const fits = Math.floor(WORLD_LIMITS.wordsPixels / (width * height));
    expect(fits).toBeGreaterThan(0);
    expect(fits).toBeLessThan(WORLD_LIMITS.wordsNodes);
    const nodes = read([
      ...Array.from({ length: WORLD_LIMITS.wordsNodes }, () => ({
        type: 'words',
        text: block,
        font: 'montserrat',
      })),
      CUBE,
    ]);
    expect(nodes.filter((node) => node.type === 'words')).toHaveLength(fits);
    expect(nodes[nodes.length - 1]).toMatchObject({ type: 'mesh' });
  });

  it('a pack with words still reads in a world without them', () => {
    // What an engine that has not heard of a kind of node does with it,
    // as FluidEQ's does with words: leaves it out and keeps every other
    // node, in its order. A kind newer than this engine is read the same.
    const nodes = read([
      { type: 'light', light: { kind: 'point' } },
      { type: 'lettering-in-3d', text: 'From a newer engine' },
      { type: 'words', text: 'Here' },
      CUBE,
    ]);
    expect(nodes.map((node) => node.type)).toEqual(['light', 'words', 'mesh']);

    // A world of words alone is a world: it has something to draw.
    expect(read([{ type: 'words', text: 'Alone' }])).toHaveLength(1);
  });
});
