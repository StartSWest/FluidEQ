/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { UPDATE_INTERVAL_MS } from 'renderer/graph/liveSpectrumFrames';
import { prepareStillSong, STILL_SECONDS } from 'renderer/graph/lookStillSong';

/**
 * A still's song always ends (`lookStillSong.ts`). A frame whose drawing
 * threw used to leave the offline render suspended for good: `play` never
 * settled, and the stills generator waited on Waterfall for an hour and
 * three quarters at no CPU (2026-11-29). Now the song plays out and `play`
 * rejects with what the drawing threw.
 */

jest.mock('renderer/studio/publishDemoAudio', () => ({
  readDemoMusic: async () => new Uint8Array(8),
  connectDemoReader: () => ({
    read: () => ({ graphPoints: [{ x: 1, y: 1 }], points: [], waveform: [] }),
  }),
}));

const RATE = 1000;

const music = {
  sampleRate: RATE,
  length: 20 * RATE,
  numberOfChannels: 2,
  getChannelData: () => new Float32Array(20 * RATE).fill(0.5),
} as unknown as AudioBuffer;

/**
 * An offline render as the browser runs one: it stops at every scheduled
 * suspension and goes on only when `resume` is called.
 */
class FakeOfflineContext {
  readonly destination = {};

  private readonly suspensions: { at: number; reached: () => void }[] = [];

  private resumed: (() => void) | undefined;

  /** The graph the song is built from: nodes that connect to nothing. */
  readonly graph = {
    decodeAudioData: async () => music,
    createBufferSource: () => ({
      buffer: undefined,
      loop: false,
      connect: () => undefined,
      start: () => undefined,
    }),
    createGain: () => ({ connect: () => undefined }),
  };

  constructor() {
    Object.assign(this, this.graph);
  }

  suspend(at: number) {
    return new Promise<void>((resolve) => {
      this.suspensions.push({ at, reached: resolve });
    });
  }

  resume() {
    const { resumed } = this;
    this.resumed = undefined;
    resumed?.();
    return Promise.resolve();
  }

  async startRendering() {
    const inOrder = [...this.suspensions].sort((a, b) => a.at - b.at);
    await inOrder.reduce(
      (before, suspension) =>
        before.then(() => {
          const goesOn = new Promise<void>((resolve) => {
            this.resumed = resolve;
          });
          suspension.reached();
          return goesOn;
        }),
      Promise.resolve(),
    );
    return music;
  }
}

beforeAll(() => {
  Object.assign(globalThis, { OfflineAudioContext: FakeOfflineContext });
});

const frameCount = Math.floor((STILL_SECONDS * 1000) / UPDATE_INTERVAL_MS);

it('plays every frame of the still and resolves', async () => {
  // The control: a drawing that never throws hears the whole stretch.
  const song = await prepareStillSong(
    STILL_SECONDS,
    new AbortController().signal,
  );
  let steps = 0;
  await song?.play(() => {
    steps += 1;
  });
  expect(song).toBeDefined();
  expect(steps).toBe(frameCount);
});

it('rejects with what a frame threw instead of waiting for good', async () => {
  const song = await prepareStillSong(
    STILL_SECONDS,
    new AbortController().signal,
  );
  const broken = new Error('the look could not draw');
  let steps = 0;
  await expect(
    song?.play(() => {
      steps += 1;
      if (steps === 3) {
        throw broken;
      }
    }),
  ).rejects.toBe(broken);
  // Nothing more is drawn after the frame that threw.
  expect(steps).toBe(3);
});
