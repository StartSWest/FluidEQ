/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  readDspAnalyser,
  readDspCorrelation,
  readDspDimensionGuard,
  readDspSampleRate,
  readDspScatter,
} from '../../dsp/store';
import { createSteadyReading } from '../../dsp/steadyReading';
import type { TDeviceReader } from '../deviceDesk';

/**
 * Dimension's readings for a device: what `DspDimensionGraph.tsx` and the
 * card's guard read, its eight seconds in the same columns, and two the page
 * draws as a cloud of points and a curve: how much of the sound stands at
 * each width, and how loud each of the three bands is.
 *
 * Nothing here is the frame's own value: a figure stands for a quarter of a
 * second, what moves is eased, and a trace is the mean of each of its columns
 * and slides from one to the next (Ivan, 2026-12-23: "all needs to be
 * smooth"). The correlation comes three ways, because one value cannot be
 * both: `correlation` is the figure, `needle.correlation` what a marker
 * follows, `agree` its past. The guard is eased, for it moves the picture;
 * `said.guard` is its figure.
 */

/** The graph's own history: eight seconds, a column every forty milliseconds. */
const COLUMNS = 201;
const COLUMN_MS = 40;
/** A late frame spans a few columns; more than these is a page out of sight. */
const LATE_COLUMNS = 6;

/** How long an eased reading takes to go most of its way, in seconds. */
const NEEDLE_S = 0.3;
const GUARD_S = 0.18;
/**
 * The level of the trace. A device may draw every second column, so a peak has
 * to be wider than two of them, or it would come and go as it slides past.
 */
const LEVEL_RISE_S = 0.09;
const LEVEL_FALL_S = 0.32;

/** Places across the field, from a width of two on the left to two on the right. */
const PLACES = 33;
const WIDEST = 2;
/** Under this a pair is silence and says nothing of where it stands. */
const QUIET = 1e-7;
/** How far down the field still shows sound, in tens of decibels. */
const DECADES = 4.4;
const FIELD_RISE_S = 0.07;
const FIELD_FALL_S = 0.5;

/** Low, mid and high, split where the crossover is. */
const BANDS = 3;
const BAND_FLOOR_DB = -60;
const BAND_RANGE_DB = 48;
/** What music loses from one band to the next, so that three read alike. */
const BAND_TILT_DB = 6;
const BAND_RISE_S = 0.05;
const BAND_FALL_S = 0.45;
const MIN_HZ = 20;
const MAX_HZ = 20_000;

/** A page that was out of sight comes back to a reading let go, not frozen. */
const LONGEST_FRAME_S = 0.5;

const between = (value: number, least: number, most: number): number =>
  Math.max(least, Math.min(most, value));

/** A step from what is shown toward what is, up at one pace and down at another. */
const eased = (
  shown: number,
  target: number,
  seconds: number,
  rise: number,
  fall = rise,
): number =>
  shown +
  (target - shown) * (1 - Math.exp(-seconds / (target > shown ? rise : fall)));

/** One reading eased twice over, so that it has no corner where it turns. */
const createEase = (rise: number, fall = rise) => {
  let first = NaN;
  let second = NaN;
  return {
    clear: () => {
      first = NaN;
      second = NaN;
    },
    step: (target: number, seconds: number): number => {
      // The first reading has nothing to come from.
      first = Number.isNaN(first)
        ? target
        : eased(first, target, seconds, rise / 2, fall / 2);
      second = Number.isNaN(second)
        ? target
        : eased(second, first, seconds, rise / 2, fall / 2);
      return second;
    },
  };
};

/** A figure that keeps what it said until its next quarter is over. */
const createFigure = () => {
  const reading = createSteadyReading('mean');
  let said = NaN;
  return {
    clear: () => {
      reading.reset();
      said = NaN;
    },
    say: (now: number, value: number): number => {
      said = reading.sample(now, value) ?? said;
      return said;
    },
  };
};

/**
 * One history, oldest first: the mean of every column, read between two of
 * them by how far the next has come, so that the past slides by and does not
 * step. Not `columns.ts`, which keeps each column's largest for a picture of
 * peaks.
 */
const createTrace = (rest: number) => {
  // One more than is read: the last two are what the newest place lies between.
  const kept = new Float32Array(COLUMNS + 1).fill(rest);
  let began: number | undefined;
  let sum = 0;
  let count = 0;
  return {
    clear: () => {
      kept.fill(rest);
      began = undefined;
      sum = 0;
      count = 0;
    },
    add: (now: number, value: number) => {
      began ??= now;
      const passed = Math.floor((now - began) / COLUMN_MS);
      if (passed > 0) {
        const mean = count > 0 ? sum / count : value;
        const steps = Math.min(passed, kept.length);
        kept.copyWithin(0, steps);
        kept.fill(passed <= LATE_COLUMNS ? mean : rest, kept.length - steps);
        kept[kept.length - 1] = mean;
        began += passed * COLUMN_MS;
        sum = 0;
        count = 0;
      }
      sum += value;
      count += 1;
    },
    read: (now: number): Float32Array => {
      const share =
        began === undefined ? 0 : between((now - began) / COLUMN_MS, 0, 1);
      const read = new Float32Array(COLUMNS);
      for (let at = 0; at < COLUMNS; at += 1) {
        read[at] = kept[at] + (kept[at + 1] - kept[at]) * share;
      }
      return read;
    },
  };
};

export interface IDimensionSplits {
  lowHz: number;
  highHz: number;
}

/**
 * Where this frame's pairs stand: the side over the middle is how far out a
 * pair is, one being a sound from one speaker alone, and what stands past two
 * is out of phase and piles up at the ends.
 */
