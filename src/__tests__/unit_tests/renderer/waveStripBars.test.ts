/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A strip's bars (`waveStripBars.ts`): as tall as they read, their tip
 * riding whole on top, a ladder's last LED lit by as much as it is reached,
 * and no mark of a peak where nothing has sounded.
 */

import type { IStripBars } from 'common/waveStrip';
import paintBars from 'renderer/waveStripBars';
import type { IStage } from 'renderer/waveStripKit';
import { createStripState } from 'renderer/waveStripReading';

jest.mock('renderer/waveStripPictures', () => ({
  // One device pixel a unit: what is taken of a picture reads in units.
  stripPicture: (_: unknown, __: unknown, width: number, height: number) => ({
    width,
    height,
  }),
}));

interface ILaid {
  from: number;
  shown: number;
  x: number;
  top: number;
  alpha: number;
}

const paint = (level: number, given: Partial<IStripBars>, gone = 0) => {
  const laid: ILaid[] = [];
  const context = {
    globalAlpha: 1,
    drawImage(...at: [unknown, ...number[]]) {
      const [, , from, , shown, x, top] = at;
      laid.push({ from, shown, x, top, alpha: this.globalAlpha });
    },
  };
  const stage: IStage = {
    context: context as unknown as CanvasRenderingContext2D,
    pictures: {} as IStage['pictures'],
    state: createStripState(),
    level: () => level,
    isLight: false,
    width: 40,
    height: 28,
    pixel: 1,
    gone,
  };
  paintBars(stage, {
    kind: 'bars',
    picture: 'ice',
    frames: 1,
    group: 1,
    pitch: 10,
    width: 6,
    inset: 0,
    anchor: 'foot',
    y: 28,
    least: 0,
    reach: 20,
    cap: 0,
    segment: 0,
    isMark: false,
    alpha: 1,
    adds: false,
    ...given,
  });
  expect(context.globalAlpha).toBe(1);
  return laid;
};

const first = (laid: ILaid[]) => laid.filter(({ x }) => x === laid[0].x);
const heightOf = (laid: ILaid[]) =>
  laid.reduce((sum, { shown }) => sum + shown, 0);

describe('a strip’s bars', () => {
  it('stand as tall as they read, on their foot', () => {
    const laid = paint(0.5, {});
    expect(laid).toHaveLength(4);
    laid.forEach((bar) => {
      expect(bar.shown).toBe(10);
      expect(bar.top + bar.shown).toBe(28);
      // What shows is the picture's foot: the grain does not slide.
      expect(bar.from).toBe(10);
    });
    expect(paint(0, {})).toHaveLength(0);
  });

  it('carry their cap whole on the tip at every height', () => {
    [0.3, 0.9].forEach((level) => {
      const [cap, body] = first(paint(level, { cap: 4 }));
      expect(cap).toMatchObject({ from: 0, shown: 4, top: 28 - level * 20 });
      expect(body.top).toBeCloseTo(cap.top + 4);
      expect(body.top + body.shown).toBeCloseTo(28);
    });
  });

  it('reach the same both ways when mirrored', () => {
    const laid = first(
      paint(0.5, { anchor: 'middle', y: 14, reach: 12, cap: 2 }),
    );
    expect(Math.min(...laid.map(({ top }) => top))).toBe(8);
    expect(Math.max(...laid.map(({ top, shown }) => top + shown))).toBe(20);
    expect(heightOf(laid)).toBe(12);
  });

  it('light whole LEDs, and the last by as much as it is reached', () => {
    const [whole, next] = first(paint(0.55, { segment: 4 }));
    expect(whole).toMatchObject({ shown: 8, top: 20, alpha: 1 });
    expect(next).toMatchObject({ shown: 4, top: 16 });
    expect(next.alpha).toBeCloseTo(0.75);
  });

  it('leave one LED at the peak, and none where nothing has sounded', () => {
    const mark = { segment: 4, isMark: true };
    expect(first(paint(0.55, mark))).toEqual([
      expect.objectContaining({ shown: 4, top: 16, from: 8 }),
    ]);
    expect(paint(0, mark)).toHaveLength(0);
  });

  it('go by with the song, and none jumps as one leaves', () => {
    const places = (gone: number) =>
      paint(0.5, {}, gone)
        .map(({ x }) => x)
        .filter((x) => x > 5 && x < 25);
    // Three units of song gone by is every bar three units to the left.
    const still = places(0.001);
    expect(still.length).toBeGreaterThan(0);
    const moved = paint(0.5, {}, 3.001).map(({ x }) => x);
    still.forEach((x) => {
      expect(moved.some((next) => Math.abs(next - (x - 3)) < 0.01)).toBe(true);
    });
    const after = places(10.1);
    places(9.9).forEach((x) => {
      expect(after.some((next) => Math.abs(next - x) < 0.3)).toBe(true);
    });
  });
});
