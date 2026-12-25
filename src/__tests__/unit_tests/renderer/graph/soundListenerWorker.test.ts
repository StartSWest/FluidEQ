/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** @jest-environment node */

import type {
  TFromListener,
  TToListener,
} from '../../../../renderer/graph/listening/listeningMessages';

/**
 * The worker as a browser runs it, its scope and its lines the test's own.
 */
const RATE = 48_000;
const BLOCK = 384;
const BLOCK_MS = 8;

interface ILine {
  onmessage?: (event: { data: unknown }) => void;
}

const told: TFromListener[] = [];
/** What the worker posted to itself, handed over when the test says so. */
let toItself: (() => void)[] = [];
const scope = globalThis as unknown as {
  onmessage: (event: { data: TToListener }) => void;
};
const realChannel = globalThis.MessageChannel;

// A worker is started once in its life, so each test has a new one.
beforeEach(async () => {
  jest.resetModules();
  Object.assign(globalThis, {
    postMessage: (message: TFromListener) => told.push(message),
    addEventListener: () => undefined,
    MessageChannel: class {
      port1: ILine = {};

      port2 = {
        postMessage: () =>
          toItself.push(() => this.port1.onmessage?.({ data: undefined })),
      };
    },
  });
  await import('../../../../renderer/graph/listening/soundListener.worker');
});

afterAll(() => {
  Object.assign(globalThis, { MessageChannel: realChannel });
});

const settle = () => {
  const now = toItself;
  toItself = [];
  now.forEach((run) => run());
};

const frames = () => told.filter(({ kind }) => kind === 'frame');

const start = (size = BLOCK) => {
  told.length = 0;
  toItself = [];
  const blocks: ILine = {};
  scope.onmessage({
    data: {
      kind: 'start',
      blocks: blocks as unknown as MessagePort,
      sampleRate: RATE,
      channels: 2,
    },
  });
  let at = 0;
  return {
    /** `count` blocks of a tone, or of silence, arriving together. */
    arrive: (count: number, amplitude = 0.5) => {
      for (let block = 0; block < count; block += 1) {
        const pcm = new Float32Array(size * 2);
        for (let n = 0; n < size; n += 1) {
          const sample =
            amplitude * Math.sin((2 * Math.PI * 440 * (at + n)) / RATE);
          pcm[n * 2] = sample;
          pcm[n * 2 + 1] = sample;
        }
        at += size;
        blocks.onmessage?.({
          data: { channels: 2, frames: size, pcm: pcm.buffer },
        });
      }
    },
    ask: (music = false, fine = false, figure = false) =>
      scope.onmessage({
        data: { kind: 'ask', parts: { music, fine, figure } },
      }),
  };
};

it('says the axes once, before anything is heard', () => {
  start();
  expect(told.map(({ kind }) => kind)).toEqual(['axes']);
});

it('tells one moment for the blocks a stall held back, the newest', () => {
  const sound = start();
  sound.arrive(1);
  settle();
  sound.ask();
  sound.arrive(9);
  expect(frames()).toHaveLength(1);
  settle();
  const [, last] = frames();
  expect(frames()).toHaveLength(2);
  expect(last.kind === 'frame' && last.frame.audioMs).toBeCloseTo(
    10 * BLOCK_MS,
    6,
  );
});

it('tells no moment twice for hardly any new sound', () => {
  const sound = start(128);
  sound.arrive(1);
  settle();
  told.length = 0;
  // 2.7 ms a block: every third makes the six it waits for.
  Array.from({ length: 9 }).forEach(() => {
    sound.arrive(1);
    settle();
  });
  expect(frames()).toHaveLength(3);
});

it('stops a second after the last asking, and goes on at the next', () => {
  const sound = start();
  // A silence before: sound that begins is told unasked, below.
  sound.arrive(1);
  sound.ask();
  settle();
  told.length = 0;
  Array.from({ length: 200 }).forEach(() => {
    sound.arrive(1);
    settle();
  });
  expect(frames()).toHaveLength(1_000 / BLOCK_MS - 1);
  sound.ask();
  settle();
  expect(frames()).toHaveLength(1_000 / BLOCK_MS);
});

it('tells sound that begins after a silence before anybody asks', () => {
  const sound = start();
  sound.arrive(200, 0);
  settle();
  expect(frames()).toHaveLength(0);
  sound.arrive(1);
  settle();
  expect(frames()).toHaveLength(1);
});

it('measures the music and the fine points while they are asked for', () => {
  const sound = start();
  sound.ask(true, true, true);
  sound.arrive(60);
  settle();
  const [first] = frames();
  expect(first.kind === 'frame' && first.frame.music).toBeDefined();
  expect(first.kind === 'frame' && first.frame.finePoints).toBeDefined();
  expect(first.kind === 'frame' && first.frame.figure).toBeDefined();
  // Only the drawing goes on: the rest is let go a second later.
  for (let tenth = 0; tenth < 12; tenth += 1) {
    sound.ask();
    sound.arrive(13);
    settle();
  }
  const last = frames()[frames().length - 1];
  expect(last.kind === 'frame' && last.frame.graphPoints).toBeDefined();
  expect(last.kind === 'frame' && last.frame.music).toBeUndefined();
  expect(last.kind === 'frame' && last.frame.finePoints).toBeUndefined();
  expect(last.kind === 'frame' && last.frame.figure).toBeUndefined();
});

describe('a drawing that hears it for itself', () => {
  const join = (id: number) => {
    const heard: { kind: string }[] = [];
    const port = {
      postMessage: (message: { kind: string }) => heard.push(message),
      close: jest.fn(),
    };
    scope.onmessage({
      data: { kind: 'join', id, port: port as unknown as MessagePort },
    });
    return { heard, port };
  };

  it('is told the axes as it joins, and every moment with nobody else asking', () => {
    const sound = start();
    const { heard } = join(1);
    expect(heard.map(({ kind }) => kind)).toEqual(['axes']);
    // Past the second a page that has gone silent is waited for.
    Array.from({ length: 200 }).forEach(() => {
      sound.arrive(1);
      settle();
    });
    expect(heard.filter(({ kind }) => kind === 'frame').length).toBeGreaterThan(
      190,
    );
  });

  it('is told no more once it leaves', () => {
    const sound = start();
    const { heard, port } = join(7);
    sound.arrive(1);
    settle();
    scope.onmessage({ data: { kind: 'leave', id: 7 } });
    const before = heard.length;
    sound.arrive(3);
    settle();
    expect(heard).toHaveLength(before);
    expect(port.close).toHaveBeenCalledTimes(1);
  });
});
