/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IGraphicEqPoint } from './constants';

// The terms every response in `response.ts` is summed from: one biquad's
// magnitude, and a GraphicEQ curve read between its points.

export interface ITransferFuncCoeffs {
  b0: number;
  b1: number;
  b2: number;
  a1: number;
  a2: number;
}

/**
 * The one term of a biquad's magnitude that depends on the frequency alone,
 * so a chain works it out once per frequency rather than once per filter:
 * the engine's preamp is measured over every band of every layer at a
 * thousand points on every write, and took a sine for each.
 */
export const phiAt = (f: number, sampleFrequency: number) =>
  Math.sin((2 * Math.PI * f) / (2 * sampleFrequency)) ** 2;

export const gainAtPhi = (phi: number, c: ITransferFuncCoeffs): number => {
  const { b0, b1, b2, a1, a2 } = c;
  const numerator =
    (b0 + b1 + b2) ** 2 -
    4 * (b0 * b1 + 4 * b0 * b2 + b1 * b2) * phi +
    16 * b0 * b2 * phi * phi;
  const denominator =
    (1 + a1 + a2) ** 2 -
    4 * (a1 + 4 * a2 + a1 * a2) * phi +
    16 * a2 * phi * phi;

  return 10 * Math.log10(numerator / denominator);
};

export const sortedGraphicEqPoints = (points: IGraphicEqPoint[] | undefined) =>
  (points ?? [])
    .filter(
      (point) =>
        Number.isFinite(point.frequency) &&
        point.frequency > 0 &&
        Number.isFinite(point.gain),
    )
    .slice()
    .sort((left, right) => left.frequency - right.frequency);

/** Linear interpolation in log frequency, matching Equalizer APO GraphicEQ. */
export const gainAtSortedGraphicEqFrequency = (
  sorted: IGraphicEqPoint[],
  frequency: number,
): number => {
  if (sorted.length === 0) {
    return 0;
  }
  if (frequency <= sorted[0].frequency) {
    return sorted[0].gain;
  }
  const last = sorted[sorted.length - 1];
  if (frequency >= last.frequency) {
    return last.gain;
  }
  let low = 0;
  let high = sorted.length - 1;
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if (sorted[middle].frequency <= frequency) {
      low = middle;
    } else {
      high = middle;
    }
  }
  const before = sorted[low];
  const after = sorted[high];
  const span = Math.log(after.frequency) - Math.log(before.frequency);
  const progress =
    span === 0 ? 0 : (Math.log(frequency) - Math.log(before.frequency)) / span;
  return before.gain + (after.gain - before.gain) * progress;
};
