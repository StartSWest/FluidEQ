/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { MutableRefObject } from 'react';
import { createSteadyReading } from '../../dsp/steadyReading';
import { gateOpenness, GATE_OPEN_AT } from '../../mic/micGate';
import type { IMicLevel } from '../../mic/useMicLevels';
import type { TDeviceReader } from '../deviceDesk';

/**
 * The Mic's Gate's readings for a device: the five seconds `MicGateLive.tsx`
 * draws, from the gate's own detector and its own gain, and the figures
 * beside them.
 *
 * Nothing here is the frame's own value: drawn as the engine's blocks arrive,
 * a trace has wild points and a door shakes (Ivan, 2026-12-23: "all needs to
 * be smooth").
 *
 * - `level` and `open` are what a needle or a door follows, eased;
 * - `state` (1 open, 0 closed) and `share` are what is written, and stand for a
 *   quarter of a second so that they can be read;
 * - `levels` and `opens` are the last five seconds, oldest first, the mean of
 *   every twentieth of a second, NaN where nothing was heard;
 * - `phase` is how far (0 to 1) the newest column has come, so that the
 *   picture slides where it would step, and `tick` how many have passed: which
 *   of them stand together in one bar stays the same as they move.
 */

const COLUMN_MS = 50;
const COLUMNS = 100;
/** The page's own floor: under it the picture has nothing to show. */
const FLOOR_DB = -100;
/** Half the way up to a louder moment, and down to a quieter one. */
const RISE_HALF_MS = 45;
const FALL_HALF_MS = 90;
/** Half the way of the door: the gate's own attack and release do the rest. */
const DOOR_HALF_MS = 35;
/** Half the way down once nothing is heard; the board draws for 700 ms more. */
const REST_HALF_MS = 80;
const AT_REST_DB = 1;
/** A page that was out of sight is not eased through all the time it missed. */
const LONGEST_FRAME_MS = 100;

const towards = (
  from: number,
  to: number,
  halfMs: number,
  elapsedMs: number,
): number => from + (to - from) * (1 - 2 ** (-elapsedMs / halfMs));

/** Level and openness on one clock, so that a moment stands at one place. */
const createPast = () => {
  const levels = new Float32Array(COLUMNS).fill(NaN);
  const opens = new Float32Array(COLUMNS).fill(NaN);
  let began: number | undefined;
  let tick = 0;
  let levelSum = 0;
  let openSum = 0;
  let count = 0;

  const advance = (now: number) => {
    began ??= now;
    const passed = Math.floor((now - began) / COLUMN_MS);
    if (passed <= 0) {
      return;
    }
    const steps = Math.min(passed, COLUMNS);
    [levels, opens].forEach((trace) => {
      const last = trace[COLUMNS - 1];
      trace.copyWithin(0, steps);
      // A late frame leaves no hole in the trace. A page that was out of sight
      // heard nothing.
      trace.fill(
        passed * COLUMN_MS <= 2 * LONGEST_FRAME_MS ? last : NaN,
        COLUMNS - steps,
      );
    });
    began += passed * COLUMN_MS;
    tick += passed;
    levelSum = 0;
    openSum = 0;
    count = 0;
  };

  return {
    add: (now: number, levelDb: number, open: number) => {
      advance(now);
      count += 1;
      levelSum += Math.max(FLOOR_DB, levelDb);
      openSum += open;
      levels[COLUMNS - 1] = levelSum / count;
      opens[COLUMNS - 1] = openSum / count;
    },
    /** How much of what was heard the gate stood open for, in percent. */
    share: (): number => {
      let heard = 0;
      let open = 0;
      opens.forEach((each) => {
        if (Number.isFinite(each)) {
          heard += 1;
          open += each > GATE_OPEN_AT ? 1 : 0;
        }
      });
      return heard > 1 ? (open / heard) * 100 : NaN;
    },
    // Copies: they cross to a worker, which must not take the history itself.
    read: (now: number) => ({
      levels: levels.slice(),
      opens: opens.slice(),
      phase:
        began === undefined
          ? 0
          : Math.min(1, Math.max(0, (now - began) / COLUMN_MS)),
      tick,
    }),
    clear: () => {
      levels.fill(NaN);
      opens.fill(NaN);
      began = undefined;
      levelSum = 0;
      openSum = 0;
      count = 0;
    },
  };
};

export interface IMicGateHeard {
  /** The engine answering on this mic with the gate on. */
  live: boolean;
  /** How much the gate closes by: what its gain is a share of. */
  rangeDb: number;
}

/**
 * @param latest The engine's newest reading on the mic (`useMicLevels`).
 * @param heard What the page knows of the gate now.
 */
const startMicGateReader = (
  latest: MutableRefObject<IMicLevel | undefined>,
  heard: () => IMicGateHeard,
): TDeviceReader => {
  const past = createPast();
  const stateReading = createSteadyReading('peak');
  const shareReading = createSteadyReading('mean');
  let before: number | undefined;
  let level = NaN;
  let open = 0;
  let state = 0;
  let share = NaN;

  return (now) => {
    const elapsedMs =
      before === undefined
        ? 0
        : Math.min(LONGEST_FRAME_MS, Math.max(0, now - before));
    before = now;
    const { live, rangeDb } = heard();
    const reading = live ? latest.current : undefined;
    if (reading?.gateLevelDb !== undefined) {
      const levelDb = Math.max(FLOOR_DB, reading.gateLevelDb);
      const openness = gateOpenness(reading.gateGainDb ?? 0, rangeDb);
      level = Number.isFinite(level)
        ? towards(
            level,
            levelDb,
            levelDb > level ? RISE_HALF_MS : FALL_HALF_MS,
            elapsedMs,
          )
        : levelDb;
      open = towards(open, openness, DOOR_HALF_MS, elapsedMs);
      past.add(now, levelDb, openness);
      state =
        stateReading.sample(now, openness > GATE_OPEN_AT ? 1 : 0) ?? state;
      share = shareReading.sample(now, past.share()) ?? share;
    } else {
      // Nothing is heard: the words say so at once, and what moves comes to
      // rest by its own fall.
      past.clear();
      stateReading.reset();
      shareReading.reset();
      state = 0;
      share = NaN;
      open = towards(open, 0, REST_HALF_MS, elapsedMs);
      level = towards(level, FLOOR_DB, REST_HALF_MS, elapsedMs);
      if (!(level > FLOOR_DB + AT_REST_DB)) {
        level = NaN;
        open = 0;
      }
    }
    return { level, open, state, share, ...past.read(now) };
  };
};

export default startMicGateReader;
