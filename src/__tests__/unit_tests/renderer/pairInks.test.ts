/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { pairInks } from '../../../renderer/utils/pairInks';
import { labOf } from '../../../renderer/utils/windowFill';

const lightnessOf = (hex: string | undefined) =>
  (hex === undefined ? undefined : labOf(hex))?.l ?? Number.NaN;

describe('the inks of a pair’s other side', () => {
  it('are the first colour where it already reads on the glass', () => {
    expect(pairInks('#ff5aa8', '#2ed3ff', false)['--dsp-counter']).toBe(
      '#ff5aa8',
    );
  });

  it('are lifted off a dark glass of their own colour, and held down on a light one', () => {
    const teal = '#006a80';
    expect(lightnessOf(teal)).toBeLessThan(0.55);
    const onDark = pairInks(teal, '#d08a2c', false);
    expect(lightnessOf(onDark['--dsp-counter'])).toBeGreaterThan(0.68);
    expect(lightnessOf(onDark['--dsp-aside'])).toBeGreaterThan(
      lightnessOf(onDark['--dsp-counter']),
    );
    const onLight = pairInks('#ff9cc4', '#2ed3ff', true);
    expect(lightnessOf(onLight['--dsp-counter'])).toBeLessThan(0.57);
    expect(lightnessOf(onLight['--dsp-aside'])).toBeLessThan(
      lightnessOf(onLight['--dsp-counter']),
    );
  });

  it('are none where the two colours are one', () => {
    expect(pairInks('#ff5aa8', '#ff5aa8', false)).toEqual({});
    expect(pairInks('#ff5aa8', undefined, false)).toEqual({});
  });
});
