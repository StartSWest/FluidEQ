/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Contract 11's whole spectrum (`common/sceneSpectrumFull.ts`): the real
 * music from 10 Hz to wherever it was measured, handed to scenes beside
 * `uSpectrum`, which must not move by a byte. Ivan, 2026-12-09: "is the what
 * to listen broken not providing the full 10 Hz to 30k spectrum for all
 * graph modes? fix it". Every case stands beside a control showing that the
 * rule is what makes the difference.
 */

import { MAX_GAIN, MIN_GAIN } from '../../../common/constants';
import {
  GRID_CHECK_TONES,
  judgeGridCase,
  spectrumU,
  type IGridToneReading,
  type TGridRect,
} from '../../../common/sceneGridCheck';
import {
  SPECTRUM_FULL_TEXELS,
  createSpectrumFullTexels,
  fillSpectrumFullFromBand,
  spectrumFullDataFor,
  spectrumFullTexelHz,
  spectrumFullU,
} from '../../../common/sceneSpectrumFull';
import { SPECTRUM_TEXELS } from '../../../common/sceneUniformContract';
import { SPECTRUM_END } from '../../../renderer/graph/graphFrequencyRanges';
import { createGraphFrequencyAxis } from '../../../renderer/graph/graphSlices';
import { createFrequencyAxis } from '../../../renderer/graph/liveSpectrumFrames';
import {
  columnChanges,
  fillToneSpectrum,
  litPlace,
} from '../../../renderer/graph/sceneGridReading';
import { fillToneSpectrumFull } from '../../../renderer/graph/sceneGridReadingFull';
import createLiveSpectrumFull from '../../../renderer/graph/sceneSpectrumFullLive';
import { fillSpectrumTexels } from '../../../renderer/graph/sceneUniforms';

/** A pure tone as an analyser draws it: a twelfth of an octave each side. */
const TONE_SIGMA_OCTAVES = 1 / 12;

/**
 * The graphs' own points (`writeGraphPoints`: the peak on `MAX_GAIN`, 80 dB
 * down on `MIN_GAIN`) for `tones` heard at `sampleRate`, or a level `flat`
 * of the way up everywhere.
 */
const graphPointsOf = (
  sampleRate: number,
  tones: readonly number[],
  flat = 0,
) =>
  createGraphFrequencyAxis(sampleRate, undefined, SPECTRUM_END).map((x) => {
    const peak = tones.reduce(
      (most, hz) =>
        Math.max(
          most,
          Math.exp(-((Math.log2(x / hz) / TONE_SIGMA_OCTAVES) ** 2) / 2),
        ),
      flat,
    );
    return { x, y: MIN_GAIN + (MAX_GAIN - MIN_GAIN) * peak };
  });

/** The same tones on the shared 20 Hz to 20 kHz points, on their 40 dB. */
const sharedPointsOf = (sampleRate: number, tones: readonly number[]) =>
  createFrequencyAxis(sampleRate).map((x) => {
    const peak = tones.reduce(
      (most, hz) =>
        Math.max(
          most,
          Math.exp(-((Math.log2(x / hz) / TONE_SIGMA_OCTAVES) ** 2) / 2),
        ),
      0,
    );
    return { x, y: MIN_GAIN + (MAX_GAIN - MIN_GAIN) * peak };
  });

const loudestTexel = (texels: Uint8Array) =>
  texels.reduce((best, value, at) => (value > texels[best] ? at : best), 0);

const read = (sampleRate: number, tones: readonly number[], flat = 0) =>
  createLiveSpectrumFull().read(
    graphPointsOf(sampleRate, tones, flat),
    sampleRate,
    0,
    16,
  );