const createField = () => {
  const field = new Float32Array(PLACES);
  const power = new Float32Array(PLACES);
  return {
    clear: () => field.fill(0),
    read: (pairs: ArrayLike<number>, seconds: number): Float32Array => {
      power.fill(0);
      for (let at = 0; at + 1 < pairs.length; at += 2) {
        const sum = pairs[at] + pairs[at + 1];
        const mid = Math.abs(sum) / 2;
        const side = ((pairs[at + 1] - pairs[at]) / 2) * (sum < 0 ? -1 : 1);
        const energy = mid * mid + side * side;
        if (energy >= QUIET) {
          const width = between(side / Math.max(mid, 1e-5), -WIDEST, WIDEST);
          const place = ((width + WIDEST) / (2 * WIDEST)) * (PLACES - 1);
          const below = Math.floor(place);
          const share = place - below;
          power[below] += energy * (1 - share);
          if (below + 1 < PLACES) {
            power[below + 1] += energy * share;
          }
        }
      }
      const count = Math.max(1, pairs.length / 2);
      for (let index = 0; index < PLACES; index += 1) {
        // Against an even spread over the places, so that the count of pairs
        // and of places changes nothing.
        // A place shares with the two beside it: which of them a pair falls on
        // is chance, and changed with every frame.
        const beside =
          (power[index - 1] ?? 0) / 4 +
          power[index] / 2 +
          (power[index + 1] ?? 0) / 4;
        const level = (beside / count) * PLACES * 0.6;
        const now = between(1 + Math.log10(level + 1e-6) / DECADES, 0, 1);
        field[index] = eased(
          field[index],
          now,
          seconds,
          FIELD_RISE_S,
          FIELD_FALL_S,
        );
      }
      return field.slice();
    },
  };
};

/** The loudest bin of what leaves the rack, in each of the stage's bands. */
const createBands = () => {
  const bands = new Float32Array(BANDS);
  let bins = new Float32Array(0);
  return {
    clear: () => bands.fill(0),
    read: (
      { lowHz, highHz }: IDimensionSplits,
      seconds: number,
    ): Float32Array => {
      const loudest = [-Infinity, -Infinity, -Infinity];
      const analyser = readDspAnalyser('master');
      if (analyser) {
        const count = analyser.frequencyBinCount;
        if (bins.length !== count) {
          bins = new Float32Array(count);
        }
        analyser.getFloatFrequencyData(bins);
        const binHz = readDspSampleRate() / 2 / count;
        const last = Math.min(count - 1, Math.floor(MAX_HZ / binHz));
        for (let bin = Math.ceil(MIN_HZ / binHz); bin <= last; bin += 1) {
          const hz = bin * binHz;
          const above = hz < highHz ? 1 : 2;
          const band = hz < lowHz ? 0 : above;
          loudest[band] = Math.max(loudest[band], bins[bin]);
        }
      }
      loudest.forEach((db, band) => {
        const level =
          (db - BAND_FLOOR_DB + band * BAND_TILT_DB) / BAND_RANGE_DB;
        bands[band] = eased(
          bands[band],
          between(level, 0, 1),
          seconds,
          BAND_RISE_S,
          BAND_FALL_S,
        );
      });
      return bands.slice();
    },
  };
};

const startDimensionReader = (
  readSplits: () => IDimensionSplits,
): TDeviceReader => {
  // At rest the correlation's trace is one, as the graph's own strip is:
  // silence has no correlation, and a nought there would read as a warning.
  const traces = {
    sides: createTrace(0),
    middles: createTrace(0),
    agree: createTrace(1),
  };
  const levels = {
    side: createEase(LEVEL_RISE_S, LEVEL_FALL_S),
    mid: createEase(LEVEL_RISE_S, LEVEL_FALL_S),
  };
  const needle = createEase(NEEDLE_S);
  const opening = createEase(GUARD_S);
  const figures = { correlation: createFigure(), guard: createFigure() };
  const field = createField();
  const bands = createBands();
  let before = 0;
  return (now, isPlaying): ReturnType<TDeviceReader> => {
    if (!isPlaying) {
      [
        ...Object.values(traces),
        ...Object.values(levels),
        ...Object.values(figures),
        needle,
        opening,
        field,
        bands,
      ].forEach(({ clear }) => clear());
      before = 0;
      return { guard: NaN, correlation: NaN };
    }
    const seconds =
      before > 0 ? Math.min(LONGEST_FRAME_S, (now - before) / 1000) : 0;
    before = now;
    const pairs = readDspScatter();
    let side = 0;
    let mid = 0;
    for (let at = 0; at + 1 < pairs.length; at += 2) {
      mid = Math.max(mid, Math.abs(pairs[at] + pairs[at + 1]) / 2);
      side = Math.max(side, Math.abs(pairs[at] - pairs[at + 1]) / 2);
    }
    const correlation = between(readDspCorrelation(), -1, 1);
    const guard = between(readDspDimensionGuard(), 0, 1);
    const pointed = needle.step(correlation, seconds);
    traces.sides.add(now, levels.side.step(Math.min(1, side), seconds));
    traces.middles.add(now, levels.mid.step(Math.min(1, mid), seconds));
    traces.agree.add(now, pointed);
    return {
      guard: opening.step(guard, seconds),
      'said.guard': figures.guard.say(now, guard),
      correlation: figures.correlation.say(now, correlation),
      'needle.correlation': pointed,
      field: field.read(pairs, seconds),
      bands: bands.read(readSplits(), seconds),
      sides: traces.sides.read(now),
      middles: traces.middles.read(now),
      agree: traces.agree.read(now),
    };
  };
};

export default startDimensionReader;
