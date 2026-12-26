/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import createPlayedReader, {
  foldTrimDb,
} from '../../../renderer/dsp/stereoFold';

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
    // The front pair as loud as it is in the file.
    expect(heard([0.5, 0.25, 0, 0, 0, 0])).toEqual([0.5, 0.25]);
    // The centre alone.
    const [left, right] = heard([0, 0, 1, 0, 0, 0]);
    expect(left).toBeCloseTo(Math.SQRT1_2, 5);
    expect(right).toBeCloseTo(left, 6);
    // The left surround alone, and the LFE, which is not played.
    expect(heard([0, 0, 0, 0, 1, 0])[0]).toBeCloseTo(left, 5);
    expect(heard([0, 0, 0, 0, 1, 0])[1]).toBe(0);
    expect(heard([0, 0, 0, 1, 0, 0])).toEqual([0, 0]);
  });

  it.each([3, 4, 5, 6, 7, 8])(
    'says the most it can reach, which is %i channels at full scale',
    (count) => {
      const levels = new Array<number>(count).fill(1);
      const { most } = createPlayedReader(file(levels), 4);
      heard(levels).forEach((side) => expect(side).toBeCloseTo(most, 5));
      expect(most).toBeGreaterThan(1.7);
    },
  );

  // The same figures as the host's own (`fold_level_test.cpp`): 5.1 reaches
  // 7.66 dB over full scale at most.
  it('is played under its own level only by what its peak goes over', () => {
    const { most } = createPlayedReader(file([0, 0, 0, 0, 0, 0]), 4);
    const mostDb = 20 * Math.log10(1 + 2 * Math.sqrt(0.5));
    expect(foldTrimDb(-2, most)).toBe(0);
    expect(foldTrimDb(3, most)).toBeCloseTo(-3, 12);
    expect(foldTrimDb(30, most)).toBeCloseTo(-mostDb, 6);
  });

  it('is its first two channels where nobody knows the layout', () => {
    expect(createPlayedReader(file(new Array(9).fill(1)), 4).most).toBe(1);
    expect(heard([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9])).toEqual([
      expect.closeTo(0.1, 6),
      expect.closeTo(0.2, 6),
    ]);
  });
});
