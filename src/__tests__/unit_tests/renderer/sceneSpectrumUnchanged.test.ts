/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A scene published before contract 11 reads `uSpectrum` as 20 Hz to 20 kHz
 * across 0..1, and must keep reading exactly that, byte for byte, now that
 * the whole spectrum (`uSpectrumFull`) is handed beside it. Everything that
 * fills `uSpectrum` and was touched to make room for the whole spectrum is
 * held here to the code it replaced, copied below as it was, each beside a
 * control showing the comparison sees a single byte.
 */

import {
  createResponseState,
  respond,
  type ISceneResponse,
} from '../../../common/sceneResponse';
import type { IScenePack } from '../../../common/scenePacks';
import {
  SPECTRUM_TEXELS,
  WAVEFORM_TEXELS,
  assembleFragmentSource,
} from '../../../common/sceneUniformContract';
import { createSpectrumFullTexels } from '../../../common/sceneSpectrumFull';
import { getEaseFactor } from '../../../common/smoothing';
import type { ISceneFrame } from '../../../renderer/graph/sceneGl';
import { createSceneTuner } from '../../../renderer/graph/sceneTuner';
import {
  createStudioSignalBuffers,
  fillShowcaseSpectrum,
  fillStudioSpectrum,
  shapeStudioFrame,
} from '../../../renderer/studio/studioSignals';

/** The first texel two byte arrays differ at, or -1: a byte-level compare. */
const firstDifference = (a: Uint8Array, b: Uint8Array) => {
  if (a.length !== b.length) {
    return 0;
  }
  return a.findIndex((value, at) => value !== b[at]);
};

// ---- The code as it was before contract 11, copied verbatim ----------------

const gaussianBefore = (x: number, centre: number, width: number) =>
  Math.exp(-(((x - centre) / width) ** 2));

const studioBefore = (
  bands: { level: number; bass: number; mid: number; treble: number },
  spectrum: Uint8Array,
) => {
  for (let texel = 0; texel < SPECTRUM_TEXELS; texel += 1) {
    const f = texel / (SPECTRUM_TEXELS - 1);
    const energy =
      bands.bass * gaussianBefore(f, 0.16, 0.12) +
      bands.mid * gaussianBefore(f, 0.5, 0.16) +
      bands.treble * gaussianBefore(f, 0.82, 0.13);
    spectrum[texel] = Math.round(Math.min(1, energy) * 255);
  }
};

