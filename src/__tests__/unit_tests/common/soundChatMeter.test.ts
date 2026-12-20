/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The figures the sound chat's assistant is told, against sounds whose
 * figures are known before they are measured: a number it quotes to a member
 * is only worth quoting if the meter is right.
 */
import { DSP_DEFAULTS } from 'common/dsp/chain';
import { FilterTypeEnum } from 'common/constants';
import { SOUND_BAND_HZ } from 'common/soundChat/soundChat';
import createCurvePlayer from 'common/soundChat/soundCurve';
import { createSoundMeter } from 'common/soundChat/soundMeter';

const RATE = 48_000;

const sine = (hz: number, seconds: number, amplitude = 1, phase = 0) =>
  Float32Array.from(
    { length: RATE * seconds },
    (_, index) =>
      amplitude * Math.sin((2 * Math.PI * hz * index) / RATE + phase),
  );

const measured = (left: Float32Array, right: Float32Array, piece = 7001) => {
  const meter = createSoundMeter(RATE, 2);
  // In uneven pieces, as a render hands them over.
  for (let at = 0; at < left.length; at += piece) {
    meter.push([left.subarray(at, at + piece), right.subarray(at, at + piece)]);
  }
  return meter.figures();
};

describe('loudness', () => {
  it('reads a full-scale 997 Hz tone in one channel as -3.0 LUFS', () => {
    // BS.1770's own reference point.
    const tone = sine(997, 8);
    const figures = measured(tone, new Float32Array(tone.length));
    expect(figures.integratedLufs).toBeCloseTo(-3, 1);
  });

  it('reads the same tone in both channels 3 LU louder', () => {
    const tone = sine(997, 8);
    expect(measured(tone, tone).integratedLufs).toBeCloseTo(0, 1);
  });

  it('follows the level: 20 dB quieter reads 20 LU lower', () => {
    const tone = sine(997, 8, 0.1);
    expect(measured(tone, tone).integratedLufs).toBeCloseTo(-20, 1);
  });

  it('is the same however the sound is cut into pieces', () => {
    const tone = sine(440, 6, 0.5);
    expect(measured(tone, tone, 311)).toEqual(measured(tone, tone, 48_000));
  });

  it('tells no loudness of silence', () => {
    const silence = new Float32Array(RATE * 4);
    expect(measured(silence, silence).integratedLufs).toBeUndefined();
  });
});

describe('true peak', () => {
  it('finds the peak between the samples', () => {
    // A quarter of the rate, 45 degrees off: every sample is 0.707, and the
    // wave between them reaches 1.
    const tone = sine(RATE / 4, 4, 1, Math.PI / 4);
    const highest = tone.reduce((most, value) => Math.max(most, value), 0);
    expect(20 * Math.log10(highest)).toBeCloseTo(-3.01, 1);
    const figures = measured(tone, tone);
    expect(figures.truePeakDbtp).toBeGreaterThan(-0.3);
    expect(figures.truePeakDbtp).toBeLessThan(0.3);
  });

  it('reads a tone whose samples reach its peak as that peak', () => {
    const tone = sine(1000, 4, 0.5);
    expect(measured(tone, tone).truePeakDbtp).toBeCloseTo(-6, 0);
  });
});

describe('spectrum', () => {
  it('puts a tone in its own third octave, at its level', () => {
    const tone = sine(1000, 6, 0.5);
    const { spectrumDb } = measured(tone, tone);
    const at = SOUND_BAND_HZ.findIndex((hz) => Math.abs(hz - 1000) < 60);
    expect(spectrumDb).toHaveLength(31);
    expect(spectrumDb[at]).toBeCloseTo(-6, 0);
    // And nowhere else: two octaves away is far under it.
    expect(spectrumDb[at - 6]).toBeLessThan(-60);
    expect(spectrumDb[at + 6]).toBeLessThan(-60);
  });
});

describe('width', () => {
  it('reads one side alone as wide as it is centred, and mono as not wide', () => {
    const tone = sine(440, 4, 0.5);
    expect(measured(tone, new Float32Array(tone.length)).sideDb).toBeCloseTo(
      0,
      1,
    );
    expect(measured(tone, tone).sideDb).toBeLessThan(-100);
  });
});

describe("a profile's curve over a render", () => {
  const lifted = (hz: number, gainDb: number) => {
    const play = createCurvePlayer(
      {
        ...DSP_DEFAULTS.eq,
        enabled: true,
        bands: [
          {
            enabled: true,
            type: FilterTypeEnum.PK,
            frequency: 1000,
            gainDb,
            quality: 1,
            dynamic: false,
            thresholdDb: -24,
          },
        ],
      },
      RATE,
      1,
    );
    const audio = sine(hz, 2, 0.25);
    play([audio]);
    let peak = 0;
    for (let at = RATE; at < audio.length; at += 1) {
      peak = Math.max(peak, Math.abs(audio[at]));
    }
    return 20 * Math.log10(peak / 0.25);
  };

  it('lifts its own frequency by its gain and leaves the rest', () => {
    expect(lifted(1000, 6)).toBeCloseTo(6, 1);
    expect(lifted(100, 6)).toBeCloseTo(0, 0);
    expect(lifted(1000, -6)).toBeCloseTo(-6, 1);
  });

  it('plays nothing for a curve switched off', () => {
    const play = createCurvePlayer(
      { ...DSP_DEFAULTS.eq, enabled: false },
      RATE,
      1,
    );
    const audio = sine(1000, 1, 0.25);
    const before = Float32Array.from(audio);
    play([audio]);
    expect(audio).toEqual(before);
  });
});
