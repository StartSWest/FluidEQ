/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { readWaveRecipe } from 'common/instrumentPack';
import { readWaveFigure, WAVE_FIGURES } from 'common/waveFigure';

const inks = {
  stops: [
    { colour: '#112233', at: 0 },
    { colour: '#445566', at: 1 },
  ],
  light: '#ffffff',
  unlit: '#222222',
  body: 0.3,
};
const colours = (count: number) =>
  Array.from({ length: count }, (_, at) => `#0000${10 + at}`);
const COUNTS = {
  ridge: 4,
  scope: 4,
  lamps: 4,
  deck: 4,
  threads: 5,
  pills: 5,
  points: 4,
  heat: 6,
  capsules: 3,
  curve: 3,
};
const figureOf = (figure: keyof typeof COUNTS, more: object = {}) => ({
  figure,
  dark: colours(COUNTS[figure]),
  light: colours(COUNTS[figure]),
  ...more,
});

describe("a theme's top wave as an instrument of audio", () => {
  it.each(WAVE_FIGURES)('reads %s with its own number of colours', (figure) => {
    expect(readWaveFigure(figureOf(figure))).toEqual(figureOf(figure));
    expect(
      readWaveFigure(figureOf(figure, { dark: colours(COUNTS[figure] + 1) })),
    ).toBeUndefined();
  });

  it('refuses a figure it does not know and colours that are not colours', () => {
    expect(readWaveFigure(undefined)).toBeUndefined();
    expect(readWaveFigure({ ...figureOf('curve'), figure: 'dragon' })).toBe(
      undefined,
    );
    expect(
      readWaveFigure(
        figureOf('curve', { light: ['#000000', 'red', '#000000'] }),
      ),
    ).toBeUndefined();
  });

  it('keeps a touch of its own figure and drops any other', () => {
    expect(
      readWaveFigure(figureOf('scope', { touch: 'stitched' }))?.touch,
    ).toBe('stitched');
    ['rail', 'later-than-this-app', 7].forEach((touch) =>
      expect(readWaveFigure(figureOf('scope', { touch }))).toEqual(
        figureOf('scope'),
      ),
    );
  });

  it('comes with the recipe, which is still read without it', () => {
    const recipe = { schema: 1, style: 'bars', dark: inks, light: inks };
    const good = readWaveRecipe({ ...recipe, figure: figureOf('heat') });
    const bad = readWaveRecipe({ ...recipe, figure: { figure: 'dragon' } });
    expect(good).toMatchObject({
      ok: true,
      recipe: { figure: figureOf('heat') },
    });
    expect(bad).toMatchObject({ ok: true, recipe: { style: 'bars' } });
    expect(bad.ok && bad.recipe.figure).toBeUndefined();
  });
});
