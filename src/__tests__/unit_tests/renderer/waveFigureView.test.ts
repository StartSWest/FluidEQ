/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  readWaveFigure,
  WAVE_FIGURES,
  type IWaveFigure,
} from 'common/waveFigure';
import type { ILiveFrame } from 'renderer/graph/liveFrameReader';
import { createWaveFigureView } from 'renderer/waveFigureView';

/**
 * Every figure drawn on a canvas that only listens: which numbers it was
 * given, and whether the drawing says it is still moving.
 */
type TCall = { name: string; numbers: number[] };
let calls: TCall[] = [];
const listenTo = (own: Record<string | symbol, unknown> = {}): object =>
  new Proxy(own, {
    get: (target, name) =>
      name in target
        ? target[name]
        : (...args: unknown[]) => {
            calls.push({
              name: String(name),
              numbers: args.flat().filter((arg) => typeof arg === 'number'),
            });
            return name === 'createImageData'
              ? { data: new Uint8ClampedArray(4 * 1024) }
              : listenTo();
          },
    set: (target, name, value) => {
      if (typeof value === 'number') {
        calls.push({ name: String(name), numbers: [value] });
      }
      Reflect.set(target, name, value);
      return true;
    },
  });

const colours = Array.from({ length: 6 }, (_, at) => `#${at + 2}0a0b0`);
const recipeOf = (figure: string, touch?: string): IWaveFigure => {
  const read = [3, 4, 5, 6]
    .map((count) => colours.slice(0, count))
    .map((some) => readWaveFigure({ figure, touch, dark: some, light: some }))
    .find((each) => each !== undefined);
  if (!read) {
    throw new Error(`${figure} was not read`);
  }
  return read;
};

const RATE = 48_000;
const frameAt = (seconds: number, loud: number): ILiveFrame => {
  const samples = Float32Array.from({ length: 2048 }, (_, index) => {
    const at = seconds + (index - 2048) / RATE;
    return (
      loud *
      (0.5 * Math.sin(2 * Math.PI * 70 * at) +
        0.3 * Math.sin(2 * Math.PI * 900 * at) +
        0.1 * Math.sin(2 * Math.PI * 9000 * at))
    );
  });
  return {
    points: [],
    graphPoints: [],
    waveform: [],
    audioMs: seconds * 1000,
    channelPeaks: [loud, loud],
    channelSamples: [samples, samples],
    sampleRate: RATE,
  };
};

const WIDTH = 263;
/** Draws `seconds` of sound; answers what the last frame said of moving. */
const watch = (recipe: IWaveFigure, isLight: boolean, width = WIDTH) => {
  const view = createWaveFigureView();
  const context = listenTo() as CanvasRenderingContext2D;
  let at = 1;
  return (seconds: number, loud: number, stateInk?: string) => {
    let isMoving = false;
    for (let frame = 0; frame < seconds * 30; frame += 1) {
      at += 1 / 30;
      isMoving = view.draw({
        context,
        recipe,
        isLight,
        ratio: 1.5,
        box: { x: 10, y: 10, width, height: 49 },
        stateInk,
        frame: frameAt(at, loud),
        points: [],
        waveform: [],
        deltaMs: 1000 / 30,
      });
    }
    return isMoving;
  };
};

beforeEach(() => {
  calls = [];
  Object.assign(globalThis, {
    Path2D: function Path2D() {
      return listenTo();
    },
  });
  jest
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockImplementation(() => listenTo() as never);
});

afterEach(() => {
  Reflect.deleteProperty(globalThis, 'Path2D');
  jest.restoreAllMocks();
});

const TOUCHED = [
  ['ridge', 'rising'],
  ['scope', 'stitched'],
  ['scope', 'filled'],
  ['lamps', 'round'],
  ['pills', 'rail'],
  ['points', 'square'],
  ['points', 'diamond'],
  ['points', 'flake'],
  ['capsules', 'stitched'],
] as const;
const DRAWN = [
  ...WAVE_FIGURES.map((figure) => [figure, undefined] as const),
  ...TOUCHED,
];

describe("the title bar's figures", () => {
  it.each(DRAWN)(
    '%s (%s) draws real numbers on both windows',
    (figure, touch) => {
      const recipe = recipeOf(figure, touch);
      expect(recipe.touch).toBe(touch);
      [false, true].forEach((isLight) => {
        calls = [];
        const play = watch(recipe, isLight);
        play(0.2, 0);
        play(1, 0.6);
        play(0.2, 0.6, '#ff5a6e');
        expect(calls.length).toBeGreaterThan(200);
        const wrong = calls.filter(({ numbers }) =>
          numbers.some((value) => !Number.isFinite(value)),
        );
        expect(wrong).toEqual([]);
      });
    },
  );

  it.each(WAVE_FIGURES)('%s fits a pane as narrow as it gets', (figure) => {
    const play = watch(recipeOf(figure), false, 60);
    expect(() => play(0.5, 0.6)).not.toThrow();
  });

  it('rests once the last of the music has gone by, and not before', () => {
    const play = watch(recipeOf('deck'), false);
    expect(play(1, 0.6)).toBe(true);
    // The pane holds almost six seconds of song.
    expect(play(4, 0)).toBe(true);
    expect(play(4, 0)).toBe(false);
    expect(play(0.2, 0.6)).toBe(true);
  });

  it.each(WAVE_FIGURES.filter((name) => name !== 'deck' && name !== 'heat'))(
    '%s, which holds no song, rests within three seconds',
    (figure) => {
      const play = watch(recipeOf(figure), false, 640);
      expect(play(1, 0.6)).toBe(true);
      expect(play(1.5, 0)).toBe(true);
      expect(play(1.5, 0)).toBe(false);
      expect(play(0.2, 0.6)).toBe(true);
    },
  );

  it('a paused wave is drawn once and moves nothing', () => {
    const view = createWaveFigureView();
    const isMoving = view.draw({
      context: listenTo() as CanvasRenderingContext2D,
      recipe: recipeOf('lamps'),
      isLight: false,
      ratio: 1,
      box: { x: 0, y: 0, width: 200, height: 49 },
      frame: undefined,
      points: [],
      waveform: [],
      deltaMs: 0,
    });
    expect(isMoving).toBe(false);
    expect(calls.some(({ name }) => name === 'fillRect')).toBe(true);
  });
});
