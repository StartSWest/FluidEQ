/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A wave pack's strip (`waveStrip.ts`): read beside today's form and colours,
 * at the same schema, so a FluidEQ that does not know it draws what it always
 * drew; and nothing a pack brings is guessed at.
 */

import { readWaveRecipe } from 'common/instrumentPack';
import type { IWaveStrip } from 'common/waveStrip';
import readWaveStrip from 'common/waveStripReader';

const pictures = {
  ice: 'data:image/webp;base64,AA',
  day: 'data:image/webp;base64,BB',
};
const inks = {
  stops: [
    { colour: '#5ab0e8', at: 0 },
    { colour: '#e8f8ff', at: 1 },
  ],
  light: '#ffffff',
  unlit: '#102030',
  body: 0.3,
};
const bars = { kind: 'bars', picture: 'ice', pitch: 7.6, width: 5.6 };
const line = {
  kind: 'line',
  colour: '#ffffff',
  on: { form: 'crest', y: 14, reach: 12 },
};

const read = (strip: unknown): IWaveStrip => {
  const made = readWaveStrip(strip, pictures);
  if (!made) {
    throw new Error('the strip was not read');
  }
  return made;
};

describe('a wave pack’s strip', () => {
  it('stands beside the form and its colours, which stay as they were', () => {
    const today = {
      schema: 1,
      style: 'spikes',
      dark: inks,
      light: inks,
      glow: 4,
    };
    const before = readWaveRecipe(today, pictures);
    const after = readWaveRecipe(
      { ...today, strip: { layers: [bars] } },
      pictures,
    );
    if (!before.ok || !after.ok) {
      throw new Error('a recipe was refused');
    }
    const { strip, ...rest } = after.recipe;
    expect(rest).toEqual(before.recipe);
    expect(strip?.layers).toHaveLength(1);
  });

  it('leaves the form to draw when it holds nothing this app can draw', () => {
    const today = {
      schema: 1,
      style: 'spikes',
      dark: inks,
      light: inks,
      glow: 0,
    };
    const recipe = readWaveRecipe(
      { ...today, strip: { layers: [{ kind: 'hologram' }] } },
      pictures,
    );
    expect(recipe.ok && recipe.recipe.strip).toBeUndefined();
    expect(recipe.ok && recipe.recipe.style).toBe('spikes');
  });

  it('keeps the layers it can draw, in their order, and drops the rest', () => {
    const { layers } = read({
      layers: [
        bars,
        { kind: 'hologram' },
        line,
        { ...bars, picture: 'missing' },
      ],
    });
    expect(layers.map(({ kind }) => kind)).toEqual(['bars', 'line']);
  });

  it('refuses a layer with a number out of its bounds rather than guess it', () => {
    expect(
      readWaveStrip({ layers: [{ ...bars, pitch: 0 }] }, pictures),
    ).toBeUndefined();
    expect(
      readWaveStrip({ layers: [{ ...bars, frames: 1.5 }] }, pictures),
    ).toBeUndefined();
    expect(
      readWaveStrip({ layers: [{ ...line, dash: [3, 0] }] }, pictures),
    ).toBeUndefined();
    expect(
      readWaveStrip(
        {
          layers: [
            { kind: 'plate', picture: 'ice', width: 10, left: 5, right: 5 },
          ],
        },
        pictures,
      ),
    ).toBeUndefined();
  });

  it('takes a picture for each side of the Brightness, and both or none', () => {
    const both = { dark: 'ice', light: 'day' };
    expect(
      read({ layers: [{ ...bars, picture: both }] }).layers[0],
    ).toMatchObject({
      picture: both,
    });
    expect(
      readWaveStrip(
        { layers: [{ ...bars, picture: { dark: 'ice' } }] },
        pictures,
      ),
    ).toBeUndefined();
  });

  it('gives a pack no way to bend what the music reads', () => {
    const { reading } = read({
      reading: { from: 'song', gain: 4, tilt: 2, spread: 'ends' },
      layers: [bars],
    });
    expect(reading.from).toBe('song');
    expect(Object.keys(reading).sort()).toEqual([
      'detail',
      'fall',
      'from',
      'inset',
      'rise',
      'seconds',
      'taper',
    ]);
  });

  it('shows the level now unless a layer asks for the peak held', () => {
    const { layers } = read({ layers: [bars, { ...line, reads: 'peak' }] });
    expect(layers.map(({ reads }) => reads)).toEqual(['now', 'peak']);
  });
});
