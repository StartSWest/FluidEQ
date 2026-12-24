/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Peak and RMS in one meter: how the RMS is taken, how a VU's needle moves,
 * and which of the strip's styles say both (Ivan, 2026-12-24: "about the RMS
 * where it makes sense").
 */

import { METER_STYLES } from '../../../../common/meterStyles';
import {
  createMeterLoudness,
  tellsHeard,
} from '../../../../renderer/graph/meter/meterLoudness';
import {
  advanceVuNeedle,
  createVuNeedle,
  vuShareOf,
} from '../../../../renderer/graph/meter/meterVu';
import { LEVEL_FLOOR_DB } from '../../../../renderer/graph/outputLevel';
import {
  RMS_WINDOW_MS,
  advanceRms,
  averageAmplitudeOf,
  createRmsFollower,
} from '../../../../renderer/graph/outputRms';
import { shareOfVu } from '../../../../renderer/dsp/knobEqNeedle';

const FRAME_MS = 1000 / 60;

/** The RMS after `ms` of a sound whose root mean square is `amplitude`. */
const heardAfter = (amplitude: number, ms: number) => {
  const follower = createRmsFollower();
  let db = LEVEL_FLOOR_DB;
  for (let at = 0; at < ms; at += FRAME_MS) {
    db = advanceRms(follower, amplitude, FRAME_MS);
  }
  return db;
};

describe('the RMS beside the peak', () => {
  it('reads a full-scale sine at 0 dB, and one 20 dB under it at -20', () => {
    expect(heardAfter(Math.SQRT1_2, 3000)).toBeCloseTo(0, 3);
    expect(heardAfter(Math.SQRT1_2 / 10, 3000)).toBeCloseTo(-20, 3);
  });

  it('takes its time: half a second in, a sound is nearly all told', () => {
    expect(heardAfter(Math.SQRT1_2, RMS_WINDOW_MS / 6)).toBeLessThan(-5);
    expect(heardAfter(Math.SQRT1_2, RMS_WINDOW_MS * 2)).toBeGreaterThan(-0.1);
  });

  it('comes back to the floor in silence, and never under it', () => {
    const follower = createRmsFollower();
    expect(advanceRms(follower, 0, FRAME_MS)).toBe(LEVEL_FLOOR_DB);
    advanceRms(follower, 0.5, 1000);
    expect(advanceRms(follower, 0, 60_000)).toBe(LEVEL_FLOOR_DB);
  });

  it('takes the average a frame brings, and guesses it from the peak without one', () => {
    const peak = { levelDb: -3, peakDb: -3, isClipping: false };
    expect(averageAmplitudeOf({ ...peak, averageDb: -20 })).toBeCloseTo(0.1, 6);
    const guessed = averageAmplitudeOf(peak);
    expect(guessed).toBeGreaterThan(0);
    expect(guessed).toBeLessThan(10 ** (-3 / 20));
    expect(averageAmplitudeOf({ ...peak, averageDb: LEVEL_FLOOR_DB })).toBe(0);
  });
});

describe("the needle's ballistics", () => {
  const run = (target: number, ms: number) => {
    const needle = createVuNeedle();
    const path: number[] = [];
    for (let at = 0; at < ms; at += 5) {
      path.push(advanceVuNeedle(needle, target, 5));
    }
    return path;
  };

  it('is a VU: 99 % of a step in 300 ms, a hundredth and a half past it at most', () => {
    const path = run(0.6, 2000);
    const at300 = path[300 / 5 - 1] / 0.6;
    expect(at300).toBeGreaterThan(0.97);
    expect(at300).toBeLessThan(1.015);
    expect(Math.max(...path) / 0.6).toBeGreaterThan(1.005);
    expect(Math.max(...path) / 0.6).toBeLessThan(1.015);
    expect(path[path.length - 1]).toBeCloseTo(0.6, 3);
  });

  it('stands at 0 VU for a sound of -10 dBFS', () => {
    expect(vuShareOf(10 ** (-10 / 20))).toBeCloseTo(shareOfVu(0), 6);
  });
});

describe('the strip that says both', () => {
  it('leaves out the styles where the gap would read as something else', () => {
    expect(METER_STYLES.filter((style) => !tellsHeard(style))).toEqual(
      expect.arrayContaining(['leds', 'stack']),
    );
    expect(METER_STYLES.filter((style) => !tellsHeard(style))).toHaveLength(2);
  });

  it('follows each channel by itself, and lets them fall when nothing is captured', () => {
    const follow = createMeterLoudness();
    const loud = follow([0.5, 0.05], [], 5000);
    expect(loud[0].rmsDb - loud[1].rmsDb).toBeCloseTo(20, 3);
    const gone = follow(undefined, [], 60_000);
    expect(gone.map(({ rms }) => rms)).toEqual([0, 0]);
  });
});
