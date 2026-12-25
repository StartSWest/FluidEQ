/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IDevicePlace } from 'renderer/device/devicePiece';
import { meterFit, meterPlaceOf } from 'renderer/device/meterWindow';

// A meter sold alone is its theme's own column seen through the meter's place.

const place = (
  x: number,
  y: number,
  w: number,
  h: number,
  kind = 'menu',
): IDevicePlace => ({ kind, x, y, w, h });

/** A column as nearly every theme draws it: the hands, and the meter to its foot. */
const column = (height: number) => ({
  width: 124,
  height,
  places: {
    preamp: place(30, 153, 64, 64, 'turn'),
    graph: place(9, 369, 106, 38, 'press'),
    'meter.menu': place(4, 408, 116, height - 414),
  },
});

describe("where a theme's meter stands on its column", () => {
  it('is the place the theme gives it, down to the foot when nothing is under it', () => {
    expect(meterPlaceOf(column(784))).toEqual({ x: 4, y: 408, w: 116, h: 372 });
  });

  it('ends at its own foot where a hand stands under it', () => {
    const { places } = column(784);
    const between = {
      height: 784,
      places: {
        ...places,
        punch: place(20, 640, 44, 44, 'turn'),
        'meter.menu': place(6, 248, 112, 356),
      },
    };
    expect(meterPlaceOf(between)).toEqual({ x: 6, y: 248, w: 112, h: 356 });
  });

  it('takes in the light over a place that is the figures alone', () => {
    const figures = {
      height: 784,
      places: {
        preamp: place(30, 300, 64, 64, 'turn'),
        'meter.menu': place(4, 738, 116, 40),
      },
    };
    // Under the dial and its figure, down to where the figures end.
    expect(meterPlaceOf(figures)).toEqual({ x: 4, y: 402, w: 116, h: 376 });
  });

  it('takes in the scale of one that stands beside the hands, and not its figures', () => {
    const beside = {
      height: 784,
      places: {
        power: place(52, 6, 64, 62, 'press'),
        'meter.menu': place(3, 4, 47, 776),
      },
    };
    expect(meterPlaceOf(beside)).toEqual({ x: 3, y: 4, w: 51, h: 724 });
  });

  it('is none on a column with no meter', () => {
    expect(meterPlaceOf({ height: 784, places: {} })).toBeUndefined();
  });
});

describe('the column a loose meter is cut from', () => {
  const room = { width: 116, height: 300 };

  it('is as high as makes its meter the shape of the room', () => {
    const over = 784 - 372;
    const { H } = meterFit(over).size(room);
    const drawn = meterPlaceOf(column(H));
    expect(drawn && drawn.w / drawn.h).toBeCloseTo(116 / 300, 1);
  });

  it('is asked for at a height of its own before anything is known of it', () => {
    expect(meterFit(undefined).size(room)).toEqual({ H: 784 });
    expect(meterFit(412).size({ width: 0, height: 0 })).toEqual({ H: 784 });
  });

  it('is drawn so that the whole meter fits, wide or high', () => {
    const plan = column(784);
    const scale = (width: number, height: number) =>
      meterFit(412).width({ width, height }, plan) / plan.width;
    // Low: by its height. High: by its width.
    expect(scale(116, 186)).toBeCloseTo(0.5, 2);
    expect(scale(58, 900)).toBeCloseTo(0.5, 2);
  });
});
