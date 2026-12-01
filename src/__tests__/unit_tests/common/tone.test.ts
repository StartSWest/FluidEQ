/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Tone panel's Bass, Mid, Treble and Tilt as a layer of their own: what
 * the dials may hold, the filters they are written as, and how those play.
 */

import { FilterTypeEnum, getDefaultState, IState } from 'common/constants';
import {
  getToneFilters,
  hasTone,
  isToneValues,
  readToneFilters,
  TILT_MAX_DB,
  TILT_PIVOT_HZ,
  TILT_SHELVES,
  TONE_MAX_DB,
  TONE_SHAPES,
  toTone,
} from 'common/tone';
import { stateToApoFiles } from 'main/apoRender';
import {
  getDesignedFilterLineData,
  getFilterLineData,
  getLineGainAtFrequency,
  playsAnalogMatched,
} from '../../../renderer/graph/utils';

const FLAT = { bass: 0, mid: 0, treble: 0, tilt: 0 };

describe('the Tone’s dials', () => {
  it('holds each within its travel, to the tenth it steps by', () => {
    expect(
      toTone({ bass: 30, mid: -3.14159, treble: -40, tilt: 9.87 }),
    ).toEqual({
      bass: TONE_MAX_DB,
      mid: -3.1,
      treble: -TONE_MAX_DB,
      tilt: TILT_MAX_DB,
    });
    expect(toTone({ ...FLAT, tilt: -7 })?.tilt).toBe(-TILT_MAX_DB);
    expect(toTone({ ...FLAT, tilt: 2.345 })?.tilt).toBe(2.3);
  });

  it('is no tone at all when every dial is at zero', () => {
    expect(toTone(FLAT)).toBeUndefined();
    expect(toTone(null)).toBeUndefined();
    expect(hasTone(undefined)).toBe(false);
    expect(hasTone({ ...FLAT, mid: 0.1 })).toBe(true);
    expect(hasTone({ ...FLAT, tilt: -0.1 })).toBe(true);
  });

  it('reads a missing or broken dial as zero when stored', () => {
    expect(toTone({ bass: 'loud', treble: 2 })).toEqual({
      bass: 0,
      mid: 0,
      treble: 2,
      tilt: 0,
    });
  });

  it('brings a tone saved before Tilt back with Tilt at zero', () => {
    expect(toTone({ bass: 3, mid: 0, treble: -2 })).toEqual({
      bass: 3,
      mid: 0,
      treble: -2,
      tilt: 0,
    });
    // A Tilt alone is a tone on its own.
    expect(toTone({ tilt: 1.5 })).toEqual({ ...FLAT, tilt: 1.5 });
  });

  it('refuses a message that is not four finite numbers', () => {
    // Read as flat, a malformed message would clear somebody's tone.
    expect(isToneValues({ ...FLAT, bass: 1 })).toBe(true);
    expect(isToneValues({ bass: 1, mid: 0, treble: 0 })).toBe(false);
    expect(isToneValues({ ...FLAT, tilt: Number.NaN })).toBe(false);
    expect(isToneValues({ ...FLAT, bass: Infinity })).toBe(false);
    expect(isToneValues({ ...FLAT, tilt: '1' })).toBe(false);
    expect(isToneValues(null)).toBe(false);
  });
});

