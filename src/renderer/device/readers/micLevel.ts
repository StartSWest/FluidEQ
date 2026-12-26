/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { MutableRefObject } from 'react';
import { createSteadyReading } from '../../dsp/steadyReading';
import type { IMicLevel } from '../../mic/useMicLevels';
import type { TDeviceReader } from '../deviceDesk';

/**
 * Voice level's readings for a device: the ten seconds `MicLevelCard.tsx`
 * draws and the figures under them.
 *
 * Nothing here is the frame's own value: drawn as the engine's blocks arrive,
 * a needle steps (Ivan, 2026-12-23: "all needs to be smooth").
 *
 * - `heard`, `gain` and `levelled` are what a needle or a bar follows, eased;
 * - `said.gain` is the gain as a figure, which stands for a quarter of a
 *   second so that it can be read;
 * - `pastHeard` and `pastLevelled` are the last ten seconds, oldest first, a
 *   mean every tenth of a second, and `slide` how far (0 to 1) the newest of
 *   them has come: a device moves its trace on by that much, and it glides
 *   where it would step ten times a second. NaN where nothing was heard.
 */

const COLUMN_MS = 100;
/** Ten seconds, and the column that is still being heard. */
const COLUMNS = 101;
/** How long an eased reading takes to go most of its way, in seconds. */
const NEEDLE_S = 0.16;
/** A frame that took longer is a window that was away, not a slow one. */
const LONGEST_FRAME_S = 0.1;

/** Under the foot of the card's scale: a digital silence is no number to ease from. */
const FLOOR_DB = -90;

/** As the card says it: a change this small is no change, a lift this small none. */
const MOVING_DB = 0.05;
const RESTING_DB = 0.5;
const HOLDING = 1;
const FOLLOWING = 2;

/** A reading eased twice over, so that it has no corner where it turns. */
const createEase = () => {
  let first = NaN;
  let second = NaN;
  return {
    step: (target: number, elapsed: number): number => {
      const share = 1 - Math.exp((-2 * elapsed) / NEEDLE_S);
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

/** A figure that keeps what it said until its next quarter is over. */
const createFigure = (kind: Parameters<typeof createSteadyReading>[0]) => {
  const reading = createSteadyReading(kind);
  let said = NaN;
  return {
    say: (now: number, value: number): number => {
      said = reading.sample(now, value) ?? said;
      return said;
    },
    reset: () => {
      reading.reset();
      said = NaN;
    },
  };
};

/** The two traces on one clock, so that a moment stands at one place in both. */
const createPast = () => {
  const heard = new Float32Array(COLUMNS).fill(NaN);
  const levelled = new Float32Array(COLUMNS).fill(NaN);
  const both = [heard, levelled];
  let began: number | undefined;
  let sums = [0, 0];
  let count = 0;
  const advance = (now: number) => {
    began ??= now;
    const passed = Math.floor((now - began) / COLUMN_MS);
    if (passed > 0) {
      const steps = Math.min(passed, COLUMNS);
      both.forEach((trace) => {
        trace.copyWithin(0, steps);
        // A gap (the page out of sight) is silence and not the last reading.
        trace.fill(NaN, COLUMNS - steps);
      });
      began += passed * COLUMN_MS;
      sums = [0, 0];
      count = 0;
    }
  };
  return {
    advance,
    add: (values: readonly [number, number]) => {
      count += 1;
      both.forEach((trace, at) => {
        sums[at] += values[at];
        trace[COLUMNS - 1] = sums[at] / count;
      });
    },
    // Copies: they cross to a worker, which must not take the history itself.
    read: (now: number) => ({
      pastHeard: heard.slice(),
      pastLevelled: levelled.slice(),
      slide:
        began === undefined
          ? 0
          : Math.min(1, Math.max(0, (now - began) / COLUMN_MS)),
    }),
    clear: () => {
      both.forEach((trace) => trace.fill(NaN));
      began = undefined;
      sums = [0, 0];
      count = 0;
    },
  };
};

/**
 * @param latest The engine's newest reading on the mic (`useMicLevels`).
 * @param isLive The engine answers on this mic with Voice level on.
 */
const startMicLevelReader = (
  latest: MutableRefObject<IMicLevel | undefined>,
  isLive: () => boolean,
): TDeviceReader => {
  const needles = { heard: createEase(), gain: createEase() };
  const gainSaid = createFigure('mean');
  const state = createFigure('peak');
  const past = createPast();
  let seen: IMicLevel | undefined;
  let gainBefore: number | undefined;
  let before: number | undefined;
  let doing = NaN;

  return (now, isPlaying) => {
    const elapsed =
      before === undefined
        ? 0
        : Math.min(LONGEST_FRAME_S, Math.max(0, (now - before) / 1000));
    before = now;
    const level = isPlaying && isLive() ? latest.current : undefined;
    const heardDb =
      level?.levelHeardDb === undefined || Number.isNaN(level.levelHeardDb)
        ? undefined
        : Math.max(FLOOR_DB, level.levelHeardDb);
    const gainDb = level?.levelGainDb;
    if (heardDb === undefined || gainDb === undefined) {
      if (!isLive()) {
        past.clear();
      }
      [needles.heard, needles.gain, gainSaid, state].forEach((each) =>
        each.reset(),
      );
      seen = undefined;
      gainBefore = undefined;
      doing = NaN;
      return {
        heard: NaN,
        levelled: NaN,
        gain: NaN,
        'said.gain': NaN,
        doing: 0,
        ...past.read(now),
      };
    }
    past.advance(now);
    if (level !== seen) {
      seen = level;
      past.add([heardDb, heardDb + gainDb]);
      if (gainBefore !== undefined) {
        doing =
          Math.abs(gainDb - gainBefore) > MOVING_DB ||
          Math.abs(gainDb) < RESTING_DB
            ? FOLLOWING
            : HOLDING;
      }
      gainBefore = gainDb;
    }
    const heard = needles.heard.step(heardDb, elapsed);
    const gain = needles.gain.step(gainDb, elapsed);
    const said = state.say(now, doing);
    return {
      heard,
      gain,
      levelled: heard + gain,
      'said.gain': gainSaid.say(now, gainDb),
      doing: Number.isFinite(said) ? said : 0,
      ...past.read(now),
    };
  };
};

export default startMicLevelReader;
