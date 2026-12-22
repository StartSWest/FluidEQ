/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A pack's meter as an object of its own pictures (`common/meterObject.ts`).
 * It stands inside the recipe the pack already has, at the same schema: an
 * app that cannot read it goes on drawing the form and the art beside it, so
 * a theme somebody owns never loses its meter.
 */

import { readMeterRecipe } from 'common/instrumentPack';
import { parsePictures } from 'common/lookPack';

const INKS = {
  safe: '#10a060',
  hot: '#e0a020',
  over: '#e04020',
  clip: '#ff2010',
  well: '#081018',
  unlit: '#203040',
};
const PICTURES = Object.fromEntries(
  ['case', 'chip', 'top', 'peak', 'lamp', 'figures', 'glint'].map((name) => [
    name,
    'data:image/webp;base64,AAAA',
  ]),
);
const label = (db: number) => ({
  db,
  picture: 'figures',
  aspect: 1,
  from: 0.1,
  to: 0.2,
});
const OBJECT = {
  top: 30,
  foot: 34,
  channels: [21, 75],
  case: { picture: 'case', height: 215, top: 43, foot: 52 },
  column: {
    width: 26,
    height: 12,
    pitch: 6,
    pieces: { safe: ['chip'], hot: ['chip'], over: ['chip'] },
  },
  peak: { picture: 'peak', width: 30, height: 5 },
  lamp: { picture: 'lamp', width: 26, height: 26, y: 14 },
  scale: {
    labels: [label(0), label(-12), label(-60)],
    size: 10,
    x: 48,
    ink: '#ffffff',
  },
  name: '#ffffff',
};

const recipeWith = (object: unknown, schema = 1) =>
  readMeterRecipe(
    { schema, style: 'leds', dark: INKS, light: INKS, glow: 0, object },
    PICTURES,
  );
const objectOf = (object: unknown) => {
  const read = recipeWith(object);
  return read.ok ? read.recipe.object : undefined;
};

describe("a pack's object meter", () => {
  it('is read beside the form and the inks an older app draws', () => {
    const read = recipeWith(OBJECT);
    expect(read.ok && read.recipe.style).toBe('leds');
    expect(read.ok && read.recipe.object?.channels).toEqual([21, 75]);
  });

  it('puts the clip lamps over their channels unless the pack says where', () => {
    expect(objectOf(OBJECT)?.lamp.x).toEqual([21, 75]);
    const aside = { ...OBJECT, lamp: { ...OBJECT.lamp, x: [42, 54] } };
    expect(objectOf(aside)?.lamp.x).toEqual([42, 54]);
  });

  it.each([
    ['a case', { case: { ...OBJECT.case, picture: 'missing' } }],
    ['a column', { column: { ...OBJECT.column, width: 400 } }],
    ['a held peak', { peak: undefined }],
    ['a scale', { scale: { ...OBJECT.scale, labels: [] } }],
    [
      'a middle to repeat down the case',
      { case: { ...OBJECT.case, height: 95.001 } },
    ],
  ])('is dropped whole without %s, and the form is still drawn', (_, part) => {
    const read = recipeWith({ ...OBJECT, ...part });
    expect(read.ok).toBe(true);
    expect(read.ok && read.recipe.object).toBeUndefined();
  });

  it('leaves out the dressing it cannot read and keeps the reading', () => {
    const object = objectOf({
      ...OBJECT,
      somethingNewer: { anything: 1 },
      head: { safe: 'top', hot: 'top', over: 'nowhere', width: 30, height: 14 },
      motes: [{ picture: 'glint', width: 8, height: 8, count: 900, speed: 5 }],
      column: {
        ...OBJECT.column,
        liquid: { depth: 2 },
        flow: [
          { picture: 'glint', height: 150, speed: 40 },
          { picture: 'glint', height: 150, speed: 4000 },
        ],
      },
    });
    expect(object?.head).toBeUndefined();
    expect(object?.motes).toEqual([]);
    expect(object?.column.liquid).toBeUndefined();
    expect(object?.column.flow).toHaveLength(1);
  });

  it('knows a picture by the pack that brings it, and by nothing else', () => {
    const pictures = parsePictures(PICTURES);
    const withCase = (picture: string) =>
      readMeterRecipe(
        {
          schema: 1,
          style: 'leds',
          dark: INKS,
          light: INKS,
          glow: 0,
          object: { ...OBJECT, case: { ...OBJECT.case, picture } },
        },
        pictures,
      );
    const [good, bad] = ['case', 'constructor'].map(withCase);
    expect(good.ok && good.recipe.object).toBeDefined();
    expect(bad.ok && bad.recipe.object).toBeUndefined();
  });

  it('refuses a figure that begins after it ends', () => {
    const labels = [label(0), { ...label(-12), from: 0.5, to: 0.4 }];
    const object = objectOf({ ...OBJECT, scale: { ...OBJECT.scale, labels } });
    expect(object?.scale.labels.map(({ db }) => db)).toEqual([0]);
  });

  it('prints its figures on both sides where the pack asks for it', () => {
    const scale = { ...OBJECT.scale, twin: { x: 84, align: 'left' } };
    expect(objectOf({ ...OBJECT, scale })?.scale.twin).toEqual({
      x: 84,
      align: 'left',
    });
    const wild = { ...OBJECT.scale, twin: { x: 900, align: 'left' } };
    expect(objectOf({ ...OBJECT, scale: wild })?.scale.twin).toBeUndefined();
  });

  describe('with needles', () => {
    const DIAL = {
      case: OBJECT.case,
      face: { picture: 'chip', width: 94, height: 128 },
      needle: { picture: 'top', width: 9, height: 78, pivot: 1 },
      pivot: { x: 47, y: 101 },
      marks: [
        { db: -60, turn: -30 },
        { db: 0, turn: 30 },
      ],
      lamp: { x: 78, y: 16 },
      letter: { x: 16, y: 16, ink: '#201008' },
    };
    const dialOf = (dial: unknown) => objectOf({ ...OBJECT, dial })?.dial;

    it('reads them beside the column an app without them draws', () => {
      const object = objectOf({ ...OBJECT, dial: DIAL });
      expect(object?.dial?.marks).toHaveLength(2);
      expect(object?.column.pitch).toBe(6);
    });

    it.each([
      ['no face', { face: { ...DIAL.face, picture: 'missing' } }],
      ['one mark', { marks: DIAL.marks.slice(0, 1) }],
      ['marks that fall', { marks: [...DIAL.marks].reverse() }],
      [
        'a mark that cannot be read',
        { marks: [...DIAL.marks, { db: 'loud', turn: 40 }] },
      ],
      ['a letter with no ink', { letter: { x: 16, y: 16 } }],
    ])('draws the column with %s', (_, part) => {
      const object = objectOf({ ...OBJECT, dial: { ...DIAL, ...part } });
      expect(object).toBeDefined();
      expect(object?.dial).toBeUndefined();
    });

    it('leaves out the dressing it cannot read', () => {
      const dial = dialOf({ ...DIAL, lit: 'missing', glass: 'glint' });
      expect(dial?.lit).toBeUndefined();
      expect(dial?.glass).toBe('glint');
    });
  });
});
