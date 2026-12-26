/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A meter that hears by itself is told which channels it shows, and again when
 * the song under it is another: it may hear alone for as long as the next look
 * takes to be drawn, and a line is of one song's channels.
 */

import type { IChannelsJoined } from 'renderer/audio/channelLine';
import { startDevice } from 'renderer/device/deviceClient';

const posted: { kind: string; channels?: IChannelsJoined }[] = [];
class FakeWorker {
  postMessage = jest.fn((message: { kind: string }) => posted.push(message));

  terminate = jest.fn();
}
function FakeChannel() {
  return { port1: {}, port2: {} };
}

beforeEach(() => {
  posted.length = 0;
  Object.assign(globalThis, {
    Worker: FakeWorker,
    MessageChannel: FakeChannel,
  });
  Object.assign(URL, {
    createObjectURL: () => 'blob:',
    revokeObjectURL: jest.fn(),
  });
  Object.assign(HTMLCanvasElement.prototype, {
    transferControlToOffscreen: () => ({}),
  });
});

const joining = (names: string) => {
  const line: IChannelsJoined = {
    port: {} as MessagePort,
    source: 'song',
    names: names.split(' '),
  };
  return { line, join: jest.fn(() => line) };
};
const lines = () =>
  posted.filter(({ kind }) => kind === 'channels').map((each) => each.channels);

it('opens a line only while it hears alone, and another with the song', () => {
  const client = startDevice(
    document.createElement('div'),
    { code: '', pictures: {} },
    { onShown: jest.fn(), onFailed: jest.fn() },
  );
  const five = joining('FL C FR LFE SL SR');
  const seven = joining('FL C FR LFE SL SR RL RR');
  client.channels(five.join);
  expect(five.join).not.toHaveBeenCalled();

  client.hear({} as MessagePort, 'front-column');
  expect(lines()).toEqual([five.line]);
  client.channels(five.join);
  expect(lines()).toHaveLength(1);
  client.channels(seven.join);
  expect(lines()).toEqual([five.line, seven.line]);
  // A stereo one has none.
  client.channels(undefined);
  expect(lines()).toEqual([five.line, seven.line, undefined]);

  client.deafen();
  client.channels(five.join);
  expect(lines()).toHaveLength(3);
});