describe('the whole spectrum carries the music past 20 Hz and 20 kHz', () => {
  it.each([12, 22000])(
    'puts a %d Hz tone heard at 48 kHz on its own texel',
    (hz) => {
      const { texels } = read(48000, [hz]);
      const at = loudestTexel(texels);
      // Within a texel and a half: 1/43 of an octave.
      expect(Math.abs(Math.log2(spectrumFullTexelHz(at) / hz))).toBeLessThan(
        1.5 / 64,
      );
      // The axis's points straddle the peak: a step or four under full.
      expect(texels[at]).toBeGreaterThan(235);
      expect(at).toBe(
        Math.round(spectrumFullU(hz) * SPECTRUM_FULL_TEXELS - 0.5),
      );
    },
  );

  it('control: uSpectrum holds nothing of either, laid wide or not', () => {
    [12, 22000].forEach((hz) => {
      const band = new Uint8Array(SPECTRUM_TEXELS);
      fillSpectrumTexels(sharedPointsOf(48000, [hz]), band, MIN_GAIN, MAX_GAIN);
      // Nothing of 12 Hz; of 22 kHz only its tail on 20 kHz, 1.65 of its
      // widths away (a quarter of its peak), never the peak itself.
      expect(Math.max(...band)).toBeLessThan(hz < 20 ? 1 : 0.3 * 255);
      const laid = createSpectrumFullTexels();
      const data = fillSpectrumFullFromBand(band, laid);
      expect(laid[loudestTexel(read(48000, [hz]).texels)]).toBe(0);
      expect(data).toEqual(spectrumFullDataFor(20, 20000));
    });
  });

  it('keeps a 1 kHz tone where uSpectrum has it: one scale, one place', () => {
    const { texels } = read(48000, [1000]);
    const band = new Uint8Array(SPECTRUM_TEXELS);
    fillSpectrumTexels(sharedPointsOf(48000, [1000]), band, MIN_GAIN, MAX_GAIN);
    const laid = createSpectrumFullTexels();
    fillSpectrumFullFromBand(band, laid);
    // Two analyser axes, interpolated each its own way: a texel apart at
    // most, and the peak within a step and a half of the 8-bit scale.
    expect(Math.abs(loudestTexel(texels) - loudestTexel(laid))).toBeLessThan(2);
    expect(
      Math.abs(texels[loudestTexel(texels)] - Math.max(...band)),
    ).toBeLessThan(4);
  });
});

describe('nothing is invented past what was measured', () => {
  const lastMeasured = (data: readonly [number, number]) =>
    Math.round(data[1] * SPECTRUM_FULL_TEXELS - 0.5);

  it.each([
    [44100, 22050],
    [48000, 24000],
    [96000, 30000],
  ])('at %d Hz it stops at %d Hz, every texel above it 0', (rate, top) => {
    // Full scale across everything the rate can carry.
    const { texels, data } = read(rate, [], 1);
    const last = lastMeasured(data);
    expect(spectrumFullTexelHz(last)).toBeLessThanOrEqual(top);
    expect(spectrumFullTexelHz(last + 1)).toBeGreaterThan(top);
    expect(texels.subarray(0, last + 1).every((value) => value === 255)).toBe(
      true,
    );
    expect(texels.subarray(last + 1).every((value) => value === 0)).toBe(true);
    // Nothing under 10 Hz either: the measurement starts on the first texel.
    expect(data[0]).toBeCloseTo(0.5 / SPECTRUM_FULL_TEXELS, 9);
  });

  it('control: a 26 kHz tone is there at 96 kHz and not at 48 kHz', () => {
    const tone = spectrumFullU(26000) * SPECTRUM_FULL_TEXELS - 0.5;
    const at = Math.round(tone);
    expect(read(96000, [26000]).texels[at]).toBeGreaterThan(235);
    expect(read(48000, [26000]).texels[at]).toBe(0);
  });

  it('says silence is silence, measured where the rate can carry it', () => {
    const quiet = createLiveSpectrumFull().read([], 48000, 0, 16);
    expect(quiet.texels.every((value) => value === 0)).toBe(true);
    expect(quiet.data).toEqual(spectrumFullDataFor(10, 24000));
  });
});

