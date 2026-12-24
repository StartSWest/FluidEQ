/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A figure that follows the music, readable: one figure a quarter of a second,
 * and that figure the whole quarter's. Written with every frame, the DSP
 * pages' readings were a blur of digits.
 */

import {
  READING_MS,
  createMeterFall,
  createSteadyReading,
} from 'renderer/dsp/steadyReading';

const FRAME_MS = 16;

/** A value every frame; what was said, and at which frame. */
const said = (
  kind: Parameters<typeof createSteadyReading>[0],
  values: readonly (number | undefined)[],
) => {
  const reading = createSteadyReading(kind);
  const out: { at: number; figure: number }[] = [];
  values.forEach((value, frame) => {
    const figure = reading.sample(frame * FRAME_MS, value);
    if (figure !== undefined) {
      out.push({ at: frame, figure });
    }
  });
  return out;
};

const framesIn = (ms: number) => Math.ceil(ms / FRAME_MS);

describe('a steady reading', () => {
  it('says the first frame at once and then one figure a quarter', () => {
    const second = Array.from({ length: framesIn(1000) }, () => 5);
    const out = said('mean', second);
    expect(out[0]).toEqual({ at: 0, figure: 5 });
    // Control: a figure a frame would be sixty of them.
    expect(out).toHaveLength(
      1 + Math.floor(((framesIn(1000) - 1) * FRAME_MS) / READING_MS),
    );
  });

  it('says the highest of its quarter for a peak and the mean for a level', () => {
    const quarter = framesIn(READING_MS);
    const values = [
      0,
      ...Array.from({ length: quarter }, (_, i) => (i === 3 ? 9 : 1)),
    ];
    expect(said('peak', values)[1]?.figure).toBe(9);
    // The same frames, read as a level: not the peak.
    const mean = said('mean', values)[1]?.figure ?? Number.NaN;
    expect(mean).toBeGreaterThan(1);
    expect(mean).toBeLessThan(2);
  });

  it('keeps the side a swing went to', () => {
    const quarter = framesIn(READING_MS);
    const values = [
      0,
      ...Array.from({ length: quarter }, (_, i) => [1, -3, 2][i % 3] ?? 0),
    ];
    expect(said('farthest', values)[1]?.figure).toBe(-3);
    // Control: the highest of the same frames is on the other side.
    expect(said('peak', values)[1]?.figure).toBe(2);
  });

  it('leaves out what is not a number, and says nothing of a quarter with none', () => {
    const quarter = framesIn(READING_MS);
    const holes = [
      4,
      ...Array.from({ length: quarter }, (_, i) => (i === 2 ? 6 : Number.NaN)),
    ];
    expect(said('mean', holes)[1]?.figure).toBe(6);
    const empty = [4, ...Array.from({ length: quarter * 2 }, () => undefined)];
    expect(said('mean', empty)).toEqual([{ at: 0, figure: 4 }]);
    expect(
      said('peak', [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]),
    ).toEqual([]);
  });

  it('starts again after a reset', () => {
    const reading = createSteadyReading('mean');
    expect(reading.sample(0, 1)).toBe(1);
    expect(reading.sample(FRAME_MS, 7)).toBeUndefined();
    reading.reset();
    // Without the reset this frame is inside the first quarter and says nothing.
    expect(reading.sample(FRAME_MS * 2, 7)).toBe(7);
  });
});

describe("a meter's fall", () => {
  it('rises with the sound at once and falls at its own rate', () => {
    const fall = createMeterFall(20);
    expect(fall.step(0, -30)).toBe(-30);
    expect(fall.step(50, -6)).toBe(-6);
    // 50 ms at 20 dB a second is one decibel, whatever the sound fell to.
    expect(fall.step(100, -60)).toBeCloseTo(-7, 5);
    expect(fall.step(150, -60)).toBeCloseTo(-8, 5);
  });

  it('does not fall all the time a window was away', () => {
    const fall = createMeterFall(20);
    fall.step(0, -6);
    // Five seconds later: a tenth of a second's fall, not a hundred decibels.
    expect(fall.step(5000, -60)).toBeCloseTo(-8, 5);
  });

  it('starts from nothing after a reset', () => {
    const fall = createMeterFall(20);
    fall.step(0, -6);
    fall.reset();
    expect(fall.step(16, -40)).toBe(-40);
  });
});
