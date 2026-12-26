/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createRealTransform } from 'common/realTransform';

/**
 * What a reader of the live sound asks of an `AnalyserNode`, and no more, so
 * the same reader (`liveFrameReader.ts`) reads the browser's nodes on the
 * page and samples handed to it in a worker, where there are none.
 */
export interface ISoundAnalyser {
  readonly fftSize: number;
  readonly frequencyBinCount: number;
  smoothingTimeConstant: number;
  readonly context: {
    readonly sampleRate: number;
    readonly currentTime: number;
  };
  getFloatFrequencyData: (target: Float32Array<ArrayBuffer>) => void;
  getFloatTimeDomainData: (target: Float32Array<ArrayBuffer>) => void;
}

/** The newest samples of one signal, kept in a ring. */
export interface ISampleRing {
  /** `count` samples of `block`, every `stride`th from `first`. */
  push: (
    block: Float32Array,
    first: number,
    stride: number,
    count: number,
  ) => void;
  /** Its last `target.length` samples, oldest first. */
  read: (target: Float32Array | Float64Array) => void;
  /** How many samples it has been given: a new count is new sound. */
  heard: () => number;
}

export const createSampleRing = (size: number): ISampleRing => {
  const samples = new Float32Array(size);
  let heard = 0;
  return {
    push: (block, first, stride, count) => {
      for (let index = 0; index < count; index += 1) {
        samples[(heard + index) % size] = block[first + index * stride];
      }
      heard += count;
    },
    read: (target) => {
      const start = (((heard - target.length) % size) + size) % size;
      const whole = Math.min(target.length, size - start);
      target.set(samples.subarray(start, start + whole));
      target.set(samples.subarray(0, target.length - whole), whole);
    },
    heard: () => heard,
  };
};

/**
 * An `AnalyserNode` over a ring: Web Audio's own rule for it, step by step
 * (the specification's "Blackman window", "smoothing over time" and "decibels"),
 * so a graph read here is the graph read there. The browser measures in
 * single precision and this in double: they part under -130 dB, fifty
 * decibels below anything drawn.
 */
export const createSampleAnalyser = (
  ring: ISampleRing,
  fftSize: number,
  context: ISoundAnalyser['context'],
  smoothing = 0,
): ISoundAnalyser => {
  const bins = fftSize / 2;
  // Made at the first spectrum asked for: a meter's analyser never does.
  let spectrum:
    | {
        window: Float64Array;
        transform: ReturnType<typeof createRealTransform>;
        magnitudes: Float64Array;
        smoothed: Float64Array;
        readAt: number | undefined;
      }
    | undefined;
  const spectrumOf = () => {
    if (!spectrum) {
      const window = new Float64Array(fftSize);
      for (let n = 0; n < fftSize; n += 1) {
        const phase = (2 * Math.PI * n) / fftSize;
        window[n] = 0.42 - 0.5 * Math.cos(phase) + 0.08 * Math.cos(2 * phase);
      }
      spectrum = {
        window,
        transform: createRealTransform(fftSize),
        magnitudes: new Float64Array(bins),
        smoothed: new Float64Array(bins),
        readAt: undefined,
      };
    }
    return spectrum;
  };
  const analyser: ISoundAnalyser = {
    fftSize,
    frequencyBinCount: bins,
    smoothingTimeConstant: smoothing,
    context,
    getFloatTimeDomainData: (target) => ring.read(target),
    getFloatFrequencyData: (target) => {
      const own = spectrumOf();
      const { window, transform, magnitudes, smoothed } = own;
      // Asked again with nothing new heard, an analyser answers the same:
      // averaged once more, the picture would settle by being looked at.
      if (own.readAt !== ring.heard()) {
        own.readAt = ring.heard();
        ring.read(transform.input);
        for (let n = 0; n < fftSize; n += 1) {
          transform.input[n] *= window[n];
        }
        transform.run(magnitudes);
        const kept = Math.min(1, Math.max(0, analyser.smoothingTimeConstant));
        for (let bin = 0; bin < bins; bin += 1) {
          smoothed[bin] =
            kept * smoothed[bin] + ((1 - kept) * magnitudes[bin]) / fftSize;
        }
      }
      const count = Math.min(target.length, bins);
      for (let bin = 0; bin < count; bin += 1) {
        target[bin] = 20 * Math.log10(smoothed[bin]);
      }
    },
  };
  return analyser;
};
