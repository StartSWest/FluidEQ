/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { parsePictures, readLookPack } from 'common/lookPack';
import lookPackRefusals from 'common/lookPackRefusals';
import {
  MAX_SURFACE_STRENGTH,
  WINDOW_WORDS,
  hexContrast,
  parseThemeWords,
} from 'common/lookPackWords';

/** A theme's own words, and how much of its material may stand under them. */

const CREAM = { text: '#fff3dc', muted: '#e8d3ae', faint: '#d2b88c' };
/** A walnut's lightest patch, and a pale oak's. */
const WALNUT = '#5a3a22';
const OAK = '#a8825a';

const GRAIN = {
  angle: 0,
  stops: [
    ['#ffffff', 0],
    ['#d8d8d8', 100],
  ],
};

const packOf = (panes: object, theme: object = {}) =>
  JSON.stringify({
    format: 'fluideq-look-pack',
    schema: 1,
    kind: 'theme',
    id: 'walnut-test',
    version: 1,
    names: { en: 'Walnut' },
    pictures: {},
    theme: {
      shade: 20,
      brightness: 'dark',
      surfaces: {
        panes: {
          strength: 0.95,
          layers: [
            {
              gradient: {
                angle: 0,
                stops: [
                  [WALNUT, 0],
                  ['#2a170a', 100],
                ],
              },
            },
          ],
          ...panes,
        },
      },
      ...theme,
    },
  });

const strengthOf = (text: string) => {
  const read = readLookPack(text);
  if (!read.ok) {
    throw new Error(`not read: ${read.reason}`);
  }
  return read.pack.theme?.surfaces?.panes?.strength;
};

describe('a theme’s own words', () => {
  it('measures contrast as WCAG does', () => {
    expect(hexContrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(hexContrast('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
  });

  it('takes a side whole or not at all', () => {
    expect(parseThemeWords({ dark: CREAM })).toEqual({ dark: CREAM });
    expect(
      parseThemeWords({ dark: { ...CREAM, faint: undefined } }),
    ).toBeUndefined();
  });

  it('never turns the window round', () => {
    expect(parseThemeWords({ light: CREAM })).toBeUndefined();
    expect(parseThemeWords({ dark: WINDOW_WORDS.light })).toBeUndefined();
  });
});

describe('material under the window’s words', () => {
  it('stands whole where every word reads on the hardest colour in it', () => {
    const text = packOf({ hardest: WALNUT }, { words: { dark: CREAM } });
    expect(strengthOf(text)).toBe(0.95);
    expect(lookPackRefusals(text)).toEqual([]);
  });

  it('is held at a third without that colour, and says so', () => {
    const text = packOf({});
    expect(strengthOf(text)).toBe(MAX_SURFACE_STRENGTH);
    expect(lookPackRefusals(text)).toEqual([
      {
        at: 'theme.surfaces.panes.strength',
        wrong: 'no-hardest',
        read: MAX_SURFACE_STRENGTH,
      },
    ]);
  });

  it('is held at a third where a word is lost on it, naming the word', () => {
    const text = packOf({ hardest: OAK }, { words: { dark: CREAM } });
    expect(strengthOf(text)).toBe(MAX_SURFACE_STRENGTH);
    const [refusal] = lookPackRefusals(text);
    expect(refusal).toMatchObject({ wrong: 'words-unreadable', ink: 'faint' });
    expect(refusal?.contrast).toBeLessThan(4.5);
  });

  it('has to be read on in both windows when the theme is worn in both', () => {
    const text = packOf({ hardest: WALNUT }, { brightness: undefined });
    expect(strengthOf(text)).toBe(MAX_SURFACE_STRENGTH);
  });

  it('is what it always was up to a third, with no colour asked for', () => {
    const text = packOf({ strength: 0.34 });
    expect(strengthOf(text)).toBe(0.34);
    expect(lookPackRefusals(text)).toEqual([]);
  });
});

describe('a theme’s quieter words', () => {
  const wordsOf = (text: string) => {
    const read = readLookPack(text);
    return read.ok ? read.pack.theme?.words : undefined;
  };
  const pale = { layers: [{ gradient: GRAIN }], strength: 0.35 };

  it('are read as written, and the surface that does not say what they stand on is named', () => {
    const text = packOf({ ...pale }, { words: { dark: CREAM } });
    expect(wordsOf(text)).toEqual({ dark: CREAM });
    expect(lookPackRefusals(text)).toEqual([
      {
        at: 'theme.words.dark',
        wrong: 'no-hardest',
        on: 'theme.surfaces.panes',
      },
    ]);
  });

  it('say nothing where every surface says it, or lays nothing', () => {
    const words = { dark: CREAM };
    [
      { ...pale, hardest: OAK },
      { ...pale, strength: 0 },
    ].forEach((panes) =>
      expect(lookPackRefusals(packOf(panes, { words }))).toEqual([]),
    );
  });
});

describe('what a maker is told of a surface', () => {
  const said = (panes: object, theme: object = {}) =>
    lookPackRefusals(packOf({ strength: 0.3, ...panes }, theme)).map(
      ({ at, wrong }) => `${at.replace('theme.surfaces.', '')} ${wrong}`,
    );
  const layer = { gradient: GRAIN };

  it.each([
    ['nothing, of one drawn as written', {}, []],
    [
      'a strength in percent',
      { strength: 35 },
      ['panes.strength out-of-range'],
    ],
    [
      'a fifth layer',
      { layers: [layer, layer, layer, layer, layer] },
      ['panes.layers too-many-layers'],
    ],
    [
      'a picture the pack does not bring',
      { layers: [layer, { picture: 'gone', width: 9, height: 9 }] },
      ['panes.layers.1.picture no-such-picture'],
    ],
    [
      'a gradient with no stops',
      { layers: [{ gradient: { angle: 0 } }] },
      ['panes.layers.0 incomplete'],
    ],
    [
      'a blend it does not know',
      { layers: [{ ...layer, blend: 'burn-it' }] },
      ['panes.layers.0.blend not-a-choice'],
    ],
  ])('%s', (_what, panes, refusals) => {
    expect(said(panes)).toEqual(refusals);
  });

  it('a surface the window does not have', () => {
    expect(said({}, { surfaces: { pane: {} } })).toEqual(['pane not-known']);
  });
});

describe('a pack’s pictures', () => {
  const TINY = 'data:image/png;base64,iVBORw0KGgo=';
  const many = (count: number) =>
    Object.fromEntries(
      Array.from({ length: count }, (_, at) => [`picture-${at}`, TINY]),
    );

  it('are 128 at most, and one too many is said', () => {
    const said: unknown[] = [];
    const read = (count: number) =>
      Object.keys(parsePictures(many(count), (refusal) => said.push(refusal)))
        .length;
    expect(read(128)).toBe(128);
    expect(said).toEqual([]);
    expect(read(129)).toBe(128);
    expect(said).toEqual([
      { at: 'pictures', wrong: 'too-many-pictures', read: 128 },
    ]);
  });
});
