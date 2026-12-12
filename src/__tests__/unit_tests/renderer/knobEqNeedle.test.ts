/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Where a knob EQ needle stands for an output level. The needles shipped
 * reading the output's peak against a scale drawn for its average, and lay
 * against the top through any mastered record (Ivan, 2026-12-11: "always at
 * max like distorting"). A needle is a meter of loudness: these hold it to
 * the average, with the levels a real record has.
 */
import {
  needleShareOf,
  shareOfVu,
  TOP_VU,
  TYPICAL_CREST_DB,
  ZERO_VU_DBFS,
} from '../../../renderer/dsp/knobEqNeedle';
import type { IOutputLevel } from '../../../renderer/graph/outputLevel';

const level = (levelDb: number, averageDb?: number): IOutputLevel => ({
  levelDb,
  peakDb: levelDb,
  isClipping: false,
  averageDb,
});

describe('the knob EQ’s needles', () => {
  it('do not lie against the top through a mastered record', () => {
    // A loud master: peaks half a decibel under full scale, about -9 average.
    const share = needleShareOf(level(-0.5, -9.5));
    expect(share).toBeGreaterThan(0.6);
    expect(share).toBeLessThan(0.85);
    // What they read before, the peak on the same scale: against the stop.
    expect(shareOfVu(-0.5 - ZERO_VU_DBFS)).toBe(1);
  });

  it('swing round the middle for music the rack has levelled', () => {
    const share = needleShareOf(level(-3, -14.5));
    expect(share).toBeGreaterThan(0.3);
    expect(share).toBeLessThan(0.55);
  });

  it('read the average and never the peak', () => {
    expect(needleShareOf(level(-0.1, -12))).toBe(needleShareOf(level(-9, -12)));
    expect(needleShareOf(level(-1, -9))).toBeGreaterThan(
      needleShareOf(level(-1, -15)),
    );
  });

  it('rest in silence, and with nothing to read', () => {
    expect(needleShareOf(level(-60, -60))).toBeLessThan(0.01);
    expect(needleShareOf(undefined)).toBe(0);
  });

  it('reach the top only for something louder than any master', () => {
    expect(needleShareOf(level(0, ZERO_VU_DBFS + TOP_VU))).toBe(1);
    expect(needleShareOf(level(0, ZERO_VU_DBFS + TOP_VU - 0.5))).toBeLessThan(
      1,
    );
    expect(needleShareOf(level(6, 6))).toBe(1);
  });

  it('read a feed with peaks alone as the peak less a typical crest', () => {
    expect(needleShareOf(level(-1))).toBe(
      needleShareOf(level(-1, -1 - TYPICAL_CREST_DB)),
    );
    expect(needleShareOf(level(-1))).toBeLessThan(1);
  });

  it('spread the scale as a meter’s movement does, evenly in voltage', () => {
    expect(shareOfVu(TOP_VU)).toBe(1);
    expect(shareOfVu(0)).toBeCloseTo(10 ** (-TOP_VU / 20), 6);
    // Six decibels down is half the travel of where it was.
    expect(shareOfVu(-6)).toBeCloseTo(shareOfVu(0) / 2, 2);
  });
});
