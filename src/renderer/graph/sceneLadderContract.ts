/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IAutoShown } from './sceneAutoRule';
import type { ISceneCostReading } from './sceneHealth';

/**
 * What the size ladder (`sceneLadder.ts`) promises its callers, and the
 * numbers that bound a scene nobody here has watched.
 *
 * A scene nobody here has watched — a member's, the listener's own — runs
 * on the same rules from the other end (`createWarmupLadder`): its cost is
 * unknown and one heavy enough can hold the GPU until Windows resets the
 * display driver for every program, so it starts at the smallest picture
 * and climbs, each climb at most four times the pixels it has just drawn.
 * Under Auto that stays: a member's shader drawn whole on its first frame
 * is the one frame that can reset the driver, so it reaches the panel's
 * size in a few dozen frames instead, judged by Auto's 24. Two ladders used
 * to do this with two sets of rules; the members' one only stepped down at
 * three times the interval, so a member's scene running at half the
 * display's rate stayed there, and never climbed back to a size it had once
 * stepped down from.
 */

/**
 * Where a frame was drawn from the ladder's point of view.
 *
 * - `shown`: on screen at the rate the listener chose; judged.
 * - `hidden`: the window is occluded and `backgroundThrottling` drops it to
 *   about a frame a second. Counting those would ratchet the picture down
 *   every minute the window sat minimised.
 * - `resting`: nothing has played for a while and every scene eases to
 *   thirty frames a second (`sceneRest.ts`). Judged at that rate, so a
 *   desktop background that rests for good still finds its best size; and
 *   when the music comes back, the picture goes back to the size it held
 *   before the rest, which is the one its frames were judged at the full
 *   rate for — a climb made at thirty would stutter for a dozen frames at
 *   the first beat before stepping down again.
 */
export type TLadderFrame = 'shown' | 'hidden' | 'resting';

export interface ICostLadder {
  scale(): number;
  /**
   * The size a scene is told it is drawn at (`sceneSizeAhead`): the largest
   * one, or the size its frames were judged to stay at the last time it ran
   * here. Chosen before its first frame and kept while it is on screen,
   * whatever size the ladder goes on to find, the climb of a scene nobody
   * has watched included: a scene works out how many things to draw from it,
   * and they changed under the eye when it moved. Under the panel's own size
   * once its frames were too slow for that, the size it has: a coarser scene
   * is what a slow GPU is given to draw, and lines meant for a larger one
   * would be thinner than a pixel for good.
   */
  settles(): number;
  /**
   * The size its frames have been judged to stay at: the next one up is too
   * much for this computer. `undefined` while that is not known. What the
   * next ladder made for the same program is told (`resume`).
   */
  judged(): number | undefined;
  /**
   * On the rung below the smallest picture: the caller holds frames to
   * `SCENE_SLOW_PACE_MS`, whatever rate the listener chose.
   */
  slowed(): boolean;
  /**
   * Report one frame's reading against the interval frames arrive at.
   * Returns `degraded` only where a scene nobody here has watched holds the
   * GPU so long, at its smallest size, that it would freeze the window and
   * risk a display-driver reset: then the caller stops it. Being slow is
   * never a reason - a slow scene rests on its smallest size at the slow
   * rate and stays on screen.
   *
   * `shown` is the worker's count of frames it has drawn and when it drew
   * the last (`ISceneShownFrames`), which is what Auto judges by. Absent,
   * every call is one drawn frame `intervalMs` after the last.
   */
  frame(
    reading: ISceneCostReading,
    intervalMs: number,
    seen: TLadderFrame,
    shown?: IAutoShown,
  ): 'ok' | 'degraded';
  /** The finishing passes have proved too dear here: use the plain scaler. */
  cheapFinish(): boolean;
  /**
   * The quality now allows a different smallest size, or keeps up with a
   * different rate. The picture stays where it is and only the rungs move:
   * a ladder made anew started a member's scene from the bottom again for a
   * change it had not hit. Into Auto, a scene FluidEQ made goes to the
   * panel's whole size, where Auto starts every scene.
   */
  refloor(floor: number, keepsUp?: TKeepsUp): void;
  /**
   * Start from a size this program has already proved it draws in this
   * session, rather than from the ladder's own start: a scene built again —
   * for full screen and back, for a look put away and taken out — began its
   * climb from the bottom every time, a second of blur for a scene that had
   * just run whole. `judged`: the size it was judged to stay at then.
   */
  resume(scale: number, judged?: number): void;
  reset(): void;
}

/**
 * Smooth frames a scene nobody has watched needs before each climb while it
 * is still finding its size — under a quarter of a second at sixty. After
 * its first step down it waits `SCENE_CLIMB_MS` like any scene.
 */
export const WARMUP_GOOD_FRAMES_TO_CLIMB = 12;

/**
 * How far one climb of an unwatched scene may go: twice the size each way,
 * four times the pixels. The heaviest frame it can ever submit is then
 * bounded by one it has already drawn, whatever its cost does with size.
 */
export const WARMUP_CLIMB_RATIO = 2;

/**
 * A frame this many intervals long is not a slow scene but a stalled GPU,
 * and three in a row is proof enough: waiting for the usual count would
 * mean seconds of a frozen window. Above its smallest size the picture steps
 * down at once; at it the scene is drawn again at `WARMUP_STALL_SCALE` and
 * the slow rate; a third time there is the one thing that stops a scene,
 * because one nobody here has watched can hold the GPU until Windows resets
 * the display driver for every program on the machine.
 */
export const WARMUP_HOPELESS_FACTOR = 10;
export const WARMUP_HOPELESS_FRAMES = 3;

/** An eighth of the panel each way: where a stalled scene is drawn again. */
export const WARMUP_STALL_SCALE = 0.125;

/**
 * What the size is given away for (`ISceneQualityPlan.keepsUp`): every frame
 * the display asks for, or a floor in frames a second — Auto's 24.
 */
export type TKeepsUp = 'display' | number;
