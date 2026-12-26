/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A FIGURE THAT FOLLOWS THE MUSIC, READABLE (Ivan, 2026-12-23: "all db meters
 * and indicators that change with music need to change smooth and steady, in
 * all filters"). A reading rewritten with every frame is a blur of digits:
 * nobody reads a number sixty times a second. A steady reading says one
 * figure for a quarter of a second, and that figure is the whole quarter's:
 * its highest value for a peak, its mean for a level, and for a swing that
 * goes either way the one that went farthest from nothing.
 *
 * Driven by the frames of the loop that draws beside it, never by a clock of
 * its own.
 */

/** How long a figure stands: four readable figures a second. */
export const READING_MS = 250;

export interface ISteadyReading {
  /**
   * This frame's value. The figure to show now, when its quarter is over (and
   * at the first frame, which has nothing to wait for); undefined in between.
   * A value that is not a number is left out of the quarter.
   */
  sample: (now: number, value: number | undefined) => number | undefined;
  reset: () => void;
}

export const createSteadyReading = (
  kind: 'peak' | 'mean' | 'farthest',
): ISteadyReading => {
  let since: number | undefined;
  let sum = 0;
  let count = 0;
  let highest = Number.NEGATIVE_INFINITY;
  let farthest = 0;
  const clear = () => {
    sum = 0;
    count = 0;
    highest = Number.NEGATIVE_INFINITY;
    farthest = 0;
  };
  return {
    sample(now, value) {
      if (value !== undefined && Number.isFinite(value)) {
        sum += value;
        count += 1;
        highest = Math.max(highest, value);
        if (Math.abs(value) > Math.abs(farthest)) {
          farthest = value;
        }
      }
      if (since !== undefined && now - since < READING_MS) {
        return undefined;
      }
      since = now;
      if (count === 0) {
        return undefined;
      }
      const figure = {
        peak: highest,
        mean: sum / count,
        farthest,
      }[kind];
      clear();
      return figure;
    },
    reset() {
      since = undefined;
      clear();
    },
  };
};

/**
 * A level meter's bar: up at once with the sound and down at a steady fall,
 * as a peak meter's needle. A bar that followed every block both ways shook.
 */
export const createMeterFall = (dbPerSecond: number) => {
  let shownDb = Number.NEGATIVE_INFINITY;
  let at: number | undefined;
  return {
    /** Where the bar stands at this frame, in dB, for this frame's level. */
    step(now: number, levelDb: number): number {
      // A window that was away is not a fall of all the time it missed.
      const elapsed = at === undefined ? 0 : Math.min(100, now - at);
      at = now;
      shownDb = Math.max(levelDb, shownDb - (dbPerSecond * elapsed) / 1000);
      return shownDb;
    },
    reset() {
      shownDb = Number.NEGATIVE_INFINITY;
      at = undefined;
    },
  };
};
