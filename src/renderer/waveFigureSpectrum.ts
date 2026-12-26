/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fftInPlace from 'common/dsp/fft';

/**
 * The bands the title bar's figures are drawn from (`waveFigureReading.ts`),
 * out of the newest samples. Apart from the drawing, because the thread that
 * reads the capture for the window measures them too
 * (`graph/listening/soundListener.ts`).
 *
 * They run where music is, 30 Hz to 17 kHz. The older forms' first sixth is
 * under 20 Hz and stood dead with everything playing.
 */
export const FIGURE_BANDS = 160;
const LOW_HZ = 30;
const HIGH_HZ = 17_000;
/** Music falls about this much an octave; without it the treble lies flat. */
const TILT_DB_PER_OCTAVE = 3;

/**
 * The newest samples a spectrum is taken over, in seconds, rounded up to a
 * power of two: 4096 at 48 kHz. The capture hands over 2048, whose 23 Hz bins
 * drew the whole bass as one flat step, so the reading keeps its own.
 */
const WINDOW_S = 0.06;
export const figureWindow = (sampleRate: number) =>
  2 ** Math.ceil(Math.log2(sampleRate * WINDOW_S));

const BAND_HZ = Float64Array.from(
  { length: FIGURE_BANDS },
  (_, band) => LOW_HZ * (HIGH_HZ / LOW_HZ) ** (band / (FIGURE_BANDS - 1)),
);
const HALF_BAND = (HIGH_HZ / LOW_HZ) ** (0.5 / (FIGURE_BANDS - 1));

/** The frequency each band stands for. */
export const figureBandHz = (band: number) => BAND_HZ[band];

export interface IFigureSpectrum {
  /**
   * Each band in decibels, both channels together, from the newest
   * `figureWindow` samples of each. The same array every time.
   */
  read: (
    left: Float32Array,
    right: Float32Array,
    sampleRate: number,
  ) => Float32Array;
}

export const createFigureSpectrum = (): IFigureSpectrum => {
  const bands = new Float32Array(FIGURE_BANDS);
  let real = new Float64Array(0);
  let imaginary = new Float64Array(0);
  let shape = new Float64Array(0);
  return {
    read: (left, right, sampleRate) => {
      const size = left.length;
      if (real.length !== size) {
        real = new Float64Array(size);
        imaginary = new Float64Array(size);
        shape = Float64Array.from(
          { length: size },
          (_, at) =>
            0.42 -
            0.5 * Math.cos((2 * Math.PI * at) / size) +
            0.08 * Math.cos((4 * Math.PI * at) / size),
        );
      }
      // The two channels as one complex signal: one transform for both, and
      // opposite polarities cannot cancel as they would in a sum.
      for (let at = 0; at < size; at += 1) {
        real[at] = left[at] * shape[at];
        imaginary[at] = right[at] * shape[at];
      }
      fftInPlace(real, imaginary, false);
      const powerAt = (bin: number) => {
        const other = size - bin;
        return (
          (real[bin] ** 2 +
            imaginary[bin] ** 2 +
            real[other] ** 2 +
            imaginary[other] ** 2) /
          (size * size * 0.25)
        );
      };
      const binHz = sampleRate / size;
      const lastBin = size / 2 - 1;
      for (let band = 0; band < FIGURE_BANDS; band += 1) {
        const hz = BAND_HZ[band];
        const from = hz / HALF_BAND / binHz;
        const to = (hz * HALF_BAND) / binHz;
        let power = 0;
        if (to - from < 1) {
          const bin = Math.min(
            lastBin - 1,
            Math.max(1, Math.floor(hz / binHz)),
          );
          const share = Math.min(1, Math.max(0, hz / binHz - bin));
          power = powerAt(bin) * (1 - share) + powerAt(bin + 1) * share;
        } else {
          const end = Math.min(lastBin, Math.ceil(to));
          for (let bin = Math.floor(from); bin <= end; bin += 1) {
            power = Math.max(power, powerAt(bin));
          }
        }
        bands[band] =
          10 * Math.log10(power + 1e-12) +
          TILT_DB_PER_OCTAVE * Math.log2(hz / 1000);
      }
      return bands;
    },
  };
};
