/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ISceneCostReading } from './sceneHealth';

/**
 * Auto's rule for a scene's size, on every surface — the graph, the amp, the
 * Studio's stage, the desktop — and in FluidWallpapers, which draws with this
 * engine (Ivan, 2026-11-28: "always start at full res then it lowers only if
 * really less than 24 fps to try achieve a constant 24 as minimum because it
 * tends to lower res easy I dont want that").
 *
 * Why it lowered so easily: Auto judged every frame's GPU cost against the
 * display's own interval — past 0.9 of 16.7 ms at sixty, of 6.9 ms at 144 —
 * and six such frames in a row (a tenth of a second) shrank the picture, so a
 * scene running at 40 or 100 frames a second was made smaller for missing the
 * monitor's rate, and a climb back waited for the next size to fit 0.63 of
 * that interval, which on a fast panel it rarely did.
 *
 * The rule now:
 *
 * - Every scene starts at the panel's whole size (`createLadder`).
 * - A frame is slow only where it cannot be drawn 24 times a second: its GPU
 *   cost past 1000/24 ms, or, on a driver with no GPU clock, its frames
 *   still on the GPU AND the gap between drawn frames past it. A capped rate
 *   under 24 (FluidWallpapers' fifteen) is judged against its cap. A frame
 *   the GPU drew quickly is never slow, however late it reached the screen:
 *   a window being dragged, a page stall or another program's CPU load make
 *   gaps that a smaller picture would not close.
 * - The size gives only when MOST of the last second's frames are slow
 *   (`createAutoWindow`), and the first few drawn frames after a start or a
 *   change of size are not judged at all: one heavy frame, a compile, a
 *   scene warming up or a window being resized cannot do it. The window is the frames the scene
 *   actually drew — the worker's own count and timestamps — never the page's
 *   frames, which repeat one reading while the GPU is busy and would count a
 *   half-second compile as thirty slow frames.
 * - It steps down to the largest size the window's median cost says draws in
 *   0.9 of the 24 budget, 26.7 a second: no further than that.
 * - It climbs back only where the size above is predicted to draw at 40 a
 *   second or faster (0.6 of the budget), with no slow frame in the window.
 *   Between 26.7 and 40 it holds still, and the ladder's bounce ceiling bars
 *   a size that had to be left soon after a climb, so it never flaps.
 *
 * No timer anywhere: a second is the drawn frames' own gaps added up.
 */

/** How long a window of drawn frames covers before it is judged. */
export const AUTO_WINDOW_MS = 1000;

/**
 * The fewest drawn frames a window is judged on, whatever time they cover: a
 * scene drawn at 7 a second fills a second with seven, and half of them
 * is not "most".
 */
export const AUTO_MIN_FRAMES = 8;

/**
 * The most frames a window holds: a second at 120 a second. A display faster
 * than that judges on fewer milliseconds, and frames that fast are not slow.
 */
export const AUTO_MAX_FRAMES = 120;

/**
 * Drawn frames not judged after a start or a change of size: a program's
 * first draw carries the driver's compile, a new size its new targets, and
 * the GPU's readings arrive a frame or two late, so the first of them are
 * still the old size's. Four, which no slow scene waits long for.
 */
export const AUTO_SETTLE_FRAMES = 4;

/** Where a step down aims: 0.9 of the 24 budget, 26.7 frames a second. */
export const AUTO_HOLD_SHARE = 0.9;

/** Where a climb may land: 0.6 of the budget, 40 frames a second. */
export const AUTO_CLIMB_SHARE = 0.6;

/**
 * The interval a frame must be drawn within for the size to stay: 24 a
 * second, or the cap where the listener's rate is slower than that.
 */
export const autoBudgetMs = (intervalMs: number, minimumFps: number): number =>
  Math.max(intervalMs, 1000 / minimumFps);

/** Whether one drawn frame could not have been drawn within the budget. */
export const isAutoSlow = (
  { costMs, behind }: ISceneCostReading,
  gapMs: number,
  budgetMs: number,
): boolean =>
  costMs !== undefined ? costMs > budgetMs : behind >= 1 && gapMs > budgetMs;

interface IAutoEntry {
  gapMs: number;
  slow: boolean;
  costMs?: number;
}

export interface IAutoWindow {
  /** One frame the scene drew, the gap since the one before it. */
  note(reading: ISceneCostReading, gapMs: number, budgetMs: number): void;
  clear(): void;
  count(): number;
  /** A second of drawn frames, or as many as the window holds. */
  ready(): boolean;
  /** Most of the window's frames could not be drawn within the budget. */
  slow(): boolean;
  /** None of them was slow: the condition every climb waits for. */
  clean(): boolean;
  /** The median GPU cost of the window's frames, where the driver times them. */
  medianCostMs(): number | undefined;
}

