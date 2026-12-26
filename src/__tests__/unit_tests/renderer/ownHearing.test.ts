/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { hearSound } from 'renderer/graph/listening/ownHearing';
import type {
  IListenedFrame,
  TToJoined,
} from 'renderer/graph/listening/listeningMessages';

/**
 * A drawing's own thread hearing the sound (`ownHearing.ts`): it follows the
 * page while the page tells it anything, and goes by its own ears as soon as
 * the page falls silent, or once it has listened for long enough.
 */

let now = 0;
const line = () => {
  const port = { onmessage: null, close: jest.fn() } as unknown as MessagePort;
  const say = (data: TToJoined) =>
    port.onmessage?.({ data } as MessageEvent<TToJoined>);
  return { port, say };
};
const moment = (height: number): IListenedFrame => ({
  audioMs: 0,
  reference: undefined,
  points: Float32Array.of(height, height),
  graphPoints: Float32Array.of(height),
  finePoints: undefined,
  waveform: new Float32Array(4),
  channelPeaks: [0.5, 0.4],
  channelAverages: [0.1, 0.1],
  channelSamples: [],
  stereo: undefined,
  music: undefined,
  figure: undefined,
});

beforeEach(() => {
  now = 0;
  jest.spyOn(performance, 'now').mockImplementation(() => now);
});
afterEach(() => jest.restoreAllMocks());

const listening = () => {
  const { port, say } = line();
  const heard: number[] = [];
  const own = hearSound(port, (frame) => heard.push(frame.points[0]?.y));
  say({
    kind: 'axes',
    axes: { points: [100, 200], graphPoints: [100], finePoints: [] },
    sampleRate: 48_000,
  });
  return { own, say, heard, port };
};

it('hands over each moment on the axes it was told once', () => {
  const { say, heard } = listening();
  say({ kind: 'frame', frame: moment(3) });
  say({ kind: 'frame', frame: moment(7) });
  expect(heard).toEqual([3, 7]);
});

it('follows the page while the page tells it, and itself once the page is held', () => {
  const { own, say } = listening();
  expect(own.isOwn()).toBe(false);
  own.pageTold();
  say({ kind: 'frame', frame: moment(1) });
  now = 30;
  expect(own.isOwn()).toBe(false);
  now = 60;
  expect(own.isOwn()).toBe(true);
  own.pageTold();
  expect(own.isOwn()).toBe(false);
});

it('goes by its own ears once they are where the page’s are', () => {
  const { own, say } = listening();
  say({ kind: 'frame', frame: moment(1) });
  now = 700;
  own.pageTold();
  expect(own.isOwn()).toBe(true);
});

it('leaves the line it was given', () => {
  const { own, port } = listening();
  own.stop();
  expect(port.close).toHaveBeenCalledTimes(1);
});
