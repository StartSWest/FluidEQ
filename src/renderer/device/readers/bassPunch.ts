/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createSteadyReading } from '../../dsp/steadyReading';
import { readDspBassPunchActivity } from '../../dsp/store';
import type { TDeviceReader } from '../deviceDesk';

/**
 * Bass Punch's readings for a device: what `DspBassPunchGraph.tsx` reads, its
 * three seconds in the same seventy-one columns, and its three figures.
 *
 * Not `columns.ts`: these go either way from nothing, and the three are not
 * sampled alike. The attack is the largest swing inside its column, taken by
 * its size; the body and the duck are states, so a column holds their mean
 * over it (where they stood when it closed is one frame of it, and a trace
 * of such frames shivers).
 */

const COLUMN_MS = 43;
const COLUMNS = Math.ceil(3_000 / COLUMN_MS) + 1;
/** The graph's own: how fast a held attack lets go, a frame at a time. */
const RELEASE_PER_FRAME = 0.86;
const FRAME_MS = 1000 / 60;
/** A page that was out of sight comes back to a reading let go. */
const MOST_FRAMES = 30;

const farther = (first: number, second: number): number =>
  Math.abs(second) > Math.abs(first) ? second : first;

/** A late frame spans a few columns; more than these is a page out of sight. */
const LATE_COLUMNS = 6;

/** One history, oldest first. A state held through a late frame; a swing did not. */
const createHistory = (kind: 'state' | 'swing') => {
  const kept = new Float32Array(COLUMNS);
  return {
    add: (value: number, passed: number) => {
      const steps = Math.min(passed, COLUMNS);
      kept.copyWithin(0, steps);
      const isHeld = kind === 'state' && passed <= LATE_COLUMNS;
      kept.fill(isHeld ? value : 0, COLUMNS - steps);
      kept[COLUMNS - 1] = value;
    },
    clear: () => kept.fill(0),
    // A copy: it crosses to a worker, which must not take the history itself.
    read: () => kept.slice(),
  };
};

/** The mean of a state over the column being filled. */
const createMean = () => {
  let sum = 0;
  let count = 0;
  return {
    add: (value: number) => {
      sum += value;
      count += 1;
    },
    /** What it came to, and it begins again. */
    take: () => {
      const mean = count > 0 ? sum / count : 0;
      sum = 0;
      count = 0;
      return mean;
    },
  };
};

const startBassPunchReader = (isOn: () => boolean): TDeviceReader => {
  const attacks = createHistory('swing');
  const sustains = createHistory('state');
  const ducks = createHistory('state');
  const live = createHistory('state');
  const body = createMean();
  const giving = createMean();
  const figures = {
    attack: createSteadyReading('farthest'),
    sustain: createSteadyReading('mean'),
    duck: createSteadyReading('mean'),
  };
  let said = { attack: NaN, sustain: NaN, duck: NaN };
  /** When the newest column closed; none until the first frame of sound. */
  let closed: number | undefined;
  let pending = 0;
  let held = 0;
  let before: number | undefined;
  const empty = () => {
    [attacks, sustains, ducks, live].forEach(({ clear }) => clear());
    [body, giving].forEach(({ take }) => take());
    closed = undefined;
    before = undefined;
    pending = 0;
    held = 0;
  };
  const quiet = () => {
    Object.values(figures).forEach(({ reset }) => reset());
    said = { attack: NaN, sustain: NaN, duck: NaN };
  };
  return (now, isPlaying) => {
    const isRunning = isPlaying && isOn();
    if (!isPlaying) {
      // As the graph's strip: it empties when the engine lets go, so that the
      // sound that returns is not laid beside the moment it stopped.
      empty();
    }
    if (!isRunning) {
      quiet();
    }
    if (isPlaying) {
      const { transientDb, sustainDb, duckDb } = readDspBassPunchActivity();
      const frames =
        before === undefined
          ? 1
          : Math.min(MOST_FRAMES, (now - before) / FRAME_MS);
      before = now;
      pending = isRunning ? farther(pending, transientDb) : 0;
      held = farther(held * RELEASE_PER_FRAME ** frames, transientDb);
      body.add(isRunning ? sustainDb : 0);
      giving.add(isRunning ? duckDb : 0);
      closed ??= now;
      const passed = Math.floor((now - closed) / COLUMN_MS);
      if (passed > 0) {
        attacks.add(pending, passed);
        sustains.add(body.take(), passed);
        ducks.add(giving.take(), passed);
        // Bypassed is not a stage that is running and leaves the bass alone.
        live.add(isRunning ? 1 : 0, passed);
        closed += passed * COLUMN_MS;
        pending = isRunning ? transientDb : 0;
      }
      if (isRunning) {
        said = {
          attack: figures.attack.sample(now, held) ?? said.attack,
          sustain: figures.sustain.sample(now, sustainDb) ?? said.sustain,
          duck: figures.duck.sample(now, duckDb) ?? said.duck,
        };
      }
    }
    return {
      ...said,
      attacks: attacks.read(),
      sustains: sustains.read(),
      ducks: ducks.read(),
      live: live.read(),
      // How far the next column has come, so that the past slides by.
      phase: closed === undefined ? 0 : Math.min(1, (now - closed) / COLUMN_MS),
    };
  };
};

export default startBassPunchReader;
