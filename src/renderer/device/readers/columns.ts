/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A history in columns of an even length, oldest first, for a device that
 * draws the last few seconds. Between two columns the largest is kept: a
 * peak is what most of these pictures exist to show.
 */
export interface IColumns {
  /** The reading of this moment; every column that passed is closed. */
  add: (now: number, value: number) => void;
  read: () => Float32Array;
  clear: () => void;
}

export const createColumns = (
  count: number,
  columnMs: number,
  rest: number,
): IColumns => {
  const kept = new Float32Array(count).fill(rest);
  let began: number | undefined;
  return {
    add: (now, value) => {
      began ??= now;
      const passed = Math.floor((now - began) / columnMs);
      if (passed > 0) {
        const steps = Math.min(passed, count);
        kept.copyWithin(0, steps);
        // A gap (the page out of sight) is silence and not the last reading.
        kept.fill(rest, count - steps);
        began += passed * columnMs;
      }
      kept[count - 1] = Math.max(kept[count - 1], value);
    },
    // A copy: it crosses to a worker, which must not take the history itself.
    read: () => kept.slice(),
    clear: () => {
      kept.fill(rest);
      began = undefined;
    },
  };
};
