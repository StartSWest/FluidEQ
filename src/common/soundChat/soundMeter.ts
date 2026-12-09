/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import fftInPlace from '../dsp/fft';
import { SOUND_BAND_HZ, type ISoundFigures } from './soundChat';

/**
 * What the sound chat's assistant is told about a stretch of music: how loud
 * (ITU-R BS.1770-4, gated), its loudest three seconds, its true peak, how far
 * its loudness ranges (EBU Tech 3342), how wide it is and its long-term
 * spectrum in third octaves. Fed in pieces of any length, so a whole song is
 * measured without ever being held.
 *
 * Numbers only leave here. The audio itself never reaches the assistant.
 */

interface IBiquad {
  b0: number;
  b1: number;
  b2: number;
  a1: number;
  a2: number;
}

/** BS.1770's two K-weighting filters, designed for the rate in hand. */
const kWeighting = (rate: number): [IBiquad, IBiquad] => {
  const shelfK = Math.tan((Math.PI * 1681.974450955533) / rate);
  const vh = 10 ** (3.999843853973347 / 20);
  const vb = vh ** 0.4996667741545416;
  const shelfQ = 0.7071752369554196;
  const shelfA0 = 1 + shelfK / shelfQ + shelfK * shelfK;
  const passK = Math.tan((Math.PI * 38.13547087602444) / rate);
  const passQ = 0.5003270373238773;
  const passA0 = 1 + passK / passQ + passK * passK;
  return [
    {
      b0: (vh + (vb * shelfK) / shelfQ + shelfK * shelfK) / shelfA0,
      b1: (2 * (shelfK * shelfK - vh)) / shelfA0,
      b2: (vh - (vb * shelfK) / shelfQ + shelfK * shelfK) / shelfA0,
      a1: (2 * (shelfK * shelfK - 1)) / shelfA0,
      a2: (1 - shelfK / shelfQ + shelfK * shelfK) / shelfA0,
    },
    {
      b0: 1,
      b1: -2,
      b2: 1,
      a1: (2 * (passK * passK - 1)) / passA0,
      a2: (1 - passK / passQ + passK * passK) / passA0,
    },
  ];
};

/**
 * One sample through a filter whose last two inputs and last two outputs
 * are the four words of `state` from `at`.
 */
const filtered = (
  filter: IBiquad,
  state: Float64Array,
  at: number,
  input: number,
): number => {
  const kept = state;
  const output =
    filter.b0 * input +
    filter.b1 * kept[at] +
    filter.b2 * kept[at + 1] -
    filter.a1 * kept[at + 2] -
    filter.a2 * kept[at + 3];
  kept[at + 1] = kept[at];
  kept[at] = input;
  kept[at + 3] = kept[at + 2];
  kept[at + 2] = output;
  return output;
};

const FFT_SIZE = 8192;
/** Taps each side of a sample in the true-peak interpolator's phases. */
const PEAK_REACH = 8;
const PEAK_PHASES = 4;

/** The three in-between phases of a Hann-windowed sinc, four times over. */
const peakPhases = (): Float64Array[] =>
  [1, 2, 3].map((phase) => {
    const taps = new Float64Array(PEAK_REACH * 2);
    for (let tap = 0; tap < taps.length; tap += 1) {
      const at = tap - PEAK_REACH + 1 - phase / PEAK_PHASES;
      const window = 0.5 + 0.5 * Math.cos((Math.PI * at) / (PEAK_REACH + 0.5));
      taps[tap] = (Math.sin(Math.PI * at) / (Math.PI * at)) * window;
    }
    return taps;
  });

const db = (power: number): number => 10 * Math.log10(Math.max(power, 1e-12));

const loudnessOf = (meanSquare: number): number => -0.691 + db(meanSquare);

/** Gated loudness over blocks' mean squares: an absolute gate, then a relative one. */
const gated = (
  blocks: readonly number[],
  relativeLu: number,
): number[] | undefined => {
  const heard = blocks.filter((block) => loudnessOf(block) > -70);
  if (heard.length === 0) {
    return undefined;
  }
  const mean = heard.reduce((sum, block) => sum + block, 0) / heard.length;
  const gate = loudnessOf(mean) + relativeLu;
  const kept = heard.filter((block) => loudnessOf(block) > gate);
  return kept.length > 0 ? kept : undefined;
};

