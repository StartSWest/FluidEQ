/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  SCENE_FINISH_SHARE,
  SCENE_OVER_SHARE,
  SCENE_RENDER_SCALES,
  SCENE_STEP_DOWN_FRAMES,
  type ISceneCostReading,
} from './sceneHealth';

/**
 * The parts of the size ladder (`sceneLadder.ts`) that hold no state of the
 * ladder's own: its rungs, the frame counts its waits are spelled in, and
 * the two readings it judges frames by outside Auto.
 */

/** A wait in milliseconds as frames at the interval frames arrive at. */
export const framesOf = (ms: number, intervalMs: number) =>
  Math.max(1, Math.ceil(ms / Math.max(1, intervalMs)));

/**
 * The rungs a ladder climbs: the largest size — the panel's, or the
 * supersampled size above it — and the scales below it down to the smallest
 * the quality allows. A floor at or above the largest size is a ladder of
 * one rung, which is how Full holds its picture: only the rate can give.
 */
export const ladderScales = (
  top: number,
  floor: number = SCENE_RENDER_SCALES[SCENE_RENDER_SCALES.length - 1],
): readonly number[] => {
  if (floor >= top - 1e-6) {
    return [top];
  }
  const allowed = SCENE_RENDER_SCALES.filter((scale) => scale >= floor - 1e-6);
  const scales = allowed.length > 0 ? allowed : [SCENE_RENDER_SCALES[0]];
  return top > 1 ? [top, ...scales] : scales;
};

/** The rung that draws the panel's own size: under any supersampled one. */
export const panelRung = (scales: readonly number[]): number => {
  const at = scales.findIndex((scale) => scale <= 1 + 1e-6);
  return at >= 0 ? at : scales.length - 1;
};

/**
 * Counts the frames whose finishing was too dear and says when it has been
 * so for a run of them: a decision for the session.
 */
export const createFinishWatch = () => {
  let streak = 0;
  let cheap = false;
  return {
    frame: ({ postMs }: ISceneCostReading, intervalMs: number) => {
      if (cheap || postMs === undefined) {
        return;
      }
      streak = postMs > intervalMs * SCENE_FINISH_SHARE ? streak + 1 : 0;
      if (streak >= SCENE_STEP_DOWN_FRAMES) {
        cheap = true;
      }
    },
    cheap: () => cheap,
    reset: () => {
      streak = 0;
      cheap = false;
    },
  };
};

/**
 * Whether a reading is over budget, on an exact clock or on the pipeline:
 * Balanced and Full, judged against every frame the display asks for.
 */
export const isOver = (
  { costMs, behind }: ISceneCostReading,
  intervalMs: number,
): boolean => {
  if (costMs !== undefined) {
    // On the clock alone. Frames still in hand say nothing here: traced in
    // the running window at a hundred frames a second, a scene costing
    // 0.14 ms a frame had one frame in hand on three polls of four and two
    // on one in ten, because a fence is seen signalled a frame or two after
    // the GPU is through with it. Counted as late, that held a member's
    // scene at an eighth of the size for good and reset the clean run every
    // climb waits for.
    return costMs > intervalMs * SCENE_OVER_SHARE;
  }
  return behind >= 1;
};
