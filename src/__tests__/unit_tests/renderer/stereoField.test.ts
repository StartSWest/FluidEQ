/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What the meter at the foot of the sound panel says of a sound: where it is
 * between left and right, how loud it is there on the column's own scale, and
 * nothing once it is over.
 */

import {
  FIELD_DIRECTIONS,
  FIELD_FLOOR_DB,
  createStereoField,
  levelFieldPower,
  readFieldPower,
} from 'renderer/graph/meter/stereoField';
import { advanceRms, createRmsFollower } from 'renderer/graph/outputRms';

const LAST = FIELD_DIRECTIONS - 1;
const MIDDLE = LAST / 2;
const AMPLITUDE = 0.2;

const tone = (gain: number, turn = 0) =>
  Float32Array.from(
    { length: 2048 },
    (_, at) => gain * Math.sin((at * 2 * Math.PI * 440) / 48_000 + turn),
  );

/** The field once a sound has been on for a while. */
const settled = (left: Float32Array, right: Float32Array) => {
  const power = new Float32Array(FIELD_DIRECTIONS);
  readFieldPower(left, right, power);
  const field = createStereoField();
  for (let frame = 0; frame < 120; frame += 1) {
    field.advance(power, 8);
  }
  return field;
};

const loudest = (heard: Float32Array) => heard.indexOf(Math.max(...heard));
const dbOf = (reach: number) => (1 - reach) * FIELD_FLOOR_DB;

describe('the stereo field', () => {
  it('stands a sound that is the same in both in the middle, at its RMS', () => {
    const one = tone(AMPLITUDE);
    const { heard, aim } = settled(one, one);
    expect(loudest(heard)).toBe(MIDDLE);
    expect(aim()).toBeCloseTo(0.5, 2);
    // Nothing of it at the sides.
    expect(heard[0]).toBe(0);
    expect(heard[LAST]).toBe(0);

    // The tip is the figure the left column prints for the same block.
    let rms = 0;
    const follower = createRmsFollower();
    for (let frame = 0; frame < 400; frame += 1) {
      rms = advanceRms(follower, AMPLITUDE / Math.SQRT2, 8);
    }
    expect(dbOf(heard[MIDDLE])).toBeCloseTo(rms, 0);
  });

  it('goes to the side a sound comes from, and part of the way for part of it', () => {
    const nothing = new Float32Array(2048);
    expect(loudest(settled(tone(AMPLITUDE), nothing).heard)).toBe(0);
    expect(loudest(settled(nothing, tone(AMPLITUDE)).heard)).toBe(LAST);

    const leaning = settled(tone(AMPLITUDE), tone(AMPLITUDE / 2)).heard;
    expect(loudest(leaning)).toBeGreaterThan(0);
    expect(loudest(leaning)).toBeLessThan(MIDDLE);
  });

  it('puts two channels that work against each other at the sides', () => {
    const { heard } = settled(tone(AMPLITUDE), tone(AMPLITUDE, Math.PI));
    expect(heard[MIDDLE]).toBe(0);
    expect(heard[0]).toBeGreaterThan(0.5);
    expect(heard[LAST]).toBeGreaterThan(0.5);
  });

  it('keeps the line it reached, lets it down, and then has nothing to draw', () => {
    const one = tone(AMPLITUDE);
    const field = settled(one, one);
    const top = field.held[MIDDLE];
    const silence = new Float32Array(FIELD_DIRECTIONS);
    for (let ms = 0; ms < 700; ms += 8) {
      expect(field.advance(silence, 8)).toBe(true);
    }
    expect(field.heard[MIDDLE]).toBeLessThan(0.05);
    expect(field.held[MIDDLE]).toBe(top);

    let isMoving = true;
    for (let ms = 0; ms < 6000 && isMoving; ms += 8) {
      isMoving = field.advance(silence, 8);
    }
    expect(isMoving).toBe(false);
    expect(field.held[MIDDLE]).toBe(0);
    expect(field.aim()).toBeUndefined();
  });

  it('has the two levels to go by where there are no samples', () => {
    const power = new Float32Array(FIELD_DIRECTIONS);
    const level = (averageDb: number) => ({
      levelDb: averageDb + 9,
      peakDb: averageDb + 9,
      averageDb,
      isClipping: false,
    });
    levelFieldPower([level(-20), level(-20)], power);
    expect(loudest(power)).toBe(MIDDLE);
    levelFieldPower([level(-20), level(-40)], power);
    expect(loudest(power)).toBeLessThan(MIDDLE / 3);
    levelFieldPower([], power);
    expect(Math.max(...power)).toBe(0);
  });
});
