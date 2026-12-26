/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { IKaraokeMakerNote } from 'common/karaoke/makerProject';
import {
  INavigatorInks,
  INavigatorSongLayerInput,
  createNavigatorSongLayer,
  paintNavigatorFrame,
} from 'renderer/karaoke/makerNavigatorPaint';

/**
 * Scrolling a song in the Maker was slow because its song strip drew the
 * whole song - the wave and a bar for every note - for each step of the
 * scroll and each tick of the playhead. These hold what fixed it: the song
 * is drawn once and kept, and a frame of the strip costs the same few calls
 * however many notes the song has.
 */

const INKS: INavigatorInks = {
  waveStart: '#010101',
  waveMiddle: '#020202',
  waveEnd: '#030303',
  note: '#040404',
  goldenNote: '#050505',
  freeNote: '#060606',
  windowStart: '#070707',
  windowMiddle: '#080808',
  windowEnd: '#090909',
  windowEdge: '#0a0a0a',
  grip: '#0b0b0b',
  gripLine: '#0c0c0c',
  playhead: '#0d0d0d',
};

const notesOf = (count: number): IKaraokeMakerNote[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `note-${index}`,
    startMs: index * 500,
    endMs: index * 500 + 400,
    targetMidi: 60 + (index % 12),
    kind: 'normal',
  })) as IKaraokeMakerNote[];

/** A context that counts what is asked of it and draws nothing. */
const countingContext = () => {
  const calls: Record<string, number> = {};
  const gradient = { addColorStop: () => undefined };
  const context = new Proxy(
    {},
    {
      get: (_target, name: string) => {
        if (name === 'createLinearGradient') {
          return () => gradient;
        }
        return (...args: unknown[]) => {
          calls[name] = (calls[name] ?? 0) + 1;
          return args.length;
        };
      },
      set: () => true,
    },
  ) as unknown as CanvasRenderingContext2D;
  const total = () => Object.values(calls).reduce((sum, n) => sum + n, 0);
  return { context, calls, total };
};

const layerWith = () => {
  const counting = countingContext();
  const canvas = { width: 0, height: 0, getContext: () => counting.context };
  const layer = createNavigatorSongLayer(() => canvas);
  return { layer, canvas, ...counting };
};

const inputOf = (
  over: Partial<INavigatorSongLayerInput> = {},
): INavigatorSongLayerInput => ({
  width: 800,
  height: 42,
  ratio: 1,
  durationMs: 240_000,
  waveform: [0.1, 0.5, 0.9, 0.4],
  notes: notesOf(480),
  inks: INKS,
  ...over,
});

describe('the song strip keeps the song as a picture', () => {
  it('draws the song once for any number of frames of the same song', () => {
    const { layer, calls, canvas } = layerWith();
    const input = inputOf();
    expect(layer(input)).toBe(canvas);
    // A bar for each of the 480 notes: the song really was drawn.
    expect(calls.fillRect).toBe(480);
    const drawnOnce = { ...calls };

    // Sixty more frames of a scroll: the same song, asked for again as a
    // new object each time, as the strip asks.
    for (let frame = 0; frame < 60; frame += 1) {
      expect(layer({ ...input, inks: { ...INKS } })).toBe(canvas);
    }
    expect(calls).toEqual(drawnOnce);
  });

  it.each<[string, Partial<INavigatorSongLayerInput>]>([
    ['its notes are edited', { notes: notesOf(481) }],
    ['its wave arrives', { waveform: [0.2, 0.2] }],
    ['its length changes', { durationMs: 200_000 }],
    ['the strip is resized', { width: 640 }],
    ['the screen scale changes', { ratio: 1.5 }],
    ['the window changes colour', { inks: { ...INKS, note: '#ffffff' } }],
  ])('draws the song again when %s', (_name, change) => {
    const { layer, calls } = layerWith();
    const input = inputOf();
    layer(input);
    const before = calls.clearRect;
    layer({ ...input, ...change });
    expect(calls.clearRect).toBe(before + 1);
  });

  it('sizes the picture in device pixels', () => {
    const { layer, canvas } = layerWith();
    layer(inputOf({ width: 801, height: 42, ratio: 1.25 }));
    expect([canvas.width, canvas.height]).toEqual([1001, 53]);
  });

  it('gives no picture where a canvas cannot be drawn on, and asks again', () => {
    let context: CanvasRenderingContext2D | null = null;
    const counting = countingContext();
    const layer = createNavigatorSongLayer(() => ({
      width: 0,
      height: 0,
      getContext: () => context,
    }));
    const input = inputOf();
    expect(layer(input)).toBeUndefined();
    context = counting.context;
    expect(layer(input)).toBeDefined();
    expect(counting.calls.fillRect).toBe(480);
  });
});

describe('a frame of the song strip', () => {
  const frameCalls = (song: CanvasImageSource | undefined) => {
    const counting = countingContext();
    paintNavigatorFrame(counting.context, {
      width: 800,
      height: 42,
      ratio: 1,
      song,
      viewportLeft: 100,
      viewportWidth: 60,
      playheadX: 130,
      inks: INKS,
    });
    return counting;
  };

  it('lays the kept picture down once and draws only the window over it', () => {
    const { calls, total } = frameCalls({} as CanvasImageSource);
    expect(calls.drawImage).toBe(1);
    // The window, two grips, two fades and the playhead. The strip made 491
    // calls a frame for a 480-note song when it drew the song each time.
    expect(total()).toBeLessThan(40);
  });

  it('draws the window and the playhead with no picture to lay down', () => {
    const { calls } = frameCalls(undefined);
    expect(calls.drawImage).toBeUndefined();
    expect(calls.roundRect).toBe(3);
    expect(calls.stroke).toBe(2);
  });
});
