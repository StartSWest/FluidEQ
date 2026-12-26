/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The magnitudes of a real signal's spectrum, for a reader that wants them
 * a hundred times a second.
 *
 * `dsp/fft.ts` transforms complex numbers, and handed a signal it carries half a
 * window of zeros through every step. Here the signal is folded into a
 * complex one half as long - its even samples and its odd ones - and parted
 * again at the end, with the turns and the order of the bins worked out once
 * for the size, so 16384 samples take half the time.
 */
/* eslint-disable no-bitwise -- the order of the bins is their indices with the bits reversed, as in `dsp/fft.ts`. */

export interface IRealTransform {
  size: number;
  /** The samples to transform, written by the caller and used up by `run`. */
  input: Float64Array;
  /** |X| of the first `size / 2` bins, written into `out`, unscaled. */
  run: (out: Float64Array) => void;
}

/** `size` is a power of two, four at least. */
export const createRealTransform = (size: number): IRealTransform => {
  const half = size / 2;
  const input = new Float64Array(size);
  const real = new Float64Array(half);
  const imaginary = new Float64Array(half);
  // e^(-2πi k / size): every other one turns the half-length transform, and
  // all of them part its two signals.
  const turnReal = new Float64Array(half);
  const turnImaginary = new Float64Array(half);
  for (let k = 0; k < half; k += 1) {
    const angle = (-2 * Math.PI * k) / size;
    turnReal[k] = Math.cos(angle);
    turnImaginary[k] = Math.sin(angle);
  }
  const place = new Uint32Array(half);
  for (let index = 1; index < half; index += 1) {
    place[index] = (place[index >> 1] >> 1) | (index & 1 ? half >> 1 : 0);
  }
  return {
    size,
    input,
    run: (out) => {
      for (let index = 0; index < half; index += 1) {
        const at = place[index];
        real[index] = input[at * 2];
        imaginary[index] = input[at * 2 + 1];
      }
      for (let length = 2; length <= half; length <<= 1) {
        const middle = length >> 1;
        const stride = size / length;
        for (let first = 0; first < half; first += length) {
          for (let k = 0; k < middle; k += 1) {
            const top = first + k;
            const bottom = top + middle;
            const wr = turnReal[k * stride];
            const wi = turnImaginary[k * stride];
            const br = real[bottom] * wr - imaginary[bottom] * wi;
            const bi = real[bottom] * wi + imaginary[bottom] * wr;
            real[bottom] = real[top] - br;
            imaginary[bottom] = imaginary[top] - bi;
            real[top] += br;
            imaginary[top] += bi;
          }
        }
      }
      // Bin 0 holds only what does not alternate; the highest, which an
      // analyser leaves out as well, is folded into the same number.
      out[0] = Math.abs(real[0] + imaginary[0]);
      for (let k = 1; k < half; k += 1) {
        const mirror = half - k;
        const evenReal = (real[k] + real[mirror]) / 2;
        const evenImaginary = (imaginary[k] - imaginary[mirror]) / 2;
        const oddReal = (imaginary[k] + imaginary[mirror]) / 2;
        const oddImaginary = (real[mirror] - real[k]) / 2;
        const re =
          evenReal + oddReal * turnReal[k] - oddImaginary * turnImaginary[k];
        const im =
          evenImaginary +
          oddReal * turnImaginary[k] +
          oddImaginary * turnReal[k];
        out[k] = Math.sqrt(re * re + im * im);
      }
    },
  };
};
