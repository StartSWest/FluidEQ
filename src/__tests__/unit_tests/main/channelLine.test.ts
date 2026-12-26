/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Each channel's level goes from main straight to the thread that draws it, so
 * that a theme's meter shows them on while the window is held by the change of
 * theme (Ivan, 2026-12-25: "que sea fluido no se pare y sea real").
 */

import { EventEmitter } from 'events';
import type { IChannelLevel } from 'common/channelLevels';
import startChannelLines, { tellSongLines } from 'main/channelLine';
import { createEngineChannelReads } from 'main/engineChannelReads';
import type { IChannelSource } from 'main/engineChannelReads';

type THandler = (event: unknown, endpoint: unknown) => void;
const mockHandlers = new Map<string, THandler>();
jest.mock('electron', () => ({
  ipcMain: {
    on: (channel: string, handler: THandler) =>
      mockHandlers.set(channel, handler),
    removeListener: jest.fn(),
  },
}));
jest.mock('electron-log', () => ({ warn: jest.fn() }));

class Port extends EventEmitter {
  postMessage = jest.fn();

  start = jest.fn();

  close = jest.fn(() => {
    this.emit('close');
  });
}

const mainFrame = {};
const page = { mainFrame };
const outputs = {
  take: jest.fn((): IChannelLevel[] | null | undefined => undefined),
  leave: jest.fn(),
};
startChannelLines(() => ({ webContents: page }), outputs);
const open = (endpoint: unknown, senderFrame: unknown = mainFrame) => {
  const port = new Port();
  mockHandlers.get('channel-line')?.(
    { sender: page, senderFrame, ports: [port] },
    endpoint,
  );
  return port;
};
const levels = (peak: number): IChannelLevel[] => [
  { name: 'FL', peak, rms: peak / 2 },
  { name: 'C', peak: 0, rms: 0 },
  { name: 'FR', peak: 0, rms: 0 },
];

beforeEach(() => jest.clearAllMocks());

describe('a line to a drawing', () => {
  it('is told a song’s channels as they come, until it closes', () => {
    const port = open(null);
    tellSongLines({ levels: levels(0.5), isPlaying: true });
    expect(port.postMessage.mock.calls).toEqual([[levels(0.5)]]);
    expect(outputs.take).not.toHaveBeenCalled();
    port.emit('close');
    tellSongLines({ levels: levels(0.6), isPlaying: true });
    expect(port.postMessage).toHaveBeenCalledTimes(1);
  });

  it('is answered with an output’s when it asks, and lets it go as it closes', () => {
    const port = open('{A}');
    tellSongLines({ levels: levels(0.5), isPlaying: true });
    port.emit('message', { data: null });
    expect(outputs.take).toHaveBeenLastCalledWith(port, '{A}');
    // Nothing new was heard: nothing is said.
    expect(port.postMessage).not.toHaveBeenCalled();
    outputs.take.mockReturnValueOnce(levels(0.7));
    port.emit('message', { data: null });
    expect(port.postMessage.mock.calls).toEqual([[levels(0.7)]]);
    port.emit('close');
    expect(outputs.leave).toHaveBeenCalledWith(port);
  });

  it('breaks nothing where the drawing is gone, and is not told again', () => {
    const gone = open(null);
    const other = open(null);
    gone.postMessage.mockImplementation(() => {
      throw new Error('closed');
    });
    tellSongLines({ levels: levels(0.5), isPlaying: true });
    tellSongLines({ levels: levels(0.5), isPlaying: true });
    expect(gone.postMessage).toHaveBeenCalledTimes(1);
    expect(other.postMessage).toHaveBeenCalledTimes(2);
    other.close();
  });

  it('is opened for the window’s own page alone', () => {
    const framed = open(null, {});
    const odd = open(7);
    expect(framed.close).toHaveBeenCalled();
    expect(odd.close).toHaveBeenCalled();
    tellSongLines({ levels: levels(0.5), isPlaying: true });
    expect(framed.postMessage).not.toHaveBeenCalled();
    expect(odd.postMessage).not.toHaveBeenCalled();
  });
});

describe('two who read one output', () => {
  const start = () => {
    const source: IChannelSource = {
      endpoint: '{A}',
      supportsChannels: true,
      channels: new Map(),
    };
    const engine = { ask: jest.fn(), letGo: jest.fn() };
    return {
      source,
      engine,
      reads: createEngineChannelReads(new Set([source]), engine),
    };
  };
  const [held, line] = [{}, {}];

  it('are both given each answer, once', () => {
    const { reads, source } = start();
    expect(reads.take(held, '{A}')).toBeUndefined();
    expect(reads.take(line, '{A}')).toBeUndefined();
    reads.heard(source, levels(0.5));
    expect(reads.take(line, '{A}')).toEqual(levels(0.5));
    expect(reads.take(held, '{A}')).toEqual(levels(0.5));
    expect(reads.take(line, '{A}')).toBeUndefined();
    // The held window comes back to what sounds now, not to what it missed.
    reads.heard(source, levels(0.9));
    reads.heard(source, levels(0.1));
    expect(reads.take(held, '{A}')).toEqual(levels(0.1));
  });

  it('keep the engine measuring until the last of them is gone', () => {
    const { reads, engine } = start();
    reads.take(held, '{A}');
    reads.take(line, '{A}');
    reads.leave(held);
    expect(engine.letGo).not.toHaveBeenCalled();
    reads.leave(line);
    expect(engine.letGo).toHaveBeenCalledTimes(1);
  });
});
