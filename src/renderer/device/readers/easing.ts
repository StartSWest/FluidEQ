/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createSteadyReading } from '../../dsp/steadyReading';

/**
 * What a device's reader follows the sound with, so that nothing it draws is
 * the engine's own block as it came (Ivan, 2026-12-23: "glichy updating, all
 * needs to be smooth"): a level that eases, a past that rolls by, a figure
 * that stands for a quarter of a second.
 */

/** A page that was out of sight comes back to a reading let go, not frozen. */
const LONGEST_FRAME_S = 0.5;

/** The seconds since the frame before, none at the first. */
export const createElapsed = () => {
  let before = 0;
  return (now: number): number => {
    const seconds =
      before > 0 ? Math.min(LONGEST_FRAME_S, (now - before) / 1000) : 0;
    before = now;
    return seconds;
  };
};

/** A reading eased twice over, so that it has no corner where it turns. */
export const createEase = (seconds: number) => {
  let first = NaN;
  let second = NaN;
  return {
    step: (target: number, elapsed: number): number => {
      const share = 1 - Math.exp((-2 * elapsed) / seconds);
      // The first reading has nothing to come from, and none is no level.
      first = Number.isFinite(first)
        ? first + (target - first) * share
        : target;
      second = Number.isFinite(second)
        ? second + (first - second) * share
        : first;
      return second;
    },
    reset: () => {
      first = NaN;
      second = NaN;
    },
  };
};

/** Columns that move along with the time, oldest first, each `rows` long. */
export const createRoll = (
  columns: number,
  columnMs: number,
  rows: number,
  rest: number,
) => {
  const kept = new Float32Array(columns * rows).fill(rest);
  let began: number | undefined;
  return {
    kept,
    /** Where the newest column begins. */
    newest: (columns - 1) * rows,
    /** Closes every column that is over: whether it did, and how far on the new one is. */
    advance: (now: number): { isNew: boolean; step: number } => {
      const isFirst = began === undefined;
      began ??= now;
      const passed = Math.floor((now - began) / columnMs);
      if (passed > 0) {
        const steps = Math.min(passed, columns);
        kept.copyWithin(0, steps * rows);
        // A gap (the page out of sight) is silence and not the last reading.
        kept.fill(rest, (columns - steps) * rows);
        began += passed * columnMs;
      }
      return {
        isNew: isFirst || passed > 0,
        step: (now - began) / columnMs,
      };
    },
    clear: () => {
      kept.fill(rest);
      began = undefined;
    },
  };
};

/** A figure that keeps what it said until its next quarter is over. */
export const createFigure = (
  kind: Parameters<typeof createSteadyReading>[0],
) => {
  const reading = createSteadyReading(kind);
  let said = NaN;
  return {
    say: (now: number, value: number): number => {
      said = Number.isFinite(value)
        ? (reading.sample(now, value) ?? said)
        : NaN;
      return said;
    },
    reset: () => {
      reading.reset();
      said = NaN;
    },
  };
};
