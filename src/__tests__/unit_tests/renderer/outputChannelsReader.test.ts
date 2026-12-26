/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What a theme's own drawing under the outputs is told: left and right always,
 * and each speaker only while there are any to show in their place.
 */

import type { IChannelLevel } from 'common/channelLevels';
import type { IShownChannels } from 'renderer/audio/channelReader';
import startFrontColumnReader from 'renderer/device/readers/frontColumn';
import type { IFrontSound } from 'renderer/device/readers/frontLevels';
import { LEVEL_FLOOR_DB } from 'renderer/graph/outputLevel';

const NAMES = ['FL', 'C', 'FR', 'LFE', 'SL', 'SR'];
const side = { peakDb: -12, levelDb: -12, rmsDb: -18, isClipping: false };
const sound = {
  frame: () => undefined,
  published: () => ({ outputLevels: [side, side] }),
} as unknown as IFrontSound;

const startOutputReader = (channels: () => IShownChannels | undefined) =>
  startFrontColumnReader({ ...sound, channels });

const shownWith = (read: () => readonly IChannelLevel[] | undefined) => {
  const leave = jest.fn();
  const shown: IShownChannels = { source: 'song', names: NAMES, read, leave };
  return { shown, leave };
};
const only = (name: string, peak: number): IChannelLevel[] =>
  NAMES.map((each) => ({
    name: each,
    peak: each === name ? peak : 0,
    rms: 0,
  }));
const arrayOf = (reading: unknown) => [...(reading as Float32Array)];

it('tells left and right, and nothing of channels there are not', () => {
  const read = startOutputReader(() => undefined);
  read(0, true);
  const reading = read(8, true);
  expect(arrayOf(reading.level)).toHaveLength(2);
  expect(reading).not.toHaveProperty('channels');
  expect(reading).not.toHaveProperty('channelPeaks');
});

it('tells each in the order of the names, up at once and down eased', () => {
  let levels: IChannelLevel[] = only('SL', 0.5);
  const { shown } = shownWith(() => levels);
  const read = startOutputReader(() => shown);
  read(0, true);
  const up = read(8, true);
  const at = NAMES.indexOf('SL');
  expect(arrayOf(up.channels)[at]).toBeCloseTo(20 * Math.log10(0.5), 3);
  expect(arrayOf(up.channels).filter((db) => db > LEVEL_FLOOR_DB)).toHaveLength(
    1,
  );
  levels = only('SL', 0);
  const down = read(24, true);
  const fallen = arrayOf(down.channels)[at];
  expect(fallen).toBeLessThan(arrayOf(up.channels)[at]);
  expect(fallen).toBeGreaterThan(-20);
  // The held peak is where it was.
  expect(arrayOf(down.channelPeaks)[at]).toBeCloseTo(arrayOf(up.channels)[at]);
  // What was handed over is the drawing's to keep.
  expect(arrayOf(up.channels)[at]).toBeCloseTo(20 * Math.log10(0.5), 3);
});

it('goes back to left and right with the channels, and to others anew', () => {
  const first = shownWith(() => only('C', 0.5)).shown;
  const second = shownWith(() => only('FL', 0.5)).shown;
  let now: IShownChannels | undefined = first;
  const read = startOutputReader(() => now);
  read(0, true);
  expect(arrayOf(read(8, true).channels)[1]).toBeGreaterThan(-10);
  now = undefined;
  expect(read(16, true)).not.toHaveProperty('channels');
  now = second;
  expect(arrayOf(read(24, true).channels).slice(0, 2)).toEqual([
    expect.closeTo(20 * Math.log10(0.5), 3),
    LEVEL_FLOOR_DB,
  ]);
});

it('says so when what sounds is something else', () => {
  const { shown, leave } = shownWith(() => undefined);
  const read = startOutputReader(() => shown);
  for (let now = 0; now <= 960; now += 16) {
    read(now, true);
  }
  expect(leave).not.toHaveBeenCalled();
  for (let now = 976; now <= 1200; now += 16) {
    read(now, true);
  }
  expect(leave).toHaveBeenCalledTimes(1);
});
