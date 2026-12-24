/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createMeterFall } from '../../dsp/steadyReading';
import {
  readDspAnalyser,
  readDspExciterBands,
  readDspExciterOrganic,
  readDspSampleRate,
} from '../../dsp/store';
import type { TDeviceReader } from '../deviceDesk';

/**
 * The Exciter's readings for a device: how hard each band and Organic work,
 * and the spectrum they work on. All of it is light, needles and bars, never a
 * figure, and all of it is steady (Ivan, 2026-12-23: "all needs to be smooth
 * no super fast or glitchy"): up with the sound, down at an even rate, so that
 * what lies between two beats sinks and does not shake.
 */

/** Half a second from full to half: the harmonics' light is drawn in decibels. */
const WORK_FALL_DB_PER_SECOND = 12;
/** The level meters' own (`DspNormalizerReadouts.tsx`). */
const SPECTRUM_FALL_DB_PER_SECOND = 26;
/** A beat's light swells over a few frames; in a single one it is a flash. */
const RISE_MS = 50;
/** A window that was away is not one long step. */
const LONGEST_FRAME_MS = 100;
/** A thousandth of full: nothing, for a light. */
const NO_WORK = 0.001;

/** The hearing range in even steps of pitch, from 20 Hz to 20 kHz. */
const PLACES = 96;
const MIN_HZ = 20;
const DECADES = 3;
const SILENT_DB = -120;

const hertzAt = (place: number): number =>
  MIN_HZ * 10 ** ((DECADES * place) / PLACES);

const between = (value: number, least: number, most: number): number =>
  Math.max(least, Math.min(most, value));

const levelOf = (db: number | undefined): number =>
  db !== undefined && Number.isFinite(db) ? Math.max(SILENT_DB, db) : SILENT_DB;

/**
 * The spectrum at those places. At the low end one bin covers several of them,
 * so there a place is read between two bins; at the high end one place covers
 * many bins, and a lone partial must not fall between two readings, so there
 * it is the loudest of them.
 */
const createSpectrum = () => {
  const falls = Array.from({ length: PLACES }, () =>
    createMeterFall(SPECTRUM_FALL_DB_PER_SECOND),
  );
  let bins = new Float32Array(0);
  return (now: number, isPlaying: boolean): Float32Array => {
    // A stopped engine leaves its last spectrum standing: it is let go here.
    const analyser = isPlaying ? readDspAnalyser('exciter') : undefined;
    if (!analyser) {
      return Float32Array.from(falls, (fall) => fall.step(now, SILENT_DB));
    }
    const count = analyser.frequencyBinCount;
    if (bins.length !== count) {
      bins = new Float32Array(count);
    }
    analyser.getFloatFrequencyData(bins);
    const binHz = readDspSampleRate() / 2 / count;
    const levelAt = (place: number): number => {
      const first = Math.ceil(hertzAt(place) / binHz);
      const last = Math.min(count - 1, Math.floor(hertzAt(place + 1) / binHz));
      if (last <= first) {
        const at = between(hertzAt(place + 0.5) / binHz, 0, count - 1);
        const below = Math.floor(at);
        const low = levelOf(bins[below]);
        return low + (levelOf(bins[below + 1] ?? low) - low) * (at - below);
      }
      let loudest = SILENT_DB;
      for (let bin = first; bin <= last; bin += 1) {
        loudest = Math.max(loudest, levelOf(bins[bin]));
      }
      return loudest;
    };
    return Float32Array.from(falls, (fall, place) =>
      fall.step(now, levelAt(place)),
    );
  };
};

/** How hard one group works, 0 to 1, as its light shows it. */
const createWork = () => {
  const fall = createMeterFall(WORK_FALL_DB_PER_SECOND);
  let shown = 0;
  let before: number | undefined;
  return (now: number, work: number): number => {
    const level = between(Number.isFinite(work) ? work : 0, NO_WORK, 1);
    const held = 10 ** (fall.step(now, 20 * Math.log10(level)) / 20);
    const elapsed =
      before === undefined ? 0 : Math.min(LONGEST_FRAME_MS, now - before);
    before = now;
    shown =
      held > shown
        ? held + (shown - held) * Math.exp(-elapsed / RISE_MS)
        : held;
    return shown > NO_WORK ? shown : 0;
  };
};

const startExciterReader = (): TDeviceReader => {
  const readSpectrum = createSpectrum();
  const works = {
    low: createWork(),
    mid: createWork(),
    high: createWork(),
    organic: createWork(),
  };
  return (now, isPlaying) => {
    const [low = 0, mid = 0, high = 0] = isPlaying ? readDspExciterBands() : [];
    return {
      low: works.low(now, low),
      mid: works.mid(now, mid),
      high: works.high(now, high),
      organic: works.organic(now, isPlaying ? readDspExciterOrganic() : 0),
      spectrum: readSpectrum(now, isPlaying),
    };
  };
};

export default startExciterReader;
