/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  AUTO_HOLD_SHARE,
  autoBudgetMs,
  autoClimbRung,
  autoStepDownRung,
  createAutoWindow,
  createShownFrames,
  type IAutoPlace,
  type IAutoShown,
} from './sceneAutoRule';
import {
  SCENE_BOUNCE_MS,
  SCENE_CEILING_MS,
  SCENE_CLIMB_MS,
  SCENE_HOLD_MS,
  SCENE_MAX_CEILING_DOUBLINGS,
  SCENE_RENDER_SCALES,
  SCENE_SLOW_PACE_MS,
  SCENE_STEP_DOWN_FRAMES,
  SCENE_TARGET_SHARE,
  type ISceneCostReading,
} from './sceneHealth';
import {
  createFinishWatch,
  framesOf,
  isOver,
  ladderScales,
  panelRung,
} from './sceneLadderRungs';
import {
  WARMUP_CLIMB_RATIO,
  WARMUP_GOOD_FRAMES_TO_CLIMB,
  WARMUP_HOPELESS_FACTOR,
  WARMUP_HOPELESS_FRAMES,
  WARMUP_STALL_SCALE,
  type ICostLadder,
  type TKeepsUp,
} from './sceneLadderContract';

/**
 * The one size controller behind every scene: how large it is drawn, frame
 * by frame, from what its frames cost the GPU (Ivan, 2026-11-27: "fast or
 * best automatically depending on the fps ... always trying to display its
 * best quality").
 *
 * Balanced and Full keep up with every frame the display asks for. Each
 * starts at the best picture the quality allows, steps down after a run
 * of frames the GPU could not finish inside the budget — straight to the
 * rung the measured cost predicts will fit, since a shader's cost is per
 * pixel — and climbs back the same way once frames have run clean with room
 * to spare: straight to the largest rung the same arithmetic says fits. The
 * gap between the two thresholds is the hysteresis — down past 0.9 of the
 * interval, up only where the next size is predicted under 0.63 of it — and
 * a climb that has to be undone soon after bars that rung for twenty
 * seconds, doubling each time, so a picture never pulses between two sizes
 * on the boundary. Below the smallest picture there is one rung more: the
 * same picture held to `SCENE_SLOW_PACE_MS`.
 *
 * Auto judges by its own rule (`sceneAutoRule.ts`, Ivan, 2026-11-28): the
 * panel's whole size from the first frame, smaller only where most of a
 * second of drawn frames could not be drawn 24 times a second, and larger
 * again only where the size above would draw at 40.
 *
 * A scene nobody here has watched — a member's, the listener's own — climbs
 * from the smallest picture instead (`createWarmupLadder`), under either
 * rule: see `sceneLadderContract.ts`.
 *
 * Never a lesser look for being slow (Ivan, 2026-11-08: "remove all low
 * performance laptop fallback scenes ... so only the good one display"): a
 * soft, slower picture of the scene is the scene. It stops only where it
 * cannot run at all — a context lost, a program that will not build, or an
 * unwatched scene that stalls the GPU even at an eighth of the panel.
 *
 * Nothing here has a timer: every wait is counted in frames, from the
 * interval frames are arriving at, or in the drawn frames' own gaps.
 */

export type {
  ICostLadder,
  TKeepsUp,
  TLadderFrame,
} from './sceneLadderContract';

interface ILadderShape {
  top: number;
  floor: number;
  /** A scene nobody here has measured: from the bottom, bounded, guarded. */
  unwatched: boolean;
  keepsUp: TKeepsUp;
}

