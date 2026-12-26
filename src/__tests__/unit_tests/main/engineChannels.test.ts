/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { EventEmitter } from 'events';
import net from 'net';
import { ipcMain } from 'electron';
import { ENGINE_CHANNELS_CHANNEL } from 'common/channelLevels';
import { ENGINE_PREAMP_CHANNEL } from 'common/enginePreamp';
import startEngineAnalysisPipe from 'main/engineAnalysisPipe';
import { decodeEngineChannels } from 'main/engineChannels';

import onWindows from '../../utils/onWindows';

jest.mock('electron', () => ({ ipcMain: { handle: jest.fn() } }));
jest.mock('net', () => ({ createServer: jest.fn() }));
jest.mock('electron-log', () => ({ warn: jest.fn() }));

// The audio service's pipe is Windows'.
onWindows();

/** The very bytes `channel_meter_test.cpp` holds the engine to. */
const packetOf = (
  channels: number,
  mask: number,
  peaks: readonly number[],
  rms: readonly number[],
): Buffer => {
  const packet = Buffer.alloc(76);
  packet.writeUInt32LE(0x4c514546, 0);
  packet.writeUInt32LE(channels, 4);
  packet.writeUInt32LE(mask, 8);
  peaks.forEach((peak, at) => packet.writeFloatLE(peak, 12 + at * 4));
  rms.forEach((level, at) => packet.writeFloatLE(level, 44 + at * 4));
  return packet;
};
const PEAKS = [0.5, 0.25, 1, 0.75, 0.125, 0.0625];
const RMS = [0.25, 0.125, 0.5, 0.375, 0.0625, 0.03125];
const SIDES = packetOf(6, 0x60f, PEAKS, RMS);
const NAMED = [
  { name: 'FL', peak: 0.5, rms: 0.25 },
  { name: 'C', peak: 1, rms: 0.5 },
  { name: 'FR', peak: 0.25, rms: 0.125 },
  { name: 'LFE', peak: 0.75, rms: 0.375 },
  { name: 'SL', peak: 0.125, rms: 0.0625 },
  { name: 'SR', peak: 0.0625, rms: 0.03125 },
];

type TFakeSocket = EventEmitter & { write: jest.Mock; destroy: jest.Mock };
const sockets: TFakeSocket[] = [];
const sender = new EventEmitter();
const OUTPUT = '{12345678-1234-1234-1234-123456789abc}';
const OTHER = '{87654321-4321-4321-4321-cba987654321}';

const startPipe = async () => {
  const server = Object.assign(new EventEmitter(), {
    listen: (_options: unknown, ready: () => void) => ready(),
  });
  jest.mocked(net.createServer).mockReturnValue(server as net.Server);
  await startEngineAnalysisPipe(() => ({ webContents: sender }) as never);
  const accept = jest.mocked(net.createServer).mock.calls[0][0] as unknown as (
    connection: unknown,
  ) => void;
  /** An output's engine, connected; `offers` is what its handshake says. */
  return (endpoint: string, offers: number): TFakeSocket => {
    const socket = Object.assign(new EventEmitter(), {
      write: jest.fn(),
      destroy: jest.fn(),
    });
    sockets.push(socket);
    accept(socket);
    const hello = Buffer.alloc(44);
    hello.write(endpoint);
    hello[39] = offers;
    hello.writeUInt32LE(48000, 40);
    socket.emit('data', hello);
    return socket;
  };
};

const ask = (channel: string, endpoint: string | null): unknown =>
  jest
    .mocked(ipcMain.handle)
    .mock.calls.find(([name]) => name === channel)?.[1](
      { sender } as unknown as Electron.IpcMainInvokeEvent,
      endpoint,
    );
const channelsOf = (endpoint: string | null) =>
  ask(ENGINE_CHANNELS_CHANNEL, endpoint);
const askedOf = (socket: TFakeSocket): number[] =>
  socket.write.mock.calls.map(([bytes]: [Buffer]) => bytes[0]);
const sized = (packet: Buffer): Buffer => {
  const size = Buffer.alloc(4);
  size.writeUInt32LE(packet.length);
  return Buffer.concat([size, packet]);
};

beforeEach(() => jest.clearAllMocks());
afterEach(() => {
  sockets.splice(0).forEach((socket) => socket.emit('close'));
  sender.removeAllListeners();
});

describe('one answer', () => {
  it('names each channel by the mask Windows gave the stream', () => {
    expect(decodeEngineChannels(SIDES)).toEqual(NAMED);
  });

  it('takes a stream with no mask for 5.1 or 7.1 by its count, and no other', () => {
    expect(decodeEngineChannels(packetOf(6, 0, PEAKS, RMS))).toEqual(NAMED);
    expect(
      decodeEngineChannels(packetOf(8, 0, PEAKS, RMS))?.map(({ name }) => name),
    ).toEqual(['FL', 'C', 'FR', 'LFE', 'SL', 'SR', 'RL', 'RR']);
    expect(decodeEngineChannels(packetOf(4, 0, PEAKS, RMS))).toEqual([]);
  });

  it('is nothing where the bytes are not one', () => {
    expect(decodeEngineChannels(SIDES.subarray(0, 75))).toBeUndefined();
    expect(decodeEngineChannels(Buffer.alloc(76))).toBeUndefined();
  });
});

describe('an output with more than two channels', () => {
  it('is measured while it is asked for, and let go of after', async () => {
    const connect = await startPipe();
    const engine = connect(OUTPUT, 7);
    expect(channelsOf(OUTPUT)).toBeUndefined();
    expect(askedOf(engine)).toEqual([4]);
    engine.emit('data', sized(SIDES));
    expect(channelsOf(OUTPUT)).toEqual(NAMED);
    // Nothing new heard: an answer with no bytes, and no reading twice.
    engine.emit('data', Buffer.alloc(4));
    expect(channelsOf(OUTPUT)).toBeUndefined();
    expect(channelsOf(null)).toBeNull();
    expect(askedOf(engine)).toEqual([4, 4, 4, 5]);
    expect(engine.destroy).not.toHaveBeenCalled();
  });

  it('is let go of when another output is looked at', async () => {
    const connect = await startPipe();
    const first = connect(OUTPUT, 7);
    const second = connect(OTHER, 7);
    channelsOf(OUTPUT);
    channelsOf(OTHER);
    expect(askedOf(first)).toEqual([4, 5]);
    expect(askedOf(second)).toEqual([4]);
  });

  it('is let go of when the window goes', async () => {
    const connect = await startPipe();
    const engine = connect(OUTPUT, 7);
    channelsOf(OUTPUT);
    sender.emit('did-start-loading');
    expect(askedOf(engine)).toEqual([4, 5]);
  });

  it('shares its connection with what else is asked of it', async () => {
    const connect = await startPipe();
    const engine = connect(OUTPUT, 7);
    ask(ENGINE_PREAMP_CHANNEL, OUTPUT);
    channelsOf(OUTPUT);
    expect(askedOf(engine)).toEqual([2]);
    const preamp = Buffer.alloc(12);
    preamp.writeUInt32LE(0x50414546, 0);
    engine.emit('data', sized(preamp));
    expect(askedOf(engine)).toEqual([2, 4]);
    engine.emit('data', sized(SIDES));
    expect(channelsOf(OUTPUT)).toEqual(NAMED);
  });
});

it('asks nothing of a stereo output, nor of an engine that does not offer it', async () => {
  const connect = await startPipe();
  const engine = connect(OUTPUT, 3);
  expect(channelsOf(OUTPUT)).toBeNull();
  channelsOf(null);
  expect(engine.write).not.toHaveBeenCalled();
});
