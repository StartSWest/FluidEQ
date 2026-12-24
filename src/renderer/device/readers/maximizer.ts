/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import createMaximizerReadout from '../../dsp/maximizerReadout';
import { readDspMaximizerReduction, readDspPeak } from '../../dsp/store';
import type { TDeviceReader } from '../deviceDesk';

/**
 * The Maximizer's readings for a device: what `DspMaximizerGraph.tsx` reads,
 * steadied (Ivan, 2026-12-23: "all needs to be smooth, no super fast or
 * glitchy").
 *
 * - `reduction`, `hold` and `output` are figures: one a quarter of a second,
 *   by the page's own `createMaximizerReadout`, from the engine's readings as
 *   they come.
 * - `level`, `live` and `peak` are what a needle or a bar follows: up with the
 *   sound, a moment held, and down at an even pace.
 * - `levels` and `depths` are the last six seconds of those same two, the mean
 *   of each fifty milliseconds, so that a trace has no single wild column.
 * - `phase` is how far the newest column has come, for a trace that slides.
 */

const COLUMNS = 120;
const COLUMN_MS = 50;
const SILENT_DB = -120;
/** Under this a level is off every scale: a rise from silence begins here. */
const FLOOR_DB = -60;
/** As the page's own peak hold: two decibels a second. */
const PEAK_FALL_DB_PER_SECOND = 2.1;
/** A frame that took longer is a page that was out of sight. */
const LONGEST_FRAME_MS = 300;
const LATE_COLUMNS = LONGEST_FRAME_MS / COLUMN_MS;

interface IFollowing {
  /** Where it may never stand under. */
  floor: number;
  /** How long the highest value stands before it lets go. */
  holdMs: number;
  /** How it lets go of what it held. */
  letGo: (held: number, elapsedMs: number) => number;
}

/** Most of a rise in four frames: at once to the eye, but no jump. */
const RISE_MS = 30;

/**
 * A hand that follows a reading. A hand that took every block's value both
 * ways shook; one that only fell smoothly still leapt from one frame to the
 * next on every beat.
 */
const createFollower = ({ floor, holdMs, letGo }: IFollowing) => {
  let held = floor;
  let heldSince = 0;
  let shown = floor;
  return (now: number, elapsedMs: number, value: number): number => {
    if (value >= held) {
      held = value;
      heldSince = now;
    } else if (now - heldSince > holdMs) {
      held = Math.max(value, floor, letGo(held, elapsedMs));
    }
    shown =
      held > shown
        ? held - (held - shown) * Math.exp(-elapsedMs / RISE_MS)
        : held;
    return shown;
  };
};

/**
 * A history in columns, oldest first, each the mean of its fifty
 * milliseconds. Not `columns.ts`, which keeps the largest of each.
 */
const createHistory = (rest: number) => {
  const kept = new Float32Array(COLUMNS).fill(rest);
  let sum = 0;
  let count = 0;
  return {
    add: (value: number, passed: number) => {
      if (passed > 0) {
        const steps = Math.min(passed, COLUMNS);
        kept.copyWithin(0, steps);
        // A late frame leaves no hole in the trace. A page that was out of
        // sight heard nothing.
        kept.fill(passed <= LATE_COLUMNS ? value : rest, COLUMNS - steps);
        sum = 0;
        count = 0;
      }
      sum += value;
      count += 1;
      kept[COLUMNS - 1] = sum / count;
    },
    // A copy: it crosses to a worker, which must not take the history itself.
    read: () => kept.slice(),
  };
};

const levelOf = (peak: number): number =>
  peak > 1e-6 ? 20 * Math.log10(peak) : SILENT_DB;

const startMaximizerReader = (): TDeviceReader => {
  const levels = createHistory(FLOOR_DB);
  const depths = createHistory(0);
  const readout = createMaximizerReadout();
  const followLevel = createFollower({
    floor: FLOOR_DB,
    holdMs: 120,
    letGo: (held, elapsedMs) => held - (20 * elapsedMs) / 1000,
  });
  const followDepth = createFollower({
    floor: 0,
    holdMs: 80,
    letGo: (held, elapsedMs) => held * Math.exp(-elapsedMs / 260),
  });
  let before: number | undefined;
  /** When the newest column began. */
  let began: number | undefined;
  let peak = 0;
  let figures = { reductionDb: 0, peakHoldDb: 0, outputDb: SILENT_DB };
  return (now, isPlaying) => {
    const elapsedMs =
      before === undefined ? 0 : Math.min(LONGEST_FRAME_MS, now - before);
    before = now;
    began ??= now;
    const passed = Math.floor((now - began) / COLUMN_MS);
    began += passed * COLUMN_MS;

    const output = isPlaying ? levelOf(readDspPeak()) : SILENT_DB;
    const reduction = isPlaying ? Math.abs(readDspMaximizerReduction()) : 0;
    const level = followLevel(now, elapsedMs, output);
    const live = followDepth(now, elapsedMs, reduction);
    peak = Math.max(live, peak - (PEAK_FALL_DB_PER_SECOND * elapsedMs) / 1000);
    levels.add(level, passed);
    depths.add(live, passed);
    figures =
      readout.sample(now, {
        reductionDb: reduction,
        peakHoldDb: peak,
        outputDb: output,
      }) ?? figures;
    return {
      levels: levels.read(),
      depths: depths.read(),
      level,
      live,
      peak,
      phase: (now - began) / COLUMN_MS,
      reduction: figures.reductionDb,
      hold: figures.peakHoldDb,
      output: isPlaying ? figures.outputDb : NaN,
    };
  };
};

export default startMaximizerReader;
