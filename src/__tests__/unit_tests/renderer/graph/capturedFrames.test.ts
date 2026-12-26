/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  createSoundListener,
  type ISoundListener,
} from '../../../../renderer/graph/listening/soundListener';
import { captureFrames } from '../../../../renderer/graph/listening/capturedFrames';
import type { TToListener } from '../../../../renderer/graph/listening/listeningMessages';
import { connectLiveFrameReader } from '../../../../renderer/graph/liveFrameReader';
import { reportError } from '../../../../renderer/utils/logger';
import { createSoundCursor } from '../../../../common/soundHops';

jest.mock('../../../../renderer/graph/liveFrameReader', () => ({
  ...jest.requireActual('../../../../renderer/graph/liveFrameReader'),
  connectLiveFrameReader: jest.fn(() => ({ read: () => ({ onPage: true }) })),
}));

jest.mock('../../../../renderer/utils/logger', () => ({
  ...jest.requireActual('../../../../renderer/utils/logger'),
  reportError: jest.fn(),
}));

/**
 * The page's side alone: a worker that answers when the test says, and an
 * audio graph that only remembers what it was joined to.
 */
const RATE = 48_000;

class FakeWorker {
  static last: FakeWorker;

  onmessage?: (event: { data: unknown }) => void;

  onerror?: (event: ErrorEvent) => void;

  told: TToListener[] = [];

  terminate = jest.fn();

  constructor() {
    FakeWorker.last = this;
  }

  postMessage(message: TToListener) {
    this.told.push(message);
  }
}

const node = () => {
  const own = {
    connect: jest.fn((next: unknown) => next),
    disconnect: jest.fn(),
    gain: { value: 1 },
    port: { postMessage: jest.fn() },
  };
  return own;
};

const taps: ReturnType<typeof node>[] = [];
const FakeTap = jest.fn(() => {
  const tap = node();
  taps.push(tap);
  return tap;
});

const listening = (channels: 1 | 2 = 2) => {
  const analyser = () => ({
    ...node(),
    fftSize: 2_048,
    context: { sampleRate: RATE, currentTime: 0 },
    getFloatTimeDomainData: jest.fn(),
  });
  const context = {
    sampleRate: RATE,
    currentTime: 0,
    destination: {},
    createGain: jest.fn(node),
    createChannelSplitter: jest.fn(node),
    createAnalyser: jest.fn(analyser),
  };
  const source = node();
  const trackReference: { current: number | undefined } = {
    current: undefined,
  };
  const frames = captureFrames(
    context as unknown as AudioContext,
    source as unknown as AudioNode,
    {
      channelAnalysers: Array.from(
        { length: channels },
        () => ({}) as unknown as AnalyserNode,
      ),
      axis: [],
      cells: [],
      trackReference,
    },
  );
  const worker = FakeWorker.last;
  const answer = (data: unknown) => worker.onmessage?.({ data });
  return {
    context,
    source,
    trackReference,
    frames,
    worker,
    answer,
    asks: () => worker.told.filter(({ kind }) => kind === 'ask'),
  };
};

const pcm = Float32Array.from({ length: 48_000 }, (_value, n) =>
  n % 2 === 0
    ? 0.5 * Math.sin((2 * Math.PI * 440 * (n / 2)) / RATE)
    : 0.25 * Math.sin((2 * Math.PI * 440 * (n / 2)) / RATE),
);
let listener: ISoundListener;
let frame: ReturnType<ISoundListener['frame']>;

beforeEach(() => {
  Object.assign(globalThis, {
    Worker: FakeWorker,
    AudioWorkletNode: FakeTap,
    MessageChannel: jest.fn(() => ({ port1: {}, port2: {} })),
  });
  taps.length = 0;
  listener = createSoundListener(RATE, 2);
  listener.hear({ channels: 2, frames: pcm.length / 2, pcm });
  frame = listener.frame({ music: true, fine: true, figure: true });
});

afterEach(() => {
  Reflect.deleteProperty(globalThis, 'Worker');
  Reflect.deleteProperty(globalThis, 'AudioWorkletNode');
  Reflect.deleteProperty(globalThis, 'MessageChannel');
});

it('has the audio thread hand its samples over, silences too', () => {
  listening();
  expect(taps[0].port.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({
      kind: 'attach',
      blockFrames: 128,
      hearsSilence: true,
    }),
    expect.any(Array),
  );
});