describe('the grid check fails an edge filled by invention', () => {
  const WIDTH = 480;
  const HEIGHT = 4;
  const RANGE: readonly [number, number] = [10, 30000];
  const acrossPlot = (hz: number) =>
    Math.log(hz / RANGE[0]) / Math.log(RANGE[1] / RANGE[0]);
  const RECT: TGridRect = [acrossPlot(20), acrossPlot(20000), 0.1, 0.9];

  /** Linear between texels by index, as `uSpectrum` is laid. */
  const bandAt = (band: Uint8Array, u: number) => {
    const at = Math.min(1, Math.max(0, u)) * (band.length - 1);
    const low = Math.floor(at);
    const high = Math.min(band.length - 1, low + 1);
    return (band[low] + (band[high] - band[low]) * (at - low)) / 255;
  };
  /** Linear between texel centres, as a fetch of `uSpectrumFull` reads. */
  const fullAt = (full: Uint8Array, u: number) => {
    const at = Math.min(full.length - 1, Math.max(0, u * full.length - 0.5));
    const low = Math.floor(at);
    const high = Math.min(full.length - 1, low + 1);
    return (full[low] + (full[high] - full[low]) * (at - low)) / 255;
  };

  type TScene = (band: Uint8Array, full: Uint8Array, x: number) => number;
  /** Carries uSpectrum's edge on past r.x and r.y: what Ivan asked to stop. */
  const invented: TScene = (band, _full, x) =>
    bandAt(band, (x - RECT[0]) / (RECT[1] - RECT[0]));
  /** Reads the whole spectrum across the whole width. */
  const real: TScene = (_band, full, x) =>
    fullAt(
      full,
      spectrumFullU(20 * 1000 ** ((x - RECT[0]) / (RECT[1] - RECT[0]))),
    );

  const draw = (scene: TScene, band: Uint8Array, full: Uint8Array) => {
    const pixels = new Float32Array(WIDTH * HEIGHT);
    for (let column = 0; column < WIDTH; column += 1) {
      const light = scene(band, full, (column + 0.5) / WIDTH);
      for (let row = 0; row < HEIGHT; row += 1) {
        pixels[row * WIDTH + column] = light;
      }
    }
    return pixels;
  };

  const checked = (scene: TScene) => {
    const band = new Uint8Array(SPECTRUM_TEXELS);
    const full = createSpectrumFullTexels();
    fillToneSpectrum(band);
    fillToneSpectrumFull(full);
    const without = draw(scene, band, full);
    const tones: IGridToneReading[] = GRID_CHECK_TONES.map((hz) => {
      fillToneSpectrum(band, hz);
      fillToneSpectrumFull(full, hz);
      const lit = litPlace(
        columnChanges(without, draw(scene, band, full), WIDTH, HEIGHT),
        RECT,
      );
      return lit ? { hz, lit } : { hz };
    });
    return judgeGridCase({
      shape: 'graph',
      range: RANGE,
      spectrumRect: RECT,
      tones,
    });
  };

  it('plays the tones past both ends, judged on the widest span', () => {
    const judged = checked(real).tones.map(({ hz }) => hz);
    expect(judged).toContain(14);
    expect(judged).toContain(22000);
  });

  it('passes a scene that reads the whole spectrum', () => {
    const verdict = checked(real);
    expect(verdict.diagnosis).toBe('pass');
    expect(verdict.ok).toBe(true);
  });

  it('fails one that carries the edge on: 14 Hz lights nothing', () => {
    const verdict = checked(invented);
    expect(verdict.ok).toBe(false);
    const low = verdict.tones.find(({ hz }) => hz === 14);
    expect(low?.ok).toBe(false);
    expect(low?.litHz).toBeUndefined();
  });

  it('control: inside the band the two scenes stand every tone alike', () => {
    const inBand = (scene: TScene) =>
      checked(scene)
        .tones.filter(({ hz }) => hz >= 20 && hz <= 20000)
        .map(({ hz, ok }) => [hz, ok]);
    expect(inBand(invented)).toEqual(inBand(real));
    expect(inBand(invented).every(([, ok]) => ok)).toBe(true);
  });

  it('control: the 14 Hz tone is in the whole spectrum on its line', () => {
    const full = createSpectrumFullTexels();
    fillToneSpectrumFull(full, 14);
    const at = loudestTexel(full);
    expect(Math.abs(Math.log2(spectrumFullTexelHz(at) / 14))).toBeLessThan(
      1 / 64,
    );
    // And nowhere in uSpectrum.
    const band = new Uint8Array(SPECTRUM_TEXELS);
    fillToneSpectrum(band, 14);
    expect(band.every((value) => value === 0)).toBe(true);
    expect(spectrumU(14)).toBeLessThan(0);
  });
});
