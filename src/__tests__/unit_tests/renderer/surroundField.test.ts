/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IChannelLevel } from 'common/channelLevels';
import {
  RING_DIRECTIONS,
  createSurroundField,
  surroundPlaces,
  surroundReach,
} from 'renderer/graph/meter/surroundField';

const FIVE = ['FL', 'C', 'FR', 'LFE', 'SL', 'SR'];
const SEVEN = [...FIVE, 'RL', 'RR'];
const only = (name: string, rms = 0.5): IChannelLevel[] => [
  { name, peak: rms, rms },
];
const FRAME_MS = 8;

/** Frames of one reading until the drawing has come to it. */
const settle = (
  field: ReturnType<typeof createSurroundField>,
  levels: IChannelLevel[],
) => {
  for (let at = 0; at < 200; at += 1) {
    field.advance(levels, FRAME_MS);
  }
};

/** The direction the shape reaches furthest in, once it has settled. */
const loudestOf = (names: readonly string[], speaker: string): number => {
  const field = createSurroundField(names);
  settle(field, only(speaker));
  const reach = new Float32Array(RING_DIRECTIONS);
  surroundReach(field.places, field.heard, reach);
  const degrees = reach.indexOf(Math.max(...reach)) * (360 / RING_DIRECTIONS);
  return degrees > 180 ? degrees - 360 : degrees;
};

it('puts each speaker where it stands, the surrounds of 5.1 behind the shoulders', () => {
  const at = (names: readonly string[]) =>
    Object.fromEntries(
      surroundPlaces(names).map(({ name, degrees }) => [name, degrees]),
    );
  expect(at(SEVEN)).toEqual({
    FL: -30,
    C: 0,
    FR: 30,
    SL: -90,
    SR: 90,
    RL: -150,
    RR: 150,
  });
  expect(at(FIVE)).toEqual({ FL: -30, C: 0, FR: 30, SL: -110, SR: 110 });
});

it.each([
  ['FL', -30],
  ['C', 0],
  ['FR', 30],
  ['SL', -90],
  ['SR', 90],
  ['RL', -150],
  ['RR', 150],
])('reaches towards %s when it alone sounds', (speaker, degrees) => {
  expect(loudestOf(SEVEN, speaker)).toBe(degrees);
});

it('gives the subwoofer no direction', () => {
  const field = createSurroundField(SEVEN);
  settle(field, only('LFE'));
  const reach = new Float32Array(RING_DIRECTIONS);
  surroundReach(field.places, field.heard, reach);
  expect(field.low()).toBeGreaterThan(0.8);
  expect(Math.max(...reach)).toBe(0);
});

it('reads a full-scale sine at the rim and half the floor half way', () => {
  const field = createSurroundField(SEVEN);
  settle(field, only('C', Math.SQRT1_2));
  expect(field.heard[1]).toBeCloseTo(1, 3);
  settle(field, only('C', Math.SQRT1_2 * 10 ** (-24 / 20)));
  expect(field.heard[1]).toBeCloseTo(0.5, 3);
});

it('falls to nothing once the sound is gone', () => {
  const field = createSurroundField(SEVEN);
  settle(field, only('C'));
  expect(field.heard[1]).toBeGreaterThan(0.8);
  let frames = 0;
  while (field.advance([], FRAME_MS)) {
    frames += 1;
    expect(frames).toBeLessThan(2_000);
  }
  expect(field.heard[1]).toBe(0);
});
