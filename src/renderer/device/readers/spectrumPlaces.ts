/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createMeterFall } from '../../dsp/steadyReading';
import { readDspAnalyser, readDspSampleRate } from '../../dsp/store';
import { createEase } from './easing';

/**
 * A stage's spectrum at thirty-six places even in octaves, each the loudest
 * bin there, up with the sound and down at a steady fall, both eased: what
 * the Denoise's and the Mic cleaner's devices draw their bars by.
 */

const MIN_HZ = 20;
const MAX_HZ = 20_000;
export const PLACES = 36;
const hzAt = (place: number): number =>
  MIN_HZ * (MAX_HZ / MIN_HZ) ** (place / PLACES);
/** The middle of each place. */
export const HZ: readonly number[] = Array.from({ length: PLACES }, (_, at) =>
  hzAt(at + 0.5),
);

export const SILENT_DB = -120;
/** Every picture begins here: a rise out of silence does too. */
const FAINTEST_DB = -90;
const FALL_DB_PER_SECOND = 40;
const LEVEL_S = 0.09;
const BINS_UNKNOWN = 1024;

export const createPlaces = (
  stage: Parameters<typeof readDspAnalyser>[0],
  faintestDb = FAINTEST_DB,
) => {
  const falls = HZ.map(() => createMeterFall(FALL_DB_PER_SECOND));
  const eases = HZ.map(() => createEase(LEVEL_S));
  const level = new Float32Array(PLACES).fill(SILENT_DB);
  let bins = new Float32Array(0);
  return {
    /** Where each place stands now; written again by the next `read`. */
    level,
    /** How many bins the spectrum has, on which a floor's scale stands. */
    count: () => bins.length || BINS_UNKNOWN,
    clear: () => {
      level.fill(SILENT_DB);
      [...falls, ...eases].forEach((each) => each.reset());
    },
    /** Reads this frame's spectrum; whether there was one to read. */
    read: (now: number, elapsed: number): boolean => {
      const analyser = readDspAnalyser(stage);
      if (!analyser) {
        return false;
      }
      const count = analyser.frequencyBinCount;
      if (bins.length !== count) {
        bins = new Float32Array(count);
      }
      analyser.getFloatFrequencyData(bins);
      const binHz = readDspSampleRate() / 2 / count;
      HZ.forEach((hz, at) => {
        // In the bass a place is narrower than a bin: then the nearest one.
        const nearest = Math.round(hz / binHz);
        const first = Math.min(nearest, Math.ceil(hzAt(at) / binHz));
        const last = Math.max(nearest, Math.floor(hzAt(at + 1) / binHz));
        let loudest = faintestDb;
        for (let bin = first; bin <= Math.min(last, count - 1); bin += 1) {
          // Not `Math.max`: a bin that is no number is left out.
          loudest = bins[bin] > loudest ? bins[bin] : loudest;
        }
        level[at] = eases[at].step(falls[at].step(now, loudest), elapsed);
      });
      return true;
    },
  };
};
