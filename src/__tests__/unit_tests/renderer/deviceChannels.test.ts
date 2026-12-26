/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A theme's meter hearing the sound for itself, while the page is held, shows
 * the channels it showed: those main tells it, and until main has, those the
 * page told last.
 */

import type { IChannelLevel } from 'common/channelLevels';
import { hearChannels, type IChannelLine } from 'renderer/audio/channelLine';
import { startEar } from 'renderer/device/deviceEars';
import type { ILiveFrame } from 'renderer/graph/liveFrameReader';
import { LEVEL_FLOOR_DB } from 'renderer/graph/outputLevel';

const NAMES = ['FL', 'C', 'FR', 'LFE', 'SL', 'SR'];
const only = (name: string, peak: number): IChannelLevel[] =>
  NAMES.map((each) => ({
    name: each,
    peak: each === name ? peak : 0,
    rms: 0,
  }));
const heard = {
  points: [],
  graphPoints: [],
  waveform: [],
  channelPeaks: [0.25, 0.25],
  channelAverages: [0.1, 0.1],
} as unknown as ILiveFrame;
const pageTold = {
  channels: Float32Array.from([-9, -9, -9, -9, -9, -9]),
  channelPeaks: Float32Array.from([-6, -6, -6, -6, -6, -6]),
};
const arrayOf = (reading: unknown) => [...(reading as Float32Array)];

/** What main's end has been sent, and says. */
const open = (source: 'song' | 'output') => {
  const port = {
    onmessage: undefined as ((event: unknown) => void) | undefined,
    postMessage: jest.fn(),
    close: jest.fn(),
  };
  const line: IChannelLine = hearChannels({
    port: port as unknown as MessagePort,
    source,
    names: NAMES,
  });
  return {
    port,
    line,
    say: (levels: IChannelLevel[]) => port.onmessage?.({ data: levels }),
  };
};

it('stands on what the page told until main’s first word, and then on main’s', () => {
  const { line, say } = open('song');
  const read = startEar('front-column', line.shown);
  expect(arrayOf(read(heard, 0, 0, pageTold).channels)).toEqual(
    arrayOf(pageTold.channels),
  );
  say(only('C', 0.5));
  const own = read(heard, 16, 16, pageTold);
  expect(arrayOf(own.channels)[1]).toBeCloseTo(20 * Math.log10(0.5), 3);
  expect(arrayOf(own.channels)[0]).toBe(LEVEL_FLOOR_DB);
  expect(arrayOf(own.channelPeaks)).toHaveLength(6);
  // Left and right are the capture's, as they always were.
  expect(arrayOf(own.level)).toHaveLength(2);
});

it('asks for an output’s once a frame, and never for a song’s', () => {
  const output = open('output');
  const readOutput = startEar('front-column', output.line.shown);
  readOutput(heard, 0, 0, {});
  readOutput(heard, 16, 16, {});
  expect(output.port.postMessage).toHaveBeenCalledTimes(2);
  const song = open('song');
  startEar('front-column', song.line.shown)(heard, 0, 0, {});
  expect(song.port.postMessage).not.toHaveBeenCalled();
  song.line.stop();
  expect(song.port.close).toHaveBeenCalled();
});

it('has none for a meter that was told none', () => {
  const read = startEar('front-column');
  const reading = read(heard, 0, 0, {});
  expect(reading).not.toHaveProperty('channels');
  expect(reading).not.toHaveProperty('channelPeaks');
});
