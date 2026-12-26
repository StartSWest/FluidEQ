/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { FrameReader, type IFrameHandlers } from 'main/dspHost/transport';
import {
  CHANNELS_BYTES,
  MAGIC_CHANNELS,
  MAGIC_STATS,
  STATS_BYTES,
  decodeChannels,
} from 'main/dspHost/wire';
import { nameChannels } from 'common/channelLevels';

/**
 * `FeqWireChannelsFrame` as the host lays it out (native/dsp-host/src/wire.h,
 * where the same offsets are asserted): the magic, how many, whether it plays,
 * a word to spare, then eight words each of speakers, peaks and RMS.
 */
const frameOf = (
  channels: readonly (readonly [speaker: number, peak: number, rms: number])[],
  isPlaying = true,
): Buffer => {
  const frame = Buffer.alloc(CHANNELS_BYTES);
  frame.writeUInt32LE(MAGIC_CHANNELS, 0);
  frame.writeUInt32LE(channels.length, 4);
  frame.writeUInt32LE(isPlaying ? 1 : 0, 8);
  channels.forEach(([speaker, peak, rms], channel) => {
    frame.writeUInt32LE(speaker, 16 + channel * 4);
    frame.writeFloatLE(peak, 48 + channel * 4);
    frame.writeFloatLE(rms, 80 + channel * 4);
  });
  return frame;
};

/** A 5.1 FLAC's own order, its surrounds named as the back pair. */
const FIVE_ONE = frameOf([
  [0x1, 0.5, 0.25],
  [0x2, 0.25, 0.125],
  [0x4, 1, 0.5],
  [0x8, 0.75, 0.375],
  [0x10, 0.125, 0.0625],
  [0x20, 0.0625, 0.03125],
]);

const stats = (): Buffer => {
  const frame = Buffer.alloc(STATS_BYTES);
  frame.writeUInt32LE(MAGIC_STATS, 0);
  frame.writeDoubleLE(2.5, 16);
  return frame;
};

const reading = () => {
  const seen = {
    onHandshake: jest.fn(),
    onAck: jest.fn(),
    onTelemetry: jest.fn(),
    onStats: jest.fn(),
    onChannels: jest.fn(),
    onDesynchronised: jest.fn(),
  } satisfies IFrameHandlers;
  return { seen, reader: new FrameReader(seen) };
};

it('reads each channel under its speaker, front to back', () => {
  expect(decodeChannels(FIVE_ONE)?.levels).toEqual([
    { name: 'FL', peak: 0.5, rms: 0.25 },
    { name: 'C', peak: 1, rms: 0.5 },
    { name: 'FR', peak: 0.25, rms: 0.125 },
    { name: 'LFE', peak: 0.75, rms: 0.375 },
    { name: 'SL', peak: 0.125, rms: 0.0625 },
    { name: 'SR', peak: 0.0625, rms: 0.03125 },
  ]);
});

it('tells the rear pair from the sides only where a file has both', () => {
  const level = { peak: 1, rms: 1 };
  const names = (speakers: number[]) =>
    nameChannels(
      speakers,
      speakers.map(() => level),
    ).map(({ name }) => name);
  expect(names([0x1, 0x2, 0x4, 0x8, 0x10, 0x20, 0x200, 0x400])).toEqual([
    'FL',
    'C',
    'FR',
    'LFE',
    'SL',
    'SR',
    'RL',
    'RR',
  ]);
  expect(names([0x1, 0x2, 0x4, 0x8, 0x200, 0x400])).toEqual([
    'FL',
    'C',
    'FR',
    'LFE',
    'SL',
    'SR',
  ]);
});

it('shows no channel whose speaker is not known', () => {
  const level = { peak: 1, rms: 1 };
  expect(nameChannels([0x1, 0x2, 0x1000], [level, level, level])).toEqual([]);
  expect(nameChannels([0x1, 0x1], [level, level])).toEqual([]);
  // The control: the same two, named as they should be.
  expect(nameChannels([0x1, 0x2], [level, level])).toHaveLength(2);
});

it('takes a frame with no channels for a song that has only the two', () => {
  expect(decodeChannels(frameOf([], false))).toEqual({
    levels: [],
    isPlaying: false,
  });
});

it('tells a song that has stopped from one that is silent', () => {
  const silent = [[0x4, 0, 0]] as const;
  expect(decodeChannels(frameOf(silent))?.isPlaying).toBe(true);
  expect(decodeChannels(frameOf(silent, false))?.isPlaying).toBe(false);
});

it('refuses a frame whose words are not levels', () => {
  expect(decodeChannels(frameOf([[0x1, Number.NaN, 0]]))).toBeUndefined();
  expect(decodeChannels(frameOf([[0x1, 0, -1]]))).toBeUndefined();
  const nine = frameOf([]);
  nine.writeUInt32LE(9, 4);
  expect(decodeChannels(nine)).toBeUndefined();
  expect(
    decodeChannels(FIVE_ONE.subarray(0, CHANNELS_BYTES - 1)),
  ).toBeUndefined();
});

it('stays in step with the frames round it, however the pipe cuts them', () => {
  const stream = Buffer.concat([stats(), FIVE_ONE, frameOf([]), stats()]);
  const { seen, reader } = reading();
  for (let at = 0; at < stream.length; at += 37) {
    reader.push(stream.subarray(at, at + 37));
  }
  expect(seen.onStats).toHaveBeenCalledTimes(2);
  expect(
    seen.onChannels.mock.calls.map(([{ levels }]) => levels.length),
  ).toEqual([6, 0]);
  expect(seen.onDesynchronised).not.toHaveBeenCalled();
});