export const createAutoWindow = (): IAutoWindow => {
  const entries: IAutoEntry[] = [];
  let spanMs = 0;
  let slowCount = 0;
  let settleLeft = AUTO_SETTLE_FRAMES;

  const dropOldest = () => {
    const oldest = entries.shift();
    if (oldest) {
      spanMs -= oldest.gapMs;
      slowCount -= oldest.slow ? 1 : 0;
    }
  };

  return {
    note: (reading, gapMs, budgetMs) => {
      if (settleLeft > 0) {
        settleLeft -= 1;
        return;
      }
      const slow = isAutoSlow(reading, gapMs, budgetMs);
      entries.push({
        gapMs,
        slow,
        ...(reading.costMs === undefined ? {} : { costMs: reading.costMs }),
      });
      spanMs += gapMs;
      slowCount += slow ? 1 : 0;
      // Keep a second's worth: the oldest goes once the rest still cover it.
      while (
        entries.length > AUTO_MAX_FRAMES ||
        (entries.length > AUTO_MIN_FRAMES &&
          spanMs - entries[0].gapMs >= AUTO_WINDOW_MS)
      ) {
        dropOldest();
      }
    },
    clear: () => {
      entries.length = 0;
      spanMs = 0;
      slowCount = 0;
      settleLeft = AUTO_SETTLE_FRAMES;
    },
    count: () => entries.length,
    ready: () =>
      entries.length >= AUTO_MIN_FRAMES &&
      (spanMs >= AUTO_WINDOW_MS || entries.length >= AUTO_MAX_FRAMES),
    slow: () => slowCount * 2 > entries.length,
    clean: () => slowCount === 0,
    medianCostMs: () => {
      const costs = entries
        .flatMap((entry) => (entry.costMs === undefined ? [] : [entry.costMs]))
        .sort((a, b) => a - b);
      if (costs.length === 0) {
        return undefined;
      }
      const middle = Math.floor(costs.length / 2);
      return costs.length % 2 === 1
        ? costs[middle]
        : (costs[middle - 1] + costs[middle]) / 2;
    },
  };
};

/** What the worker says it has drawn: how many frames, and when the last. */
export interface IAutoShown {
  frames: number;
  atMs: number;
}

/**
 * Turns the page's frames into the scene's drawn frames. The page asks for a
 * frame at the display's beat and is answered with the worker's newest
 * reading, so while the GPU is busy several page frames carry one drawn
 * frame; only a frame the worker counted as new is one. Answers how many
 * frames were drawn since the last call and the gap of each, or nothing for
 * a page frame that carried none.
 */
export const createShownFrames = () => {
  let last: IAutoShown | undefined;
  return {
    /**
     * `shown` absent — a caller that does not count drawn frames — makes
     * every call one frame, `fallbackMs` after the last.
     */
    next: (
      shown: IAutoShown | undefined,
      fallbackMs: number,
    ): { frames: number; gapMs: number } | undefined => {
      if (shown === undefined) {
        return { frames: 1, gapMs: fallbackMs };
      }
      const before = last;
      last = { frames: shown.frames, atMs: shown.atMs };
      // The first frame seen, or a worker started again from zero: a
      // baseline, not a gap.
      if (before === undefined || shown.frames < before.frames) {
        return undefined;
      }
      const frames = shown.frames - before.frames;
      if (frames <= 0) {
        return undefined;
      }
      return { frames, gapMs: Math.max(0, shown.atMs - before.atMs) / frames };
    },
    /** Out of sight: the gap across it is no frame's. */
    forget: () => {
      last = undefined;
    },
  };
};

/** Where the picture is, as Auto's two moves read it. */
export interface IAutoPlace {
  scales: readonly number[];
  rung: number;
  /** The window's median GPU cost at this rung; absent without a clock. */
  medianCostMs: number | undefined;
  budgetMs: number;
}

const predictedAt = (
  { scales, rung, medianCostMs }: IAutoPlace,
  at: number,
): number | undefined =>
  medianCostMs === undefined
    ? undefined
    : medianCostMs * (scales[at] / scales[rung]) ** 2;

/**
 * Auto's step down: the largest size the median says draws in 0.9 of the
 * budget — a shader's cost follows its pixels — and never past the floor.
 * Never onto the ladder's slow rate either, which holds frames to thirty and
 * cannot help a picture judged at 24. Without a clock, one rung, by trying.
 */
export const autoStepDownRung = (place: IAutoPlace): number => {
  const bottom = place.scales.length - 1;
  let next = place.rung + 1;
  while (next < bottom) {
    const cost = predictedAt(place, next);
    if (cost === undefined || cost <= AUTO_HOLD_SHARE * place.budgetMs) {
      break;
    }
    next += 1;
  }
  return Math.min(next, bottom);
};

/**
 * Auto's climb: the largest size above the picture the median says draws in
 * `share` of the budget, at `highest` at most (a rung barred after a
 * bounce) and only as far as `reaches` allows (one climb of a scene nobody
 * has watched). Without a clock, one rung, by trying. Nothing where even the
 * next size up would not have that room.
 *
 * The share is `AUTO_CLIMB_SHARE`, 40 a second, for a climb back: the gap
 * between that and the step down's 26.7 is the hysteresis. A scene nobody
 * has watched, still finding its size from the bottom, has not been slow
 * anywhere yet, and climbs to whatever holds 24 (`AUTO_HOLD_SHARE`), or a
 * scene that draws at 30 whole would stop short of it for good.
 */
export const autoClimbRung = (
  place: IAutoPlace,
  highest: number,
  reaches: (at: number) => boolean,
  share: number = AUTO_CLIMB_SHARE,
): number | undefined => {
  let next: number | undefined;
  for (let at = place.rung - 1; at >= highest && reaches(at); at -= 1) {
    const cost = predictedAt(place, at);
    if (cost !== undefined && cost > share * place.budgetMs) {
      break;
    }
    next = at;
    if (cost === undefined) {
      break;
    }
  }
  return next;
};
