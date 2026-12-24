/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { readDeviceRing, ringShare } from '../../../renderer/device/deviceRing';
import { heardOf, readRingLight } from '../../../renderer/device/ringLight';
import type { TDeviceReading } from '../../../renderer/device/devicePiece';

/**
 * The light round a filter's main dial says what that filter does: which of
 * its page's readings, and what is taken of it. A law read wrong is a ring
 * that dances to something that is not there, and it looks just as good.
 */

const heard = (
  asked: unknown,
  readings: Record<string, TDeviceReading>,
  values: Record<string, unknown> = {},
) => {
  const light = readRingLight(asked);
  if (!light) {
    throw new Error('The app did not understand what the theme asked for.');
  }
  return heardOf(light, readings, (hand) => values[hand]);
};

const row = (...values: number[]) => Float32Array.from(values);

const POINTS = 241;
/** A quiet row from 20 Hz to `high`, with one tone in it. */
const toneAt = (hz: number, level: number, high: number) => {
  const line = new Float32Array(POINTS).fill(-90);
  line[Math.round((Math.log(hz / 20) / Math.log(high / 20)) * (POINTS - 1))] =
    level;
  return line;
};

describe('what lights a ring', () => {
  it('is a reading by its name alone, the louder of its channels', () => {
    expect(heard('level', { level: -12 })).toBe(-12);
    expect(heard('level', { level: row(-20, -9) })).toBe(-9);
    expect(heard('level', {})).toBeNaN();
  });

  it('takes the newest of a row, or its mean', () => {
    const sides = row(1, 0.25, 0.5);
    expect(heard({ reading: 'sides', take: 'last' }, { sides })).toBe(0.5);
    expect(
      heard({ reading: 'sides', take: 'mean' }, { sides: row(0, 1, NaN) }),
    ).toBe(0.5);
    expect(heard({ reading: 'sides' }, { sides })).toBe(1);
  });

  it('takes several readings as one', () => {
    const gains = { low: -3, mid: 0, high: 6 };
    const reading = ['low', 'mid', 'high'];
    expect(heard({ reading }, gains)).toBe(6);
    expect(heard({ reading, take: 'mean' }, gains)).toBe(1);
  });

  it('says what a stage added, and nothing while one side is missing', () => {
    const asked = { reading: 'output', less: 'input' };
    const output = row(-20, -10, -30);
    expect(heard(asked, { output, input: row(-26, -11, -30) })).toBe(6);
    expect(heard(asked, { output: -40, input: -52 })).toBe(12);
    expect(heard(asked, { output })).toBeNaN();
  });

  it('hears only the sound round the band in hand', () => {
    const asked = {
      reading: 'spectrum',
      near: { hand: 'freq', low: 20, high: 20000, below: 1 / 3, above: 1 / 3 },
    };
    const spectrum = toneAt(1000, -20, 20000);
    expect(heard(asked, { spectrum }, { freq: 1000 })).toBe(-20);
    expect(heard(asked, { spectrum }, { freq: 4000 })).toBe(-90);
    expect(heard(asked, { spectrum }, { freq: 20000 })).toBe(-90);
    expect(heard(asked, { spectrum })).toBeNaN();
  });

  it('hears only what stands under a corner', () => {
    const asked = {
      reading: 'arrive',
      near: { hand: 'cut', low: 20, high: 4000, below: 12, above: 0 },
    };
    const arrive = toneAt(400, -10, 4000);
    expect(heard(asked, { arrive }, { cut: 600 })).toBe(-10);
    expect(heard(asked, { arrive }, { cut: 90 })).toBe(-90);
    expect(heard(asked, { arrive: row() }, { cut: 90 })).toBeNaN();
  });

  it('is lit by a cut as by a lift of its size, where it is asked to be', () => {
    expect(heard({ reading: 'attack', isSize: true }, { attack: -7 })).toBe(7);
    expect(heard({ reading: 'attack' }, { attack: -7 })).toBe(-7);
  });

  it('is nothing at all when half of a law is not understood', () => {
    [
      7,
      {},
      { reading: ['a', 3] },
      { reading: 'a', take: 'sum' },
      { reading: 'a', less: 4 },
      { reading: 'a', near: { hand: 'freq' } },
    ].forEach((asked) => expect(readRingLight(asked)).toBeUndefined());
  });
});

describe('the way round', () => {
  const look = { manner: 'tube', colours: [[0, '#ffffff']] };

  it('starts at its foot, or where a gain is nothing', () => {
    const asked = { of: 'gain', from: -12, to: 12, look };
    expect(readDeviceRing(asked)?.rest).toBe(0);
    expect(readDeviceRing({ ...asked, rest: 0 })?.rest).toBe(0.5);
  });

  it('runs with a reading that only goes down', () => {
    expect(ringShare(-6, { from: 0, to: -12 })).toBe(0.5);
    expect(ringShare(3, { from: 0, to: -12 })).toBe(0);
  });

  it('has no ring where its law has no sense', () => {
    const asked = { of: { reading: 'a', take: 'sum' }, from: 0, to: 1, look };
    expect(readDeviceRing(asked)).toBeUndefined();
    expect(readDeviceRing({ ...asked, of: 'a' })).toBeDefined();
  });
});
