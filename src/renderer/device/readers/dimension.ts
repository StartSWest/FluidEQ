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
import type { TDeviceReader } from '../deviceDesk';
import { createColumns } from './columns';

/**
 * Dimension's readings for a device: what `DspDimensionGraph.tsx` and the
 * card's guard read, its eight seconds in the same columns, and two the page
 * draws as a cloud of points and a curve: how much of the sound stands at
 * each width, and how loud each of the three bands is.
 */

/** The graph's own history: eight seconds, a column every forty milliseconds. */
const COLUMNS = 201;
const COLUMN_MS = 40;

/** Places across the field, from a width of two on the left to two on the right. */
const PLACES = 33;
const WIDEST = 2;
/** Under this a pair is silence and says nothing of where it stands. */
const QUIET = 1e-7;
/** How far down the field still shows sound, in tens of decibels. */
const DECADES = 4.4;
const FIELD_FALL_S = 0.22;

/** Low, mid and high, split where the crossover is. */
const BANDS = 3;
const BAND_FLOOR_DB = -60;
const BAND_RANGE_DB = 48;
/** What music loses from one band to the next, so that three read alike. */
const BAND_TILT_DB = 6;
const BAND_FALL_S = 0.2;
const MIN_HZ = 20;
const MAX_HZ = 20_000;

/** A page that was out of sight comes back to a reading let go, not frozen. */
const LONGEST_FRAME_S = 0.5;

const between = (value: number, least: number, most: number): number =>
  Math.max(least, Math.min(most, value));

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
      const kept = Math.exp(-seconds / FIELD_FALL_S);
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
        const level = (power[index] / count) * PLACES * 0.6;
        const now = between(1 + Math.log10(level + 1e-6) / DECADES, 0, 1);
        field[index] = Math.max(now, field[index] * kept);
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
      const kept = Math.exp(-seconds / BAND_FALL_S);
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
        bands[band] = Math.max(between(level, 0, 1), bands[band] * kept);
      });
      return bands.slice();
    },
  };
};

const startDimensionReader = (
  readSplits: () => IDimensionSplits,
): TDeviceReader => {
  const sides = createColumns(COLUMNS, COLUMN_MS, 0);
  const middles = createColumns(COLUMNS, COLUMN_MS, 0);
  // The correlation upside down, for a history that keeps the largest: what
  // matters of it between two columns is how low it went, which is what the
  // guard answers. At rest it is one, as the graph's own strip is: silence
  // has no correlation, and a nought there would read as a warning.
  const against = createColumns(COLUMNS, COLUMN_MS, -1);
  const field = createField();
  const bands = createBands();
  let before = 0;
  return (now, isPlaying): ReturnType<TDeviceReader> => {
    if (!isPlaying) {
      [sides, middles, against, field, bands].forEach(({ clear }) => clear());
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
    sides.add(now, Math.min(1, side));
    middles.add(now, Math.min(1, mid));
    against.add(now, -correlation);
    return {
      guard: between(readDspDimensionGuard(), 0, 1),
      correlation,
      field: field.read(pairs, seconds),
      bands: bands.read(readSplits(), seconds),
      sides: sides.read(),
      middles: middles.read(),
      agree: against.read().map((value) => -value),
    };
  };
};

export default startDimensionReader;