describe('the Tone’s filters', () => {
  it('writes one filter for each of Bass, Mid and Treble away from zero', () => {
    expect(getToneFilters({ ...FLAT, bass: 6, treble: -3 })).toEqual([
      { ...TONE_SHAPES.bass, gain: 6 },
      { ...TONE_SHAPES.treble, gain: -3 },
    ]);
    expect(getToneFilters(undefined)).toEqual([]);
  });

  it('writes Tilt as its eight shelves, a quarter of the dial each', () => {
    const filters = getToneFilters({ ...FLAT, tilt: 3 });
    expect(filters).toHaveLength(8);
    expect(filters).toEqual(
      TILT_SHELVES.map(({ type, frequency, quality, share }) => ({
        type,
        frequency,
        quality,
        gain: 3 * share,
      })),
    );
    // Cutting below the pivot and lifting above it, never the other way.
    filters.forEach(({ type, gain }) => {
      expect(gain).toBe(type === FilterTypeEnum.LSC ? -0.75 : 0.75);
    });
    // Every corner a whole hertz, as the file writes it: from 700 the lowest
    // was 87.5, written 88, and the pivot was no longer the shelves' mirror.
    filters.forEach(({ frequency }) => {
      expect(Number.isInteger(frequency)).toBe(true);
    });
    // Each low shelf mirrors a high shelf about the pivot.
    TILT_SHELVES.filter(({ type }) => type === FilterTypeEnum.LSC).forEach(
      ({ frequency }) => {
        expect(
          TILT_SHELVES.some(
            (other) =>
              other.type === FilterTypeEnum.HSC &&
              other.frequency * frequency === TILT_PIVOT_HZ ** 2,
          ),
        ).toBe(true);
      },
    );
    // CONTROL: a tilt of zero writes none of them.
    expect(getToneFilters({ ...FLAT, bass: 2 })).toHaveLength(1);
  });

  it('builds every dial analog-matched, so Precise and Classic both move them', () => {
    // A shelf is matched only at Butterworth; at 0.5 the shelves stayed on
    // the cookbook whatever the choice.
    [...Object.values(TONE_SHAPES), ...TILT_SHELVES].forEach((shape) => {
      expect(playsAnalogMatched(shape)).toBe(true);
    });
    expect(TONE_SHAPES.bass.type).toBe(FilterTypeEnum.LSC);
    expect(TONE_SHAPES.treble.type).toBe(FilterTypeEnum.HSC);
  });

  it('works where an amplifier’s tone controls do', () => {
    const at = (knob: 'bass' | 'treble', frequency: number) =>
      getLineGainAtFrequency(
        getDesignedFilterLineData(
          { id: knob, ...TONE_SHAPES[knob], gain: 6 },
          true,
          48000,
        ),
        frequency,
      );
    // Bass is the bass and Treble the top, leaving the middle alone.
    expect(at('bass', 50)).toBeCloseTo(5.6, 0);
    expect(at('bass', 300)).toBeLessThan(0.3);
    expect(at('treble', 10000)).toBeCloseTo(3, 0);
    expect(at('treble', 3000)).toBeLessThan(0.3);
  });
});

describe('Tilt as it plays', () => {
  /** The whole Tilt, every shelf summed, at one frequency. */
  const tiltAt = (
    tilt: number,
    frequency: number,
    matched = true,
    sampleRate = 48000,
  ) =>
    getToneFilters({ ...FLAT, tilt }).reduce((sum, filter, index) => {
      const band = { id: `tilt-${index}`, ...filter };
      return (
        sum +
        getLineGainAtFrequency(
          matched
            ? getDesignedFilterLineData(band, true, sampleRate)
            : getFilterLineData(band, sampleRate),
          frequency,
        )
      );
    }, 0);

  it('turns the ends opposite ways by the dial and leaves about 700 Hz alone', () => {
    // The numbers the commit states: +3 dB of Tilt, analog-matched.
    expect(tiltAt(3, 20)).toBeCloseTo(-3, 1);
    expect(tiltAt(3, TILT_PIVOT_HZ)).toBeCloseTo(0, 2);
    expect(tiltAt(3, 700)).toBeCloseTo(0, 1);
    expect(tiltAt(3, 20000)).toBeCloseTo(3, 1);
    // Warmer is the mirror of brighter.
    expect(tiltAt(-3, 20)).toBeCloseTo(3, 1);
    expect(tiltAt(-3, 20000)).toBeCloseTo(-3, 1);
  });

  it('is a slope, not a step at the pivot', () => {
    // Two shelves at 700 Hz alone put -2.6 dB at 350 Hz and +2.6 at 1.4 kHz:
    // a step. The slope moves an octave either side by under half the end.
    expect(Math.abs(tiltAt(3, 350))).toBeLessThan(1.5);
    expect(Math.abs(tiltAt(3, 1400))).toBeLessThan(1.5);
    // And it reaches across the range, not only round the pivot.
    expect(tiltAt(3, 100)).toBeLessThan(-2);
    expect(tiltAt(3, 5000)).toBeGreaterThan(2.4);
    // Rising all the way: every octave from 20 Hz brighter than the last.
    const octaves = [20, 40, 80, 160, 320, 640, 1280, 2560, 5120, 10240];
    octaves.slice(1).forEach((frequency, index) => {
      expect(tiltAt(3, frequency)).toBeGreaterThan(
        tiltAt(3, octaves[index]) + 0.01,
      );
    });
  });

  it('keeps the pivot level on the cookbook too, which Classic plays', () => {
    expect(tiltAt(4, TILT_PIVOT_HZ, false, 44100)).toBeCloseTo(0, 2);
    expect(tiltAt(4, 20, false, 44100)).toBeCloseTo(-4, 1);
  });
});

