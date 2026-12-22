/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A meter with needles tells the truth: on each printed figure the needle
 * stands at that figure, and both instruments stay inside the side bar at
 * every height it can have.
 */

import { dialPlaces, turnAt } from 'renderer/graph/meter/meterObjectDial';
import { levelFraction } from 'renderer/graph/outputLevel';

// A scale whose last decibels are spread, as a VU's are.
const MARKS = [
  { db: -60, turn: -36 },
  { db: -20, turn: -4 },
  { db: -12, turn: 8 },
  { db: 0, turn: 36 },
];
const FACE = { picture: 'face', width: 94, height: 128 };
const BOX = 96;
/** The foot of the bar, which the look's name takes. */
const NAME = 21;

describe("a needle's place", () => {
  it.each(MARKS)('is the printed mark at $db dB', ({ db, turn }) => {
    expect(turnAt(MARKS, levelFraction(db))).toBeCloseTo(turn, 6);
  });

  it('moves evenly between two marks, and only up as the level rises', () => {
    expect(turnAt(MARKS, levelFraction(-6))).toBeCloseTo(22, 6);
    const turns = Array.from({ length: 101 }, (_, i) => turnAt(MARKS, i / 100));
    expect(turns.every((turn, i) => i === 0 || turn > turns[i - 1])).toBe(true);
  });

  it('never leaves the scale', () => {
    expect(turnAt(MARKS, -1)).toBe(-36);
    expect(turnAt(MARKS, 2)).toBe(36);
    // A scale that starts higher holds its needle on its first mark.
    expect(turnAt(MARKS.slice(1), 0)).toBe(-4);
  });
});

describe('two instruments in the side bar', () => {
  it.each([90, 167, 240, 417, 620, 1200])(
    'stand inside it and apart, %i pixels tall',
    (height) => {
      const { scale, at } = dialPlaces({ face: FACE }, BOX, height);
      const [first, second] = at;
      const wide = FACE.width * scale;
      const tall = FACE.height * scale;
      at.forEach(({ x, y }) => {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(x + wide).toBeLessThanOrEqual(BOX);
        expect(y + tall).toBeLessThanOrEqual(height - NAME);
      });
      const isBeside = second.x >= first.x + wide;
      expect(isBeside || second.y >= first.y + tall).toBe(true);
    },
  );

  it('are never drawn larger than they were painted', () => {
    expect(dialPlaces({ face: FACE }, BOX, 1200).scale).toBe(1);
  });

  it('stand side by side where one over the other would be smaller', () => {
    const tall = { ...FACE, height: 176 };
    const { at } = dialPlaces({ face: tall }, BOX, 167);
    expect(at[0].y).toBe(at[1].y);
  });
});
