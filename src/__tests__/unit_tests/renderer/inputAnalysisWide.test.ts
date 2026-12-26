/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A song with more than two channels measured in the window is measured as the
 * player plays it: its fold, at the level its peaks allow.
 */
import { MessageChannel as NodeMessageChannel } from 'worker_threads';
import { analyzeInputTrack } from 'renderer/dsp/inputNormalizer';

const RATE = 48_000;
const MOST = 1 + 2 * Math.SQRT1_2;

/** The same 1 kHz tone in every channel, over four seconds. */
const decoded = (channels: number, level: number) => {
  const samples = Float32Array.from(
    { length: RATE * 4 },
    (_, index) => level * Math.sin((2 * Math.PI * 1000 * index) / RATE),
  );
  return {
    sampleRate: RATE,
    length: samples.length,
    numberOfChannels: channels,
    getChannelData: () => samples,
  };
};

let file: ReturnType<typeof decoded>;
/** Called with `new`, which hands back the object it returns. */
function FakeAudioContext() {
  return {
    decodeAudioData: () => Promise.resolve(file),
    close: () => Promise.resolve(),
  };
}

beforeEach(() => {
  Object.assign(globalThis, {
    AudioContext: FakeAudioContext,
    MessageChannel: NodeMessageChannel,
  });
});
afterEach(() => {
  Reflect.deleteProperty(globalThis, 'AudioContext');
  Reflect.deleteProperty(globalThis, 'MessageChannel');
});

const measure = async (
  channels: number,
  level: number,
  measureNoise = false,
) => {
  file = decoded(channels, level);
  const analysis = await analyzeInputTrack(new ArrayBuffer(8), {
    sampleRateHint: RATE,
    signal: new AbortController().signal,
    isCancelled: () => false,
    onProgress: () => undefined,
    measureNoise,
  });
  if (!analysis) {
    throw new Error('not measured');
  }
  return analysis;
};

it('reads a 5.1 song that fits as the same music in stereo', async () => {
  const wide = await measure(6, 0.2);
  const stereo = await measure(2, 0.2 * MOST);
  expect(wide.foldTrimDb).toBe(0);
  expect(wide.integratedLufs).toBeCloseTo(stereo.integratedLufs, 5);
  expect(wide.truePeakDbtp).toBeCloseTo(stereo.truePeakDbtp, 5);
  // The control: what it used to read, with room taken for a sum it never makes.
  expect(wide.integratedLufs).toBeGreaterThan(
    (await measure(2, 0.2)).integratedLufs + 7,
  );
});

it('reads one that goes over at full scale, with all of it that much lower', async () => {
  // 0.6 in six channels is 1.45, 3.2 dB over.
  const wide = await measure(6, 0.6, true);
  const loud = await measure(2, 0.6 * MOST, true);
  const over = 20 * Math.log10(0.6 * MOST);
  expect(wide.foldTrimDb).toBeCloseTo(-over, 1);
  expect(wide.truePeakDbtp).toBeCloseTo(0, 9);
  const trim = wide.foldTrimDb ?? 0;
  expect(wide.integratedLufs).toBeCloseTo(loud.integratedLufs + trim, 5);
  expect(wide.maxShortTermLufs).toBeCloseTo(
    (loud.maxShortTermLufs ?? 0) + trim,
    5,
  );
  expect(wide.noise?.floorDbfs).toBeCloseTo(
    (loud.noise?.floorDbfs ?? 0) + trim,
    3,
  );
});

it('leaves a stereo song as it was, with nothing said of a fold', async () => {
  const stereo = await measure(2, 0.9);
  expect(stereo).not.toHaveProperty('foldTrimDb');
  expect(stereo.truePeakDbtp).toBeCloseTo(20 * Math.log10(0.9), 1);
});