export const createSoundMeter = (rate: number, channelCount: number) => {
  const channels = Math.max(1, Math.min(2, channelCount));
  const [shelf, pass] = kWeighting(rate);
  // Each channel's two filters, as their last two inputs and outputs.
  const state = Array.from({ length: channels }, () => new Float64Array(8));
  const hop = Math.round(rate / 10);
  let hopFilled = 0;
  let hopEnergy = 0;
  /** Each tenth of a second's K-weighted mean square, channels summed. */
  const hops: number[] = [];

  const phases = peakPhases();
  const history = Array.from(
    { length: channels },
    () => new Float32Array(PEAK_REACH * 2),
  );
  let historyAt = 0;
  let peak = 0;

  const frame = new Float64Array(FFT_SIZE);
  let frameFilled = 0;
  const power = new Float64Array(FFT_SIZE / 2);
  let frames = 0;
  const hann = Float64Array.from(
    { length: FFT_SIZE },
    (_, index) => 0.5 - 0.5 * Math.cos((2 * Math.PI * index) / FFT_SIZE),
  );
  const real = new Float64Array(FFT_SIZE);
  const imaginary = new Float64Array(FFT_SIZE);

  let mid = 0;
  let side = 0;
  let total = 0;

  const transform = () => {
    for (let index = 0; index < FFT_SIZE; index += 1) {
      real[index] = frame[index] * hann[index];
      imaginary[index] = 0;
    }
    fftInPlace(real, imaginary, false);
    for (let bin = 0; bin < power.length; bin += 1) {
      power[bin] += real[bin] * real[bin] + imaginary[bin] * imaginary[bin];
    }
    frames += 1;
  };

  return {
    /** More of the sound, one array a channel, all the same length. */
    push: (input: readonly Float32Array[]) => {
      const length = input[0]?.length ?? 0;
      for (let at = 0; at < length; at += 1) {
        let energy = 0;
        let sum = 0;
        for (let channel = 0; channel < channels; channel += 1) {
          const sample = (input[channel] ?? input[0])[at];
          sum += sample;
          const s = state[channel];
          const weighted = filtered(pass, s, 4, filtered(shelf, s, 0, sample));
          energy += weighted * weighted;

          const past = history[channel];
          past[historyAt] = sample;
          const magnitude = Math.abs(sample);
          if (magnitude > peak) {
            peak = magnitude;
          }
          // Between samples a wave stands higher than either. The phases
          // read the stretch between the two samples in the middle of the
          // history, so those two say whether it is worth the work: only
          // beside a sample already close to the peak can one be.
          const around = Math.max(
            Math.abs(past[(historyAt + PEAK_REACH) % past.length]),
            Math.abs(past[(historyAt + PEAK_REACH + 1) % past.length]),
          );
          if (around > peak * 0.5) {
            for (let phase = 0; phase < phases.length; phase += 1) {
              const taps = phases[phase];
              let between = 0;
              for (let tap = 0; tap < taps.length; tap += 1) {
                between +=
                  taps[tap] * past[(historyAt + 1 + tap) % past.length];
              }
              if (Math.abs(between) > peak) {
                peak = Math.abs(between);
              }
            }
          }
        }
        historyAt = (historyAt + 1) % (PEAK_REACH * 2);

        const left = input[0][at];
        const right = (input[1] ?? input[0])[at];
        mid += ((left + right) / 2) ** 2;
        side += ((left - right) / 2) ** 2;

        hopEnergy += energy;
        hopFilled += 1;
        if (hopFilled === hop) {
          hops.push(hopEnergy / hop);
          hopFilled = 0;
          hopEnergy = 0;
        }

        frame[frameFilled] = sum / channels;
        frameFilled += 1;
        if (frameFilled === FFT_SIZE) {
          transform();
          frameFilled = 0;
        }
      }
      total += length;
    },

    figures: (): ISoundFigures => {
      // A full-scale sine reads 0 dB in the band that holds it: a Hann
      // window leaves three thirty-seconds of N squared as its power.
      const unit = (3 * FFT_SIZE * FFT_SIZE) / 32;
      const binHz = rate / FFT_SIZE;
      const spectrumDb = SOUND_BAND_HZ.map((centre) => {
        const from = Math.max(1, Math.floor(centre / 2 ** (1 / 6) / binHz));
        const to = Math.min(
          power.length - 1,
          Math.ceil((centre * 2 ** (1 / 6)) / binHz),
        );
        let sum = 0;
        for (let bin = from; bin <= to; bin += 1) {
          sum += power[bin];
        }
        const value = frames > 0 ? db(sum / frames / unit) : -120;
        return Math.round(Math.max(-120, value) * 10) / 10;
      });

      const windows = (length: number): number[] => {
        const out: number[] = [];
        for (let at = 0; at + length <= hops.length; at += 1) {
          let sum = 0;
          for (let index = 0; index < length; index += 1) {
            sum += hops[at + index];
          }
          out.push(sum / length);
        }
        return out;
      };
      const momentary = gated(windows(4), -10);
      const shortTerm = windows(30);
      const ranged = gated(shortTerm, -20)
        ?.map(loudnessOf)
        .sort((a, b) => a - b);
      const round = (value: number) => Math.round(value * 10) / 10;
      const integrated = momentary
        ? loudnessOf(
            momentary.reduce((sum, block) => sum + block, 0) / momentary.length,
          )
        : undefined;
      const truePeak = peak > 0 ? 20 * Math.log10(peak) : undefined;
      return {
        seconds: round(total / rate),
        spectrumDb,
        ...(integrated === undefined
          ? {}
          : { integratedLufs: round(integrated) }),
        ...(shortTerm.length > 0
          ? {
              maxShortTermLufs: round(loudnessOf(Math.max(...shortTerm))),
            }
          : {}),
        ...(truePeak === undefined ? {} : { truePeakDbtp: round(truePeak) }),
        ...(truePeak === undefined || integrated === undefined
          ? {}
          : { crestDb: round(truePeak - integrated) }),
        ...(ranged && ranged.length > 1
          ? {
              rangeLu: round(
                ranged[Math.floor((ranged.length - 1) * 0.95)] -
                  ranged[Math.floor((ranged.length - 1) * 0.1)],
              ),
            }
          : {}),
        ...(channels === 2 && mid > 0 ? { sideDb: round(db(side / mid)) } : {}),
      };
    },
  };
};

export type TSoundMeter = ReturnType<typeof createSoundMeter>;
