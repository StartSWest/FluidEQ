/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  readDspAnalyser,
  readDspExciterBands,
  readDspExciterOrganic,
  readDspSampleRate,
} from '../../dsp/store';
import type { TDeviceReader } from '../deviceDesk';

/**
 * The Exciter's readings for a device: how hard each band and Organic work,
 * eased as `DspExciterGraph.tsx` eases them, and the spectrum they work on.
 */

/** The graph's own easing, a frame at a time: quick to arrive, slow to leave. */
const RISE = 0.3;
const FALL = 0.1;
const FRAME_MS = 1000 / 60;
/** A page that was out of sight comes back to a reading let go. */
const MOST_FRAMES = 30;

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
  let bins = new Float32Array(0);
  return (): Float32Array | undefined => {
    const analyser = readDspAnalyser('exciter');
    if (!analyser) {
      return undefined;
    }
    const count = analyser.frequencyBinCount;
    if (bins.length !== count) {
      bins = new Float32Array(count);
    }
    analyser.getFloatFrequencyData(bins);
    const binHz = readDspSampleRate() / 2 / count;
    return Float32Array.from({ length: PLACES }, (_, place) => {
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
    });
  };
};

const startExciterReader = (): TDeviceReader => {
  const readSpectrum = createSpectrum();
  const shown = { low: 0, mid: 0, high: 0, organic: 0 };
  let before = 0;
  const ease = (group: keyof typeof shown, target: number, frames: number) => {
    const now = shown[group];
    const goal = between(Number.isFinite(target) ? target : 0, 0, 1);
    const left = (1 - (goal > now ? RISE : FALL)) ** frames;
    shown[group] = goal + (now - goal) * left;
  };
  return (now, isPlaying): ReturnType<TDeviceReader> => {
    const frames =
      before > 0 ? Math.min(MOST_FRAMES, (now - before) / FRAME_MS) : 1;
    before = now;
    const [low = 0, mid = 0, high = 0] = isPlaying ? readDspExciterBands() : [];
    ease('low', low, frames);
    ease('mid', mid, frames);
    ease('high', high, frames);
    ease('organic', isPlaying ? readDspExciterOrganic() : 0, frames);
    const spectrum = isPlaying ? readSpectrum() : undefined;
    return spectrum ? { ...shown, spectrum } : { ...shown };
  };
};

export default startExciterReader;