const createLadder = ({
  top,
  floor,
  unwatched,
  keepsUp: firstKeepsUp,
}: ILadderShape): ICostLadder => {
  let scales = ladderScales(top, floor);
  /** The rung past the last scale: the smallest picture at the slow rate. */
  let slowRung = scales.length;
  let keepsUp = firstKeepsUp;
  /**
   * Auto starts at the panel's own size, never at the supersampled one above
   * it: four times the pixels on the first frame was a second of stutter on
   * any GPU that could not afford them, before the size came down. It climbs
   * there once the panel's size has plenty of room.
   */
  const startRung = () => {
    if (unwatched) {
      return slowRung - 1;
    }
    return keepsUp === 'display' ? 0 : panelRung(scales);
  };
  const finish = createFinishWatch();
  /** Auto's second of drawn frames, and the counter that finds them. */
  const autoWindow = createAutoWindow();
  const shownFrames = createShownFrames();
  let rung = startRung();
  /** An unwatched scene still finding its size: short waits between climbs. */
  let warming = unwatched;
  /** Drawn again at an eighth and the slow rate after a stall, for good. */
  let stalled = false;
  let degraded = false;
  let slowStreak = 0;
  let cleanStreak = 0;
  let hopelessStreak = 0;
  let holdLeft = 0;
  let sinceClimb: number | undefined;
  let ceilingRung = 0;
  let ceilingLeft = 0;
  let doublings = 0;
  let typicalCostMs: number | undefined;
  /** The interval frames arrived at before the slow rung: the way out of it. */
  let fastIntervalMs: number | undefined;
  /** The rung the picture was on when a rest in silence began. */
  let restRung: number | undefined;
  /** Its frames have said the next size up is too much for this computer. */
  let stays = false;
  /** The size told to the scene: chosen before its first frame, then kept. */
  let target = scales[0];

  const scaleAt = (at: number) => scales[Math.min(at, slowRung - 1)];

  const predicted = (fromRung: number, toRung: number) =>
    typicalCostMs === undefined
      ? undefined
      : typicalCostMs * (scaleAt(toRung) / scaleAt(fromRung)) ** 2;

  /** Whether holding frames to the slow rate would change anything here. */
  const canSlow = (intervalMs: number) => intervalMs < SCENE_SLOW_PACE_MS * 0.9;

  /** Nothing below this rung: the slow rate, or the floor where there is none. */
  const atBottom = (intervalMs: number) =>
    rung === slowRung || (rung === slowRung - 1 && !canSlow(intervalMs));

  /** Whether one climb may reach this rung from the one the picture is on. */
  const withinReach = (at: number) =>
    !unwatched || scaleAt(at) <= scaleAt(rung) * WARMUP_CLIMB_RATIO + 1e-6;

  /**
   * A step down from a bounce on the boundary bars the rung just left, for
   * twenty seconds and doubling: shared by both ways of judging.
   */
  const noteBounce = (intervalMs: number) => {
    if (
      sinceClimb !== undefined &&
      sinceClimb < framesOf(SCENE_BOUNCE_MS, intervalMs)
    ) {
      ceilingRung = Math.max(ceilingRung, rung + 1);
      ceilingLeft = framesOf(SCENE_CEILING_MS * 2 ** doublings, intervalMs);
      doublings = Math.min(SCENE_MAX_CEILING_DOUBLINGS, doublings + 1);
    }
  };

  const stepDown = (intervalMs: number) => {
    const target = SCENE_TARGET_SHARE * intervalMs;
    let next = rung + 1;
    // The first rung the measured cost says will fit, so a scene four times
    // too heavy is not walked down one rung at a time, stuttering at each.
    while (next < slowRung - 1) {
      const cost = predicted(rung, next);
      if (cost === undefined || cost <= target) {
        break;
      }
      next += 1;
    }
    // Not even the smallest picture fits: straight to the slow rate, whose
    // interval is the budget it brings, rather than a stutter at the floor
    // first. Without a clock the floor is tried first, like every rung.
    if (next === slowRung - 1 && canSlow(intervalMs)) {
      const cost = predicted(rung, next);
      if (cost !== undefined && cost > target) {
        next = slowRung;
      }
    }
    noteBounce(intervalMs);
    if (next === slowRung) {
      fastIntervalMs = intervalMs;
    }
    rung = next;
    stays = true;
    sinceClimb = undefined;
    holdLeft = framesOf(SCENE_HOLD_MS, intervalMs);
    warming = false;
    autoWindow.clear();
  };

  /** Where Auto's rules put the picture, from where it is now. */
  const autoPlace = (budgetMs: number): IAutoPlace => ({
    scales,
    rung: Math.min(rung, slowRung - 1),
    medianCostMs: autoWindow.medianCostMs(),
    budgetMs,
  });

  /** Moves the picture to a rung Auto chose, and starts a new window there. */
  const autoMove = (next: number, intervalMs: number) => {
    if (next > rung) {
      noteBounce(intervalMs);
      sinceClimb = undefined;
      warming = false;
    } else {
      sinceClimb = 0;
      // Found once it reaches the panel's size; above it, the supersampled
      // size is climbed to by the rule every scene climbs by.
      warming = warming && next > panelRung(scales);
    }
    stays = next > rung;
    rung = next;
    autoWindow.clear();
  };

  /** One page frame under Auto: judged by the frames the scene drew. */
  const autoFrame = (
    reading: ISceneCostReading,
    intervalMs: number,
    minimumFps: number,
    shown: IAutoShown | undefined,
  ) => {
    const drawn = shownFrames.next(shown, intervalMs);
    if (drawn === undefined) {
      return;
    }
    const budgetMs = autoBudgetMs(intervalMs, minimumFps);
    for (let index = 0; index < drawn.frames; index += 1) {
      autoWindow.note(reading, drawn.gapMs, budgetMs);
    }
    // A scene nobody has watched, still climbing from the bottom: a dozen
    // clean frames are enough for each climb, as before, up to the panel.
    if (
      warming &&
      rung > panelRung(scales) &&
      autoWindow.count() >= WARMUP_GOOD_FRAMES_TO_CLIMB &&
      autoWindow.clean()
    ) {
      const up = autoClimbRung(
        autoPlace(budgetMs),
        Math.max(ceilingRung, panelRung(scales)),
        withinReach,
        AUTO_HOLD_SHARE,
      );
      if (up !== undefined) {
        autoMove(up, intervalMs);
      }
      return;
    }
    if (!autoWindow.ready()) {
      return;
    }
    if (autoWindow.slow()) {
      if (rung < slowRung - 1) {
        autoMove(autoStepDownRung(autoPlace(budgetMs)), intervalMs);
      }
    } else if (rung > 0 && autoWindow.clean()) {
      const up = autoClimbRung(autoPlace(budgetMs), ceilingRung, withinReach);
      if (up !== undefined) {
        autoMove(up, intervalMs);
      } else {
        stays = true;
      }
    }
  };

  const climb = (intervalMs: number) => {
    if (rung - 1 < ceilingRung || holdLeft > 0) {
      return;
    }
    const wait = warming
      ? WARMUP_GOOD_FRAMES_TO_CLIMB
      : framesOf(SCENE_CLIMB_MS, intervalMs);
    if (cleanStreak < wait) {
      return;
    }
    // Out of the slow rung the picture stays and the interval halves, so the
    // same picture is judged against the interval frames arrived at before.
    const budget =
      rung === slowRung && fastIntervalMs !== undefined
        ? fastIntervalMs
        : intervalMs;
    const room = SCENE_TARGET_SHARE * budget * 0.9;
    // The largest rung not barred that the measured cost says fits with room
    // to spare — the way down is predictive, and the way up is the same, or a
    // picture dropped for one heavy passage crept back a rung at a time.
    // Without a clock, the next rung up, by trying.
    let next = rung - 1;
    if (typicalCostMs !== undefined) {
      const cost = predicted(rung, next);
      if (cost === undefined || cost > room) {
        cleanStreak = 0;
        stays = true;
        return;
      }
      while (next - 1 >= ceilingRung && withinReach(next - 1)) {
        const above = predicted(rung, next - 1);
        if (above === undefined || above > room) {
          break;
        }
        next -= 1;
      }
    }
    rung = next;
    stays = !warming;
    cleanStreak = 0;
    sinceClimb = 0;
    if (rung === 0) {
      warming = false;
    }
  };

  /** The stalled-GPU guard of an unwatched scene; `undefined` to judge on. */
  const guardStall = (
    { costMs }: ISceneCostReading,
    intervalMs: number,
  ): 'ok' | 'degraded' | undefined => {
    const hopeless =
      costMs !== undefined &&
      costMs > Math.max(1, intervalMs) * WARMUP_HOPELESS_FACTOR;
    hopelessStreak = hopeless ? hopelessStreak + 1 : 0;
    if (hopelessStreak < WARMUP_HOPELESS_FRAMES) {
      return stalled ? 'ok' : undefined;
    }
    hopelessStreak = 0;
    slowStreak = 0;
    cleanStreak = 0;
    if (stalled) {
      degraded = true;
      return 'degraded';
    }
    // At the smallest size, slowed or not: the slow rate halves how often the
    // GPU is held, never for how long, and how long is what resets a driver.
    if (rung >= slowRung - 1) {
      // The same scene smaller and slower, never a lesser look (Ivan,
      // 2026-11-14: "only the full scene can show, always").
      stalled = true;
      return 'ok';
    }
    stepDown(intervalMs);
    return 'ok';
  };

  /** Back from a rest: to the size the full rate was judged to hold. */
  const wake = (intervalMs: number) => {
    if (restRung !== undefined && rung < restRung) {
      rung = restRung;
      cleanStreak = 0;
      sinceClimb = undefined;
      holdLeft = framesOf(SCENE_HOLD_MS, intervalMs);
    }
    restRung = undefined;
  };

  const scale = () => (stalled ? WARMUP_STALL_SCALE : scaleAt(rung));

  return {
    scale,
    settles: () => {
      const now = scale();
      return now >= 1 || (warming && !stalled) ? target : now;
    },
    judged: () => (stays ? scaleAt(rung) : undefined),
    slowed: () => stalled || rung === slowRung,
    cheapFinish: finish.cheap,
    refloor: (next, nextKeepsUp = keepsUp) => {
      const current = scaleAt(rung);
      const wasSlow = rung === slowRung;
      const intoAuto = nextKeepsUp !== 'display' && keepsUp === 'display';
      keepsUp = nextKeepsUp;
      scales = ladderScales(top, next);
      slowRung = scales.length;
      autoWindow.clear();
      // The same picture where the new rungs still have it, the smallest
      // allowed where they do not, and the slow rate stays the slow rate. A
      // rung barred after a bounce is forgotten with the rungs it was among.
      const at = scales.findIndex((scale) => Math.abs(scale - current) < 1e-6);
      if (intoAuto && !unwatched) {
        rung = panelRung(scales);
        stays = false;
        [target] = scales;
      } else if (wasSlow) {
        // Auto never holds the rate down: its budget is 24 a second, which
        // the slow rate's thirty cannot help.
        rung = keepsUp === 'display' ? slowRung : slowRung - 1;
      } else {
        rung = at >= 0 ? at : slowRung - 1;
      }
      ceilingRung = 0;
      ceilingLeft = 0;
      restRung = undefined;
    },
    resume: (proved, judged) => {
      // The rung of that size, or the next one down where the rungs have
      // moved since; larger than every rung means the largest.
      const at = scales.findIndex((entry) => entry <= proved + 1e-6);
      rung = at >= 0 ? at : slowRung - 1;
      // Auto starts a scene FluidEQ made at the panel's whole size whatever
      // a smaller one proved: a size proved under the old rule, or in a
      // heavy passage, is not where the next build has to begin.
      if (keepsUp !== 'display' && !unwatched) {
        rung = Math.min(rung, panelRung(scales));
      }
      target =
        judged === undefined
          ? scales[0]
          : Math.min(scales[0], Math.max(1, judged));
      cleanStreak = 0;
      autoWindow.clear();
    },
    frame: (reading, intervalMs, seen, shown) => {
      if (seen === 'hidden' || degraded) {
        slowStreak = 0;
        hopelessStreak = 0;
        // The gap across a time out of sight is no frame's.
        shownFrames.forget();
        return degraded ? 'degraded' : 'ok';
      }
      // Under Auto a rest is judged like any frame: its budget is 24 a
      // second whatever rate the frames come at, so what it climbs to at
      // thirty holds at the full rate too.
      if (keepsUp !== 'display') {
        restRung = undefined;
      } else if (seen === 'resting') {
        restRung ??= rung;
      } else {
        wake(intervalMs);
      }
      finish.frame(reading, intervalMs);
      if (reading.costMs !== undefined) {
        typicalCostMs =
          typicalCostMs === undefined
            ? reading.costMs
            : typicalCostMs + (reading.costMs - typicalCostMs) * 0.2;
      }
      if (sinceClimb !== undefined) {
        sinceClimb += 1;
      }
      if (holdLeft > 0) {
        holdLeft -= 1;
      }
      if (ceilingLeft > 0) {
        ceilingLeft -= 1;
        if (ceilingLeft === 0) {
          ceilingRung = 0;
        }
      }
      if (unwatched) {
        const guarded = guardStall(reading, intervalMs);
        if (guarded !== undefined) {
          return guarded;
        }
      }
      if (keepsUp !== 'display') {
        autoFrame(reading, intervalMs, keepsUp, shown);
        return 'ok';
      }
      if (isOver(reading, intervalMs)) {
        slowStreak += 1;
        // A lone late frame — a pause on the page, a frame the compositor
        // held — is a hiccup, not a load: the run of clean frames a climb
        // waits for survives one, as the step down needs six in a row.
        if (slowStreak >= 2) {
          cleanStreak = 0;
        }
        if (slowStreak >= SCENE_STEP_DOWN_FRAMES) {
          slowStreak = 0;
          if (!atBottom(intervalMs)) {
            stepDown(intervalMs);
          }
        }
      } else {
        slowStreak = 0;
        cleanStreak += 1;
        if (rung > 0) {
          climb(intervalMs);
        }
      }
      return 'ok';
    },
    reset: () => {
      rung = startRung();
      stays = false;
      warming = unwatched;
      stalled = false;
      degraded = false;
      slowStreak = 0;
      cleanStreak = 0;
      hopelessStreak = 0;
      holdLeft = 0;
      sinceClimb = undefined;
      ceilingRung = 0;
      ceilingLeft = 0;
      doublings = 0;
      typicalCostMs = undefined;
      fastIntervalMs = undefined;
      restRung = undefined;
      finish.reset();
      autoWindow.clear();
      shownFrames.forget();
    },
  };
};

/**
 * The ladder of a scene somebody already watched run (FluidEQ's own, measured
 * before release): from its largest size down as far as the rate forces it.
 */
export const createCostLadder = (
  top = 1,
  floor: number = SCENE_RENDER_SCALES[SCENE_RENDER_SCALES.length - 1],
  keepsUp: TKeepsUp = 'display',
): ICostLadder => createLadder({ top, floor, unwatched: false, keepsUp });

/**
 * The ladder of a scene nobody here has measured: from its smallest size up,
 * each climb bounded, with the stalled-GPU guard.
 */
export const createWarmupLadder = (
  top = 1,
  floor: number = SCENE_RENDER_SCALES[SCENE_RENDER_SCALES.length - 1],
  keepsUp: TKeepsUp = 'display',
): ICostLadder => createLadder({ top, floor, unwatched: true, keepsUp });
