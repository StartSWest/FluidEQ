/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** The audio thread's tap (`pcmCapture.worklet.ts`), run without one. */
type TProcess = (
  inputs: Float32Array[][],
  outputs: Float32Array[][],
) => boolean;
interface IProcessor {
  port: { onmessage?: (event: { data: unknown }) => void };
  process: TProcess;
}

let Processor: new () => IProcessor;

beforeAll(() => {
  Object.assign(globalThis, {
    AudioWorkletProcessor: class {
      port = { postMessage: jest.fn() };
    },
    registerProcessor: (_name: string, made: new () => IProcessor) => {
      Processor = made;
    },
    sampleRate: 48_000,
  });
  // By its whole name: without it a worklet is a file the page fetches.
  jest.requireActual('../../../renderer/remoteAudio/pcmCapture.worklet.ts');
});

const tapped = (more: object) => {
  const blocks: { channels: number; frames: number; pcm: ArrayBuffer }[] = [];
  const processor = new Processor();
  processor.port.onmessage?.({
    data: {
      kind: 'attach',
      port: {
        postMessage: (block: (typeof blocks)[number]) => blocks.push(block),
        close: jest.fn(),
      },
      blockFrames: 256,
      ...more,
    },
  });
  return { blocks, processor };
};

const sounding = [
  new Float32Array(128).fill(0.5),
  new Float32Array(128).fill(0.5),
];

it('says nothing of an input with nothing in it, for the network', () => {
  const { blocks, processor } = tapped({});
  processor.process([sounding], []);
  processor.process([[]], []);
  processor.process([[]], []);
  expect(blocks).toHaveLength(0);
});

it('hears it as silence for a picture, which has to fall to rest', () => {
  const { blocks, processor } = tapped({ hearsSilence: true });
  processor.process([sounding], []);
  processor.process([[]], []);
  processor.process([[]], []);
  processor.process([[]], []);
  expect(blocks.map(({ frames }) => frames)).toEqual([256, 256]);
  const [first, second] = blocks.map(({ pcm }) => new Float32Array(pcm));
  expect(first[0]).toBe(0.5);
  expect(first[256]).toBe(0);
  expect(second.every((sample) => sample === 0)).toBe(true);
});
