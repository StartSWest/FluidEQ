/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type {
  IStripCurve,
  IStripReading,
  TStripReads,
} from '../common/waveStrip';
import { clamp01, resample } from './waveformFlatKit';

/**
 * WHAT A STRIP HEARS (`waveStrip.ts`): the spectrum's bands or the sound's
 * trace laid across it and eased once more, so bars of a real material rise at
 * once and come down smoothly, and the highest each has just been, held. The
 * song's own last moments run left at a steady pace while it plays, and what
 * drifts adds up here by how loud the music is, so silence brings all of it to
 * rest and the loop stops.
 */

/** The last moments are kept this often, in milliseconds. */
const SONG_STEP_MS = 40;
/** How far a beat stands out of what is around it. */
const SONG_CONTRAST = 2.4;
/** A peak stands this long, in drawn milliseconds, then falls at this share of the strip a second. */
const PEAK_HOLD_MS = 700;
const PEAK_FALL = 0.45;
/** A reading this close to where it goes has arrived. */
const ARRIVED = 0.002;

export interface IStripState {
  /** The eased readings, low notes first. */
  levels: number[];
  /** The highest each reading has just been: held, then let down slowly. */
  peaks: number[];
  /** How long each peak has been held, in milliseconds of drawing. */
  held: number[];
  /** The song's last moments, the newest last. */
  song: number[];
  /** How far the next moment has come, 0 to 1. */
  step: number;
  /** The whole strip's level, 0 to 1. */
  level: number;
  /** Seconds of full level so far: what drifts is read from it. */
  run: number;
  /** How much of the strip's length the song has gone by, for what is drawn on it. */
  passed: number;
}

export const createStripState = (): IStripState => ({
  levels: [],
  peaks: [],
  held: [],
  song: [],
  step: 0,
  level: 0,
  run: 0,
  passed: 0,
});

const share = (deltaMs: number, halfLifeMs: number) =>
  1 - 2 ** (-Math.max(0, deltaMs) / halfLifeMs);

/** One frame of the readings; true while something still moves. */
export const advanceStrip = (
  state: IStripState,
  reading: IStripReading,
  /** The spectrum's bands and the sound's trace, both eased by the wave, 0 to 1. */
  heard: { bands: readonly number[]; wave: readonly number[] },
  deltaMs: number,
): boolean => {
  const { detail } = reading;
  if (state.levels.length !== detail) {
    state.levels = new Array<number>(detail).fill(0);
    state.peaks = new Array<number>(detail).fill(0);
    state.held = new Array<number>(detail).fill(0);
  }
  const rise = share(deltaMs, reading.rise);
  const fall = share(deltaMs, reading.fall);
  let isMoving = false;
  let sum = 0;
  // The trace comes scaled to the pane whatever the volume is, so it is drawn
  // by how loud the music really is: a soft passage is a small wave.
  const loudest = Math.max(0, ...heard.bands);
  const given =
    reading.from === 'wave'
      ? heard.wave.map((sample) => Math.abs(sample) * loudest)
      : heard.bands;
  resample(given, detail).forEach((band, index) => {
    const gap = band - state.levels[index];
    if (Math.abs(gap) > ARRIVED) {
      state.levels[index] += gap * (gap > 0 ? rise : fall);
      isMoving = true;
    } else {
      state.levels[index] = band;
    }
    const level = state.levels[index];
    sum += level;
    if (level >= state.peaks[index]) {
      state.peaks[index] = level;
      state.held[index] = 0;
    } else {
      state.held[index] += deltaMs;
      if (state.held[index] > PEAK_HOLD_MS) {
        state.peaks[index] = Math.max(
          level,
          state.peaks[index] - (PEAK_FALL * deltaMs) / 1000,
        );
      }
      isMoving = true;
    }
  });
  state.level = sum / detail;
  if (state.level > ARRIVED) {
    state.run += (Math.min(deltaMs, 100) / 1000) * state.level;
  }
  if (reading.from !== 'song') {
    return isMoving;
  }
  const count = Math.ceil((reading.seconds * 1000) / SONG_STEP_MS) + 3;
  if (state.song.length !== count) {
    state.song = new Array<number>(count).fill(0);
  }
  if (deltaMs > 0) {
    // A song's wave is drawn by its loudness as an ear takes it, not in
    // decibels: in decibels a beat and what is between two are one long slab.
    const moment = clamp01(1.3 * loudest ** SONG_CONTRAST);
    state.step += deltaMs / SONG_STEP_MS;
    state.passed += deltaMs / (SONG_STEP_MS * (count - 3));
    const passed = Math.min(count, Math.floor(state.step));
    state.step -= Math.floor(state.step);
    for (let kept = 0; kept < passed; kept += 1) {
      state.song.shift();
      state.song.push(moment);
    }
  }
  return isMoving || state.song.some((loudness) => loudness > ARRIVED);
};

/**
 * A smooth line through evenly spaced readings (Catmull-Rom): it passes
 * through every one of them, so a peak is drawn as high as it was read.
 */
const smoothAt = (values: readonly number[], place: number) => {
  const last = values.length - 1;
  const at = Math.max(0, Math.min(last, place));
  const index = Math.floor(at);
  const t = at - index;
  const read = (k: number) => values[Math.max(0, Math.min(last, k))] ?? 0;
  const before = read(index - 1);
  const from = read(index);
  const to = read(index + 1);
  const after = read(index + 2);
  return clamp01(
    from +
      0.5 *
        t *
        (to -
          before +
          t *
            (2 * before -
              5 * from +
              4 * to -
              after +
              t * (3 * (from - to) + after - before))),
  );
};

/** The strip's reading at `x` units of a strip `width` units wide, 0 to 1. */
export type TStripLevel = (x: number) => number;

export const stripLevel = (
  state: IStripState,
  reading: IStripReading,
  width: number,
  reads: TStripReads,
): TStripLevel => {
  const { taper, from, inset } = reading;
  const closing = (x: number) => {
    if (taper <= 0) {
      return 1;
    }
    const t = clamp01((Math.min(x, width - x) - inset) / taper);
    return t * t * (3 - 2 * t);
  };
  if (from === 'song') {
    const moments = state.song.length;
    return (x) =>
      closing(x) *
      smoothAt(state.song, (x / width) * (moments - 3) + state.step);
  }
  const values = reads === 'peak' ? state.peaks : state.levels;
  // Each reading stands in the middle of the stretch of notes it covers.
  return (x) =>
    closing(x) * smoothAt(values, (x / width) * values.length - 0.5);
};

const TURN = Math.PI * 2;

/** A curve's height at `x`, in the strip's units from its top. */
export const curveAt = (
  curve: IStripCurve,
  level: TStripLevel,
  state: IStripState,
  width: number,
): ((x: number) => number) => {
  const { y, reach, sag, start, drift } = curve;
  switch (curve.form) {
    case 'crest':
      return (x) => y - reach * level(x);
    case 'swing': {
      // A swing drawn on the song goes by with it.
      const gone = state.run * drift - state.passed * width;
      const phase = (start - gone / curve.length) * TURN;
      return (x) =>
        y -
        (sag + reach * level(x)) * Math.sin((x / curve.length) * TURN + phase);
    }
    default:
      return () => y;
  }
};
