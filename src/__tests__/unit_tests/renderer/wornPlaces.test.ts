/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import SHIPPED_LOOKS from 'renderer/dress/shippedLooks';
import {
  boxIn,
  WORN_PLACES,
  WORN_WINDOW,
  type TBox,
} from 'renderer/dress/wornPlaces';

/** Every loose piece is shown where it is worn, never alone (Ivan, 2026-12-26). */

const WHOLE: TBox = [0, 0, WORN_WINDOW.width, WORN_WINDOW.height];
const isInside = (box: TBox, other: TBox) =>
  box[0] >= other[0] &&
  box[1] >= other[1] &&
  box[0] + box[2] <= other[0] + other[2] &&
  box[1] + box[3] <= other[1] + other[3];
/** How much of a box another one shows. */
const seen = (box: TBox, other: TBox) =>
  (Math.max(
    0,
    Math.min(box[0] + box[2], other[0] + other[2]) - Math.max(box[0], other[0]),
  ) *
    Math.max(
      0,
      Math.min(box[1] + box[3], other[1] + other[3]) -
        Math.max(box[1], other[1]),
    )) /
  (box[2] * box[3]);

describe.each(Object.entries(WORN_PLACES))('a %s', (_kind, place) => {
  it('is framed inside the window, its tile inside the large view', () => {
    expect(isInside(place.view, WHOLE)).toBe(true);
    expect(isInside(place.tile, place.view)).toBe(true);
    // The large view is five by three, as the box it fills is.
    expect(place.view[2] / place.view[3]).toBeCloseTo(5 / 3, 1);
  });

  it('is on view where it is laid, with its own shape kept', () => {
    place.laid.forEach(({ from, to }) => {
      expect(seen(to, place.view)).toBeGreaterThan(0.55);
      expect(isInside(from, [0, 0, place.size.width, place.size.height])).toBe(
        true,
      );
      expect(from[2] / from[3] / (to[2] / to[3])).toBeCloseTo(1, 1);
    });
  });
});

it('places a box of the window in percents of another', () => {
  expect(boxIn([10, 20, 50, 40], [0, 0, 100, 200])).toEqual({
    left: '10%',
    top: '10%',
    width: '50%',
    height: '20%',
  });
});

describe('what comes with the app', () => {
  const kinds = SHIPPED_LOOKS.map(({ kind }) => kind);
  const count = (kind: string) => kinds.filter((each) => each === kind).length;

  it('is five or six themes and two or three of each other kind', () => {
    expect(count('theme')).toBe(6);
    ['graph', 'scene', 'knob', 'slider', 'wave', 'meter', 'rack'].forEach(
      (kind) => {
        expect(count(kind)).toBeGreaterThanOrEqual(2);
        expect(count(kind)).toBeLessThanOrEqual(3);
      },
    );
  });

  it('names each in the twelve languages', () => {
    SHIPPED_LOOKS.forEach(({ names }) => {
      expect(Object.keys(names).sort()).toEqual(
        'de en es fr hi it ja ko pt ru zh zh-Hant'.split(' '),
      );
    });
  });
});