it('has nothing to draw until the first moment comes, and then the newest', () => {
  const { frames, answer } = listening();
  expect(frames.read()).toBeUndefined();
  answer({ kind: 'axes', axes: listener.axes });
  expect(frames.read()).toBeUndefined();
  answer({ kind: 'frame', frame: { ...frame, audioMs: 1 } });
  answer({ kind: 'frame', frame });
  const read = frames.read();
  expect(read?.audioMs).toBe(frame.audioMs);
  expect(read?.graphPoints.map(({ x }) => x)).toEqual(
    listener.axes.graphPoints,
  );
  expect(read?.graphPoints.map(({ y }) => y)).toEqual([
    ...(frame.graphPoints ?? []),
  ]);
  expect(read?.channelPeaks[1]).toBeCloseTo(0.25, 2);
  expect(read?.stereo).toEqual(frame.stereo);
  expect(read?.sampleRate).toBe(RATE);
});

it('draws a silence as no points at all', () => {
  const { frames, answer } = listening();
  answer({ kind: 'axes', axes: listener.axes });
  answer({
    kind: 'frame',
    frame: { ...frame, points: undefined, graphPoints: undefined },
  });
  expect(frames.read()?.points).toHaveLength(0);
  expect(frames.read()?.graphPoints).toHaveLength(0);
});

it('raises the page’s scale to a louder moment, and never lowers it', () => {
  const { frames, answer, trackReference } = listening();
  answer({ kind: 'axes', axes: listener.axes });
  answer({ kind: 'frame', frame: { ...frame, reference: -12 } });
  frames.read();
  expect(trackReference.current).toBe(-12);
  answer({ kind: 'frame', frame: { ...frame, reference: -20 } });
  frames.read();
  expect(trackReference.current).toBe(-12);
});

it('asks ten times a second, whatever the display draws', () => {
  const { frames, context, asks } = listening();
  for (let at = 0; at < 240; at += 1) {
    context.currentTime = at / 240;
    frames.read();
  }
  expect(asks()).toHaveLength(10);
});

it('asks for the music the moment something listens to it', () => {
  const { frames, answer, asks } = listening();
  answer({ kind: 'axes', axes: listener.axes });
  answer({ kind: 'frame', frame });
  const read = frames.read();
  const nothing = { music: false, fine: false, figure: false };
  expect(asks()).toEqual([{ kind: 'ask', parts: nothing }]);
  expect(read?.sound?.music()).toEqual(frame.music);
  expect(read?.readFine?.()).toHaveLength(listener.axes.finePoints.length);
  expect(read?.readFigure?.()).toBe(frame.figure);
  frames.read();
  expect(asks()[1]).toEqual({
    kind: 'ask',
    parts: { music: true, fine: true, figure: true },
  });
  // And not again for as long as it is still wanted.
  read?.sound?.music();
  frames.read();
  expect(asks()).toHaveLength(2);
});

it('reads the sound’s steps on the page for who measures them its own way', () => {
  const { frames, answer, context, source } = listening();
  answer({ kind: 'axes', axes: listener.axes });
  answer({ kind: 'frame', frame });
  const read = frames.read();
  expect(context.createAnalyser).not.toHaveBeenCalled();
  read?.sound?.take(createSoundCursor());
  expect(context.createAnalyser).toHaveBeenCalledTimes(2);
  frames.close();
  // Its tap and the worker's, off the capture that others still read.
  expect(source.disconnect).toHaveBeenCalledTimes(2);
});

it('reads the sound on the page if the worker breaks', () => {
  const { frames, worker } = listening();
  worker.onerror?.({ message: 'gone', preventDefault: jest.fn() } as never);
  expect(worker.terminate).toHaveBeenCalled();
  expect(taps[0].port.postMessage).toHaveBeenCalledWith({ kind: 'close' });
  expect(frames.read()).toEqual({ onPage: true });
  // Once in the log, so that a report shows it.
  expect(jest.mocked(reportError).mock.calls).toEqual([
    [expect.any(String), expect.stringContaining('gone')],
  ]);
});

it('reads it on the page where there are no workers', () => {
  Reflect.deleteProperty(globalThis, 'Worker');
  jest.mocked(connectLiveFrameReader).mockClear();
  const frames = captureFrames({} as AudioContext, {} as AudioNode, {
    channelAnalysers: [],
    axis: [],
    cells: [],
    trackReference: { current: 0 },
  });
  expect(connectLiveFrameReader).toHaveBeenCalledTimes(1);
  expect(frames.read()).toEqual({ onPage: true });
});

it('lets the worker and the tap go with the capture', () => {
  const { frames, worker, source } = listening();
  frames.close();
  expect(worker.terminate).toHaveBeenCalledTimes(1);
  expect(taps[0].disconnect).toHaveBeenCalled();
  expect(source.disconnect).toHaveBeenCalledTimes(1);
});