const hashedBefore = (texel: number, step: number) => {
  const value = Math.sin(texel * 12.9898 + step * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

const showcaseBefore = (
  bands: { level: number; bass: number; mid: number; treble: number },
  seconds: number,
  spectrum: Uint8Array,
) => {
  const clock = seconds * 9;
  const step = Math.floor(clock);
  const blend = clock - step;
  const eased = blend * blend * (3 - 2 * blend);
  for (let texel = 0; texel < SPECTRUM_TEXELS; texel += 1) {
    const f = texel / (SPECTRUM_TEXELS - 1);
    const noise =
      hashedBefore(texel, step) * (1 - eased) +
      hashedBefore(texel, step + 1) * eased;
    const tilt = 0.62 - 0.4 * f;
    const energy =
      tilt * (0.45 + 0.55 * noise) * (0.6 + 0.4 * bands.level) +
      0.55 * bands.bass * gaussianBefore(f, 0.14, 0.1) +
      0.4 * bands.mid * gaussianBefore(f, 0.48, 0.14) +
      0.35 * bands.treble * gaussianBefore(f, 0.8, 0.12);
    spectrum[texel] = Math.round(Math.min(1, energy) * 255);
  }
};

/** `respond`'s spectrum loop as it was. */
const respondSpectrumBefore = (
  heard: Uint8Array,
  response: ISceneResponse,
  state: Float32Array,
  elapsedMs: number,
  out: Uint8Array,
) => {
  const gate = (value: number) => {
    const gained = Math.min(1, value * response.sensitivity);
    return gained <= response.threshold
      ? 0
      : (gained - response.threshold) / (1 - response.threshold);
  };
  const halfLifeOf = (ms: number) => ms / Math.log2(10);
  for (let texel = 0; texel < heard.length; texel += 1) {
    const to = gate(heard[texel] / 255);
    const from = state[texel];
    state[texel] =
      from +
      (to - from) *
        getEaseFactor(
          elapsedMs,
          halfLifeOf(to > from ? response.attack : response.release),
        );
    out[texel] = Math.round(state[texel] * 255);
  }
};

// ---- The comparisons --------------------------------------------------------

const BANDS = [0, 0.13, 0.5, 0.77, 1].flatMap((bass) =>
  [0, 0.4, 1].flatMap((mid) =>
    [0, 0.6, 1].map((treble) => ({ level: mid, bass, mid, treble })),
  ),
);

describe("the Studio's made-up music in uSpectrum", () => {
  it('is byte for byte what it was, every band at every level', () => {
    const now = new Uint8Array(SPECTRUM_TEXELS);
    const before = new Uint8Array(SPECTRUM_TEXELS);
    BANDS.forEach((bands) => {
      fillStudioSpectrum({ ...bands, beat: 0 }, now);
      studioBefore(bands, before);
      expect(firstDifference(now, before)).toBe(-1);
    });
  });

  it("is byte for byte what it was in the showcase's every moment", () => {
    const now = new Uint8Array(SPECTRUM_TEXELS);
    const before = new Uint8Array(SPECTRUM_TEXELS);
    for (let seconds = 0; seconds < 12; seconds += 0.137) {
      BANDS.slice(0, 9).forEach((bands) => {
        fillShowcaseSpectrum({ ...bands, beat: 0 }, seconds, now);
        showcaseBefore(bands, seconds, before);
        expect(firstDifference(now, before)).toBe(-1);
      });
    }
  });

  it('control: the comparison sees one byte off', () => {
    const now = new Uint8Array(SPECTRUM_TEXELS);
    const before = new Uint8Array(SPECTRUM_TEXELS);
    fillShowcaseSpectrum({ ...BANDS[7], beat: 0 }, 3.3, now);
    showcaseBefore(BANDS[7], 3.3, before);
    before[311] ^= 1; // eslint-disable-line no-bitwise
    expect(firstDifference(now, before)).toBe(311);
  });
});

describe('a response bending uSpectrum', () => {
  const RESPONSE: ISceneResponse = {
    sensitivity: 1.7,
    threshold: 0.2,
    attack: 120,
    release: 900,
  };
  const heardAt = (frame: number) =>
    Uint8Array.from({ length: SPECTRUM_TEXELS }, (_, texel) =>
      Math.round(127.5 + 127.5 * Math.sin(texel * 0.05 + frame * 0.7)),
    );

  it('is byte for byte the loop it was, frame after frame', () => {
    const state = createResponseState(SPECTRUM_TEXELS);
    const stateBefore = new Float32Array(SPECTRUM_TEXELS);
    const out = {
      spectrum: new Uint8Array(SPECTRUM_TEXELS),
      waveform: new Uint8Array(WAVEFORM_TEXELS),
    };
    const before = new Uint8Array(SPECTRUM_TEXELS);
    for (let frame = 0; frame < 40; frame += 1) {
      const heard = heardAt(frame);
      respond(
        {
          level: 0.5,
          beat: 0,
          bands: [0.5, 0.5, 0.5],
          spectrum: heard,
          waveform: new Uint8Array(WAVEFORM_TEXELS),
        },
        RESPONSE,
        state,
        16,
        out,
      );
      respondSpectrumBefore(heard, RESPONSE, stateBefore, 16, before);
      expect(firstDifference(out.spectrum, before)).toBe(-1);
    }
  });

  it('control: the comparison sees a different response', () => {
    const state = createResponseState(SPECTRUM_TEXELS);
    const out = {
      spectrum: new Uint8Array(SPECTRUM_TEXELS),
      waveform: new Uint8Array(WAVEFORM_TEXELS),
    };
    const before = new Uint8Array(SPECTRUM_TEXELS);
    const heard = heardAt(3);
    respond(
      {
        level: 0.5,
        beat: 0,
        bands: [0.5, 0.5, 0.5],
        spectrum: heard,
        waveform: new Uint8Array(WAVEFORM_TEXELS),
      },
      RESPONSE,
      state,
      16,
      out,
    );
    respondSpectrumBefore(
      heard,
      { ...RESPONSE, threshold: 0.21 },
      new Float32Array(SPECTRUM_TEXELS),
      16,
      before,
    );
    expect(firstDifference(out.spectrum, before)).not.toBe(-1);
  });
});

describe('uSpectrum with the whole spectrum beside it', () => {
  const pack = (response?: IScenePack['response']): IScenePack =>
    ({
      schema: 1,
      id: 'neon-city',
      version: 29,
      contract: 9,
      names: { en: 'Neon City' },
      fallbackStyle: 'skyline',
      swatch: [],
      source: 'vec4 sceneColour(vec2 uv) { return texture(uSpectrum, uv); }',
      params: [],
      ...(response ? { response } : {}),
    }) as IScenePack;
  const frame = (withFull: boolean): ISceneFrame => ({
    timeSeconds: 1,
    deltaMs: 16,
    level: 0.6,
    beat: 0,
    bands: [0.4, 0.5, 0.6],
    musicAccent: [0, 0],
    musicRun: [0, 0],
    accent: [0, 0, 0],
    fade: 1,
    spectrum: Uint8Array.from({ length: SPECTRUM_TEXELS }, (_, at) => at % 256),
    ...(withFull
      ? {
          spectrumFull: {
            texels: createSpectrumFullTexels().fill(200),
            data: [0.001, 0.9] as const,
          },
        }
      : {}),
    waveform: new Uint8Array(WAVEFORM_TEXELS),
    params: {},
  });

  it.each([
    ['no response', undefined],
    [
      'a response',
      { sensitivity: 2, threshold: 0.1, attack: 200, release: 600 },
    ],
  ] as const)('reaches the scene the same with %s', (_name, response) => {
    const withFull = createSceneTuner().apply(
      frame(true),
      16,
      pack(response),
      {},
      undefined,
    );
    const without = createSceneTuner().apply(
      frame(false),
      16,
      pack(response),
      {},
      undefined,
    );
    expect(firstDifference(withFull.spectrum, without.spectrum)).toBe(-1);
    // Control: the whole spectrum did reach the scene, bent as the spectrum is.
    expect(withFull.spectrumFull?.texels.length).toBe(768);
    expect(without.spectrumFull).toBeUndefined();
  });

  it('is shaped the same by the Studio with or without the whole spectrum', () => {
    const now = shapeStudioFrame(
      frame(true),
      'showcase',
      createStudioSignalBuffers(),
    );
    const before = shapeStudioFrame(
      frame(false),
      'showcase',
      createStudioSignalBuffers(),
    );
    expect(firstDifference(now.spectrum, before.spectrum)).toBe(-1);
    // Control: the made-up music is in the whole spectrum too, up to 24 kHz.
    expect(now.spectrumFull?.data[1]).toBeLessThan(0.94);
    expect(now.spectrumFull?.texels.some((value) => value > 0)).toBe(true);
  });

  it('keeps the declaration and comment an older scene compiles against', () => {
    const { source } = assembleFragmentSource(pack());
    expect(source).toContain(
      '// Spectrum: u = 0 is 20 Hz, u = 1 is 20 kHz, log-uniform. Red channel, 0..1.\nuniform sampler2D uSpectrum;\n',
    );
    // Every uniform contract 9 declared, in the order it declared them.
    const declared = [...source.matchAll(/^uniform \w+ (\w+);/gm)].map(
      ([, name]) => name,
    );
    const contract9 = [
      'uTime',
      'uResolution',
      'uLevel',
      'uBeat',
      'uBands',
      'uAccent',
      'uSceneFade',
      'uSpectrum',
      'uSpectrumSlow',
      'uMusicAccent',
      'uMusicRun',
      'uWaveform',
      'uArtwork',
      'uSpectrumRect',
      'uRhythm',
      'uDrums',
      'uSong',
      'uStereo',
      'uVoice',
      'uPointer',
      'uTap',
      'uCamera',
    ];
    expect(declared.filter((name) => contract9.includes(name))).toEqual(
      contract9,
    );
    // Control: the new names are there too, and only once each.
    ['uSpectrumFull', 'uSpectrumFullSlow', 'uSpectrumFullData'].forEach(
      (name) => {
        expect(declared.filter((each) => each === name)).toHaveLength(1);
      },
    );
  });
});
