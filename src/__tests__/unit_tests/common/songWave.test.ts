/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  isSongWave,
  loudestOf,
  parseSongWave,
  songWaveBars,
  type ISongWave,
} from '../../../common/library/songWave';
import waveBytes from '../../utils/songWaveBytes';

const parsed = (bytes: Uint8Array): ISongWave => {
  const wave = parseSongWave(bytes);
  if (wave === undefined) {
    throw new Error('not a wave');
  }
  return wave;
};

describe('a song’s wave', () => {
  // Four columns of 10 ms: quiet, loud, loud, silent.
  const song = waveBytes({
    lanes: [
      [
        [50, 20],
        [200, 80],
        [100, 60],
        [0, 0],
      ],
    ],
  });

  it('reads what the host wrote', () => {
    const wave = parsed(song);
    expect(wave.columnMs).toBe(10);
    expect(Array.from(wave.heard.peaks)).toEqual([50, 200, 100, 0]);
    expect(Array.from(wave.heard.rms)).toEqual([20, 80, 60, 0]);
    expect(wave.channels).toEqual([]);
    expect(loudestOf([wave.heard])).toBe(200);
  });

  it('takes nothing that is cut short, of another layout or no wave', () => {
    expect(isSongWave(song)).toBe(true);
    expect(isSongWave(song.subarray(0, song.length - 1))).toBe(false);
    expect(isSongWave(new Uint8Array(10))).toBe(false);
    expect(isSongWave(new Uint8Array(200))).toBe(false);
    expect(
      parseSongWave(waveBytes({ lanes: [[[1, 1]]], version: 2 })),
    ).toBeUndefined();
  });

  it('draws the loudest of each stretch and its RMS, against the loudest', () => {
    const wave = parsed(song);
    const bars = songWaveBars(wave, wave.heard, 2, 40, 200);
    expect(bars[0].peak).toBeCloseTo(1);
    expect(bars[0].rms).toBeCloseTo(Math.hypot(20, 80) / Math.SQRT2 / 200);
    expect(bars[1].peak).toBeCloseTo(0.5);
  });

  it('keeps every passage at its time when the length on the bar is another', () => {
    const wave = parsed(song);
    // Tags that say twice the length: the wave takes the first half of the
    // bar, where those moments are, and is never stretched over all of it.
    const bars = songWaveBars(wave, wave.heard, 8, 80, 200);
    expect(bars.map(({ peak }) => peak)).toEqual([0.25, 1, 0.5, 0, 0, 0, 0, 0]);
  });

  it('names the channels a listener knows, the back pair only beside a side one', () => {
    const lane = [[9, 9]] as const;
    const six = parsed(
      waveBytes({
        lanes: Array.from({ length: 7 }, () => lane),
        speakers: [0x1, 0x2, 0x4, 0x8, 0x10, 0x20],
      }),
    );
    expect(six.channels.map(({ name }) => name)).toEqual([
      'L',
      'R',
      'C',
      'LFE',
      'Ls',
      'Rs',
    ]);
    const eight = parsed(
      waveBytes({
        lanes: Array.from({ length: 9 }, () => lane),
        speakers: [0x1, 0x2, 0x4, 0x8, 0x10, 0x20, 0x200, 0x400],
      }),
    );
    expect(eight.channels.map(({ name }) => name).slice(4)).toEqual([
      'Lb',
      'Rb',
      'Ls',
      'Rs',
    ]);
  });
});
