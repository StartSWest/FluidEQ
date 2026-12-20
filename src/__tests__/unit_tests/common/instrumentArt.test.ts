/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A meter or top wave pack that draws itself (Ivan, 2026-12-16: "I want
 * more different meters and its indicators db and all things"): its `art`
 * is read as data beside the form and inks every app already draws, so an
 * app that cannot read the art still draws the pack, and one that can never
 * draws a part it does not understand. Each rule has a case read and one
 * left out.
 */

import { readLookPack } from 'common/lookPack';
import { INSTRUMENT_SCHEMA } from 'common/instrumentPack';
import { artColourFor } from 'common/instrumentArt';

const PICTURE = `data:image/webp;base64,${'A'.repeat(64)}`;

const METER_INKS = {
  safe: '#3cf07a',
  hot: '#ffc23a',
  over: '#ff9d4a',
  clip: '#ff4b3a',
  well: '#0b1a12',
  unlit: '#16301f',
};

const WAVE_INKS = {
  stops: [
    { colour: '#3fd8ff', at: 0 },
    { colour: '#ff3fd0', at: 1 },
  ],
  light: '#fff2fb',
  unlit: '#2a1030',
  body: 0.3,
};

const meterArt = (): Record<string, unknown> => ({
  plate: {
    fill: '#0d2244',
    edge: '#4a6a9a',
    picture: 'plate',
    tile: 80,
    radius: 4,
  },
  well: { fill: '#0e2a52', edge: '#cfe6ff', edgeWidth: 0.8, width: 14 },
  level: { kind: 'bar', texture: 'fill', tile: 8, cap: '#e8f2ff' },
  zones: { safe: '#7ab8ff', hot: '#7ab8ff', over: '#7ab8ff', unlit: '#0e2a52' },
  scale: {
    labels: [
      { db: 0, picture: 'lbl-0', aspect: 0.8 },
      { db: -6, picture: 'lbl-6', aspect: 1.6 },
    ],
    letters: [
      { db: 0, picture: 'ltr-l', aspect: 0.7 },
      { db: 0, picture: 'ltr-r', aspect: 0.7 },
    ],
    size: 8,
    ink: { dark: '#e8f2ff', light: '#0e2a52' },
    zero: '#ff9a8a',
    ticks: '#cfe6ff',
    side: 'left',
  },
  peak: { colour: '#e8f2ff', shape: 'line' },
  lamp: { on: '#ff7a6a', off: '#21406a', shape: 'square' },
});

const pack = (
  kind: 'meter' | 'wave',
  art: Record<string, unknown>,
  pictures: Record<string, string> = {},
) =>
  JSON.stringify({
    format: 'fluideq-look-pack',
    schema: 1,
    id: `${kind}-blueprint`,
    kind,
    version: 1,
    names: { en: 'Blueprint' },
    pictures,
    ...(kind === 'meter'
      ? {
          meter: {
            schema: INSTRUMENT_SCHEMA,
            style: 'stack',
            dark: METER_INKS,
            light: METER_INKS,
            glow: 3,
            art,
          },
        }
      : {
          wave: {
            schema: INSTRUMENT_SCHEMA,
            style: 'beads',
            dark: WAVE_INKS,
            light: WAVE_INKS,
            glow: 3,
            art,
          },
        }),
  });

const METER_PICTURES = Object.fromEntries(
  ['plate', 'fill', 'lbl-0', 'lbl-6', 'ltr-l', 'ltr-r', 'face'].map((name) => [
    name,
    PICTURE,
  ]),
);

const readMeter = (art: Record<string, unknown>, pictures = METER_PICTURES) => {
  const result = readLookPack(pack('meter', art, pictures));
  if (!result.ok || !result.pack.meter) {
    throw new Error('the meter pack was refused');
  }
  return result.pack.meter;
};

const readWave = (art: Record<string, unknown>, pictures = {}) => {
  const result = readLookPack(pack('wave', art, pictures));
  if (!result.ok || !result.pack.wave) {
    throw new Error('the wave pack was refused');
  }
  return result.pack.wave;
};

describe('a meter pack that draws itself', () => {
  it('reads its plate, wells, textured level, scale in its own lettering, peak and lamps', () => {
    const meter = readMeter(meterArt());
    expect(meter.style).toBe('stack');
    expect(meter.art).toEqual({
      plate: {
        fill: '#0d2244',
        edge: '#4a6a9a',
        picture: 'plate',
        tile: 80,
        radius: 4,
      },
      well: {
        fill: '#0e2a52',
        edge: '#cfe6ff',
        edgeWidth: 0.8,
        width: 14,
        round: 'square',
      },
      level: { kind: 'bar', texture: 'fill', tile: 8, cap: '#e8f2ff' },
      zones: {
        safe: '#7ab8ff',
        hot: '#7ab8ff',
        over: '#7ab8ff',
        unlit: '#0e2a52',
      },
      scale: {
        labels: [
          { db: 0, picture: 'lbl-0', aspect: 0.8 },
          { db: -6, picture: 'lbl-6', aspect: 1.6 },
        ],
        letters: [
          { db: 0, picture: 'ltr-l', aspect: 0.7 },
          { db: 0, picture: 'ltr-r', aspect: 0.7 },
        ],
        size: 8,
        ink: { dark: '#e8f2ff', light: '#0e2a52' },
        zero: '#ff9a8a',
        ticks: '#cfe6ff',
        side: 'left',
      },
      peak: { colour: '#e8f2ff', shape: 'line' },
      lamp: { on: '#ff7a6a', off: '#21406a', shape: 'square' },
    });
  });

  it('reads a ladder of shaped cells, a tube and a needle dial', () => {
    const ladder = readMeter({
      ...meterArt(),
      level: {
        kind: 'ladder',
        segments: 24,
        gap: 2.2,
        shape: 'hex',
        sheen: 0.28,
      },
    });
    expect(ladder.art?.level).toEqual({
      kind: 'ladder',
      segments: 24,
      gap: 2.2,
      shape: 'hex',
      sheen: 0.28,
    });
    expect(
      readMeter({ ...meterArt(), level: { kind: 'tube' } }).art?.level,
    ).toEqual({
      kind: 'tube',
    });
    const dial = {
      kind: 'dial',
      face: 'face',
      aspect: 1.19,
      from: -150,
      to: -30,
      pivotX: 0.5,
      pivotY: 0.75,
      reach: 0.43,
      needle: '#1a0a02',
      needleWidth: 1.1,
      lampX: 0.13,
      lampY: 0.14,
    };
    expect(readMeter({ ...meterArt(), level: dial }).art?.level).toEqual(dial);
  });

  it('draws its form instead when the level is one this app does not draw, or out of bounds', () => {
    const refused = [
      { kind: 'hologram' },
      { kind: 'ladder', segments: 100, gap: 2, shape: 'rect' },
      { kind: 'ladder', segments: 12.5, gap: 2, shape: 'rect' },
      { kind: 'ladder', segments: 12, gap: 2, shape: 'star' },
      {
        kind: 'dial',
        aspect: 1,
        from: 0,
        to: 90,
        pivotX: 0.5,
        pivotY: 1,
        reach: 0.4,
        needle: '#000000',
        lampX: 0,
        lampY: 0,
      },
    ];
    refused.forEach((level) => {
      const meter = readMeter({ ...meterArt(), level });
      expect(meter.art).toBeUndefined();
      // The pack still draws: its own form, in its inks.
      expect(meter.style).toBe('stack');
    });
  });

  it('is drawn without a well too wide for two to stand in the box, or a colour that is not hex', () => {
    expect(
      readMeter({ ...meterArt(), well: { fill: '#000000', width: 30 } }).art,
    ).toBeUndefined();
    expect(
      readMeter({
        ...meterArt(),
        zones: {
          safe: 'red',
          hot: '#ffffff',
          over: '#ffffff',
          unlit: '#000000',
        },
      }).art,
    ).toBeUndefined();
    expect(
      readMeter({ ...meterArt(), peak: { colour: 'url(x)' } }).art,
    ).toBeUndefined();
  });

  it('leaves out a plate picture, a texture or a scale whose pictures it did not bring, and draws the rest', () => {
    const meter = readMeter(meterArt(), { 'lbl-0': PICTURE, 'ltr-l': PICTURE });
    expect(meter.art?.plate).toEqual({
      fill: '#0d2244',
      edge: '#4a6a9a',
      tile: 80,
      radius: 4,
    });
    expect(meter.art?.level).toEqual({ kind: 'bar', tile: 8, cap: '#e8f2ff' });
    // One label is left of two; the letters come as a pair or not at all.
    expect(meter.art?.scale?.labels).toEqual([
      { db: 0, picture: 'lbl-0', aspect: 0.8 },
    ]);
    expect(meter.art?.scale?.letters).toBeUndefined();
    const bare = readMeter(meterArt(), {});
    expect(bare.art?.scale).toBeUndefined();
    expect(bare.art?.well.width).toBe(14);
  });

  it('keeps at most twelve labels, each between -60 and 0 dB', () => {
    const labels = Array.from({ length: 20 }, () => ({
      db: -6,
      picture: 'lbl-6',
      aspect: 1.6,
    }));
    const meter = readMeter({
      ...meterArt(),
      scale: { ...(meterArt().scale as object), labels },
    });
    expect(meter.art?.scale?.labels).toHaveLength(12);
    const out = readMeter({
      ...meterArt(),
      scale: {
        ...(meterArt().scale as object),
        labels: [{ db: 6, picture: 'lbl-6', aspect: 1 }],
      },
    });
    expect(out.art?.scale).toBeUndefined();
  });
});

describe('a top wave pack that draws itself', () => {
  it('reads each kind of figure over its ground and axis', () => {
    const art = {
      ground: {
        fill: '#fbf6e6',
        edge: '#b8a47a',
        grid: '#dccfae',
        columns: 30,
        rows: 3,
      },
      axis: { colour: '#cfe6ff', width: 0.8, dash: [8, 3], at: 'middle' },
      figures: [
        {
          kind: 'bars',
          anchor: 'top',
          count: 96,
          width: 0.62,
          colours: ['#c8b06a'],
        },
        {
          kind: 'line',
          source: 'envelope',
          swing: 22,
          colour: '#e8f2ff',
          width: 1.1,
        },
        {
          kind: 'layers',
          colours: ['#e2b886', '#c98250'],
          edge: '#fff4e0',
          edgeWidth: 1.2,
        },
        {
          kind: 'ripples',
          count: 8,
          spacing: 4.5,
          colour: { dark: '#a8b8a0', light: '#5a6e52' },
          width: 1.2,
        },
      ],
    };
    const wave = readWave(art);
    expect(wave.style).toBe('beads');
    expect(wave.art?.ground).toEqual(art.ground);
    expect(wave.art?.axis).toEqual(art.axis);
    expect(wave.art?.figures.map((figure) => figure.kind)).toEqual([
      'bars',
      'line',
      'layers',
      'ripples',
    ]);
    expect(wave.art?.figures[3]).toEqual(art.figures[3]);
  });

  it('reads a band laid in the texture it brought, and lays it plain without one', () => {
    const band = {
      kind: 'band',
      up: 0.9,
      down: 0.9,
      colour: '#f6f1ea',
      texture: 'band',
      tile: 120,
      floor: 0.05,
    };
    const textured = readWave({ figures: [band] }, { band: PICTURE });
    expect(textured.art?.figures[0]).toMatchObject({
      kind: 'band',
      texture: 'band',
      tile: 120,
    });
    const plain = readWave({ figures: [band] });
    expect(plain.art?.figures[0]).not.toHaveProperty('texture');
  });

  it('keeps the figures it can draw, at most four, and draws its form when none is left', () => {
    const line = { kind: 'line', source: 'trace', colour: '#ffffff', width: 1 };
    const five = readWave({ figures: [line, line, line, line, line] });
    expect(five.art?.figures).toHaveLength(4);
    const mixed = readWave({ figures: [{ kind: 'aurora' }, line] });
    expect(mixed.art?.figures.map((figure) => figure.kind)).toEqual(['line']);
    const none = readWave({
      figures: [
        { kind: 'aurora' },
        { kind: 'bars', count: 500, colours: ['#ffffff'] },
      ],
    });
    expect(none.art).toBeUndefined();
    expect(none.style).toBe('beads');
  });

  it('leaves out a ground or an axis it cannot read and draws the figures', () => {
    const wave = readWave({
      ground: { fill: 'cornflowerblue' },
      axis: { colour: '#ffffff', at: 'sideways' },
      figures: [{ kind: 'line', source: 'trace', colour: '#ffffff', width: 1 }],
    });
    expect(wave.art).toEqual({
      figures: [expect.objectContaining({ kind: 'line' })],
    });
  });
});

describe('an art colour', () => {
  it("is one for both windows, or the dark window's and the light one's", () => {
    expect(artColourFor('#123456', false)).toBe('#123456');
    expect(artColourFor('#123456', true)).toBe('#123456');
    const pair = { dark: '#eaf6ff', light: '#2a74b0' };
    expect(artColourFor(pair, false)).toBe('#eaf6ff');
    expect(artColourFor(pair, true)).toBe('#2a74b0');
  });
});
