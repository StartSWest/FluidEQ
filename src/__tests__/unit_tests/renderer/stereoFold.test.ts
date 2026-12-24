/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import createPlayedReader from '../../../renderer/dsp/stereoFold';

/** A file whose every channel holds one level of its own. */
const file = (levels: readonly number[], frames = 10) => ({
  numberOfChannels: levels.length,
  getChannelData: (channel: number) =>
    new Float32Array(frames).fill(levels[channel]),
});

const heard = (levels: readonly number[]) => {
  const played = createPlayedReader(file(levels), 4);
  const { channels, from, to } = played.read(5, 8);
  expect(to - from).toBe(3);
  return Array.from({ length: played.channelCount }, (_unused, side) => {
    const [first, ...rest] = channels[side].subarray(from, to);
    rest.forEach((sample) => expect(sample).toBe(first));
    return first;
  });
};

describe('a song measured as the player plays it', () => {
  it('is itself with one channel or two', () => {
    expect(heard([0.5])).toEqual([0.5]);
    expect(heard([0.5, 0.25])).toEqual([0.5, 0.25]);
  });

  it('has a 5.1 song’s voice on both sides, its surrounds on theirs', () => {
    const most = 1 + 2 * Math.SQRT1_2;
    // The centre alone.
    const [left, right] = heard([0, 0, 1, 0, 0, 0]);
    expect(left).toBeCloseTo(Math.SQRT1_2 / most, 5);
    expect(right).toBeCloseTo(left, 6);
    // The left surround alone, and the LFE, which is not played.
    expect(heard([0, 0, 0, 0, 1, 0])[0]).toBeCloseTo(left, 5);
    expect(heard([0, 0, 0, 0, 1, 0])[1]).toBe(0);
    expect(heard([0, 0, 0, 1, 0, 0])).toEqual([0, 0]);
  });

  it.each([3, 4, 5, 6, 7, 8])(
    'reaches full scale and no further with %i channels at full scale',
    (count) => {
      const sides = heard(new Array<number>(count).fill(1));
      sides.forEach((side) => expect(side).toBeCloseTo(1, 6));
    },
  );

  it('is its first two channels where nobody knows the layout', () => {
    expect(heard([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9])).toEqual([
      expect.closeTo(0.1, 6),
      expect.closeTo(0.2, 6),
    ]);
  });
});
