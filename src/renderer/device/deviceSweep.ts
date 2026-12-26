/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IDialSweep } from '../widgets/dialSweep';

/**
 * How a dial's range lies along what a theme's device drew for it: a slot's
 * own scale, or an even one where the app's dial would turn by proportion.
 * The grip has to stand on the figure it is set to, whoever drew the figures.
 */

export const evenSweep = (min: number, max: number): IDialSweep => ({
  toPosition: (value) => (max > min ? (value - min) / (max - min) : 0),
  toValue: (position) => min + position * (max - min),
});

/** Over the values a scale has at even steps, a straight line between two. */
export const sweepOver = (scale: readonly number[]): IDialSweep => {
  const last = scale.length - 1;
  const rises = scale[last] >= scale[0];
  return {
    toPosition: (value) => {
      const passed = (at: number) =>
        rises ? scale[at] <= value : scale[at] >= value;
      let step = 0;
      while (step < last - 1 && passed(step + 1)) {
        step += 1;
      }
      const wide = scale[step + 1] - scale[step];
      const share = wide === 0 ? 0 : (value - scale[step]) / wide;
      return (step + Math.min(1, Math.max(0, share))) / last;
    },
    toValue: (position) => {
      const at = Math.min(1, Math.max(0, position)) * last;
      const step = Math.min(last - 1, Math.floor(at));
      return scale[step] + (scale[step + 1] - scale[step]) * (at - step);
    },
  };
};