describe('a hand edit of the Tone’s file', () => {
  it('is read back to the dials it still is', () => {
    const written = getToneFilters({ bass: 2, mid: -1, treble: 3, tilt: -2.5 });
    expect(readToneFilters(written)).toEqual({
      tone: { bass: 2, mid: -1, treble: 3, tilt: -2.5 },
      unsupported: 0,
    });
  });

  it('reads Tilt from its shelves as the file writes them, to the hundredth', () => {
    // 1.7 / 4 = 0.425 is written 0.43 (or 0.42), never 0.425.
    const written = getToneFilters({ ...FLAT, tilt: 1.7 }).map((filter) => ({
      ...filter,
      gain: Math.round(filter.gain * 100) / 100,
    }));
    const read = readToneFilters(written);
    expect(read.unsupported).toBe(0);
    expect(toTone(read.tone)).toEqual({ ...FLAT, tilt: 1.7 });
  });

  it('refuses a Tilt with one shelf moved on its own', () => {
    const written = getToneFilters({ ...FLAT, tilt: 2 });
    const moved = written.map((filter, index) =>
      index === 5 ? { ...filter, gain: filter.gain + 1 } : filter,
    );
    expect(readToneFilters(moved).unsupported).toBe(8);
    // CONTROL: the same shelves untouched are one dial.
    expect(readToneFilters(written).unsupported).toBe(0);
  });

  it('refuses a Tilt with a shelf missing', () => {
    const written = getToneFilters({ ...FLAT, tilt: 2 }).slice(1);
    expect(readToneFilters(written).unsupported).toBe(7);
  });

  it('refuses a Tilt past its travel', () => {
    const written = getToneFilters({ ...FLAT, tilt: 6 }).map((filter) => ({
      ...filter,
      gain: filter.gain * 1.5,
    }));
    expect(readToneFilters(written).unsupported).toBe(8);
  });

  it('counts a filter that is no dial as such', () => {
    expect(
      readToneFilters([
        { type: FilterTypeEnum.PK, frequency: 3000, gain: 2, quality: 1 },
      ]).unsupported,
    ).toBe(1);
  });
});

describe('the Tone as the engine is told it', () => {
  const stateWith = (overrides: Partial<IState>): IState => ({
    ...getDefaultState(),
    isAutoPreAmpOn: false,
    tone: { ...FLAT, bass: 4 },
    ...overrides,
  });
  const toneLines = (state: IState) =>
    stateToApoFiles(state)?.features.find(
      (feature) => feature.feature === 'tone',
    )?.lines ?? [];

  it('is its own file, written even while the bands are flat', () => {
    expect(toneLines(stateWith({ isFlat: true }))).toEqual([
      expect.stringContaining('LSC Fc 100 Hz Gain 4 dB Q 0.71'),
    ]);
  });

  it('writes Tilt into the same file as shelves both engines read', () => {
    const lines = toneLines(stateWith({ tone: { ...FLAT, tilt: 2 } }));
    expect(lines).toEqual([
      expect.stringContaining('LSC Fc 88 Hz Gain -0.5 dB Q 0.71'),
      expect.stringContaining('LSC Fc 176 Hz Gain -0.5 dB Q 0.71'),
      expect.stringContaining('LSC Fc 352 Hz Gain -0.5 dB Q 0.71'),
      expect.stringContaining('LSC Fc 704 Hz Gain -0.5 dB Q 0.71'),
      expect.stringContaining('HSC Fc 704 Hz Gain 0.5 dB Q 0.71'),
      expect.stringContaining('HSC Fc 1408 Hz Gain 0.5 dB Q 0.71'),
      expect.stringContaining('HSC Fc 2816 Hz Gain 0.5 dB Q 0.71'),
      expect.stringContaining('HSC Fc 5632 Hz Gain 0.5 dB Q 0.71'),
    ]);
  });

  it('follows Your EQ’s strength and not the corrections’', () => {
    expect(toneLines(stateWith({ eqMode: 'studio' }))[0]).toContain(
      'Gain 6 dB',
    );
    // CONTROL: the corrections' Studio leaves it as dialled.
    expect(toneLines(stateWith({ curveEqMode: 'studio' }))[0]).toContain(
      'Gain 4 dB',
    );
  });

  it('is left out while it is switched off', () => {
    expect(toneLines(stateWith({ bypassed: ['tone'] }))).toEqual([]);
  });

  it('keeps the curves stage, and its delay, off on its own', () => {
    const directives = stateToApoFiles(stateWith({}))?.engineDirectives ?? [];
    expect(directives).not.toContain('# FluidEQCurveStage: ON');
    // CONTROL: a correction does switch it on.
    const withCorrection = stateToApoFiles(
      stateWith({
        headphone: {
          intensity: 1,
          filters: {
            dip: {
              id: 'dip',
              frequency: 3000,
              gain: -4,
              quality: 2,
              type: FilterTypeEnum.PK,
            },
          },
        },
      }),
    );
    expect(withCorrection?.engineDirectives).toContain(
      '# FluidEQCurveStage: ON',
    );
  });
});
