/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { createSceneSlope } from '../../../renderer/graph/sceneSlope';

/**
 * The graph's slope on what a scene hears (Ivan, 2026-12-08: "make slope
 * available for plus scenes in graph"): the analyser's own rule, so a tower
 * and the line beside it agree.
 */

const MIN = -20;
const MAX = 20;

const points = (level: number) =>
  [125, 250, 500, 1000, 2000, 4000, 8000].map((x) => ({ x, y: level }));

it('passes the spectrum through untouched with the slope off', () => {
  const given = points(-5);
  expect(createSceneSlope().apply(given, 0, MIN, MAX, 16)).toBe(given);
});

it('tips each octave by the slope, pivoting at 1 kHz', () => {
  const tipped = createSceneSlope().apply(points(-5), 3, MIN, MAX, 16);
  const at = (x: number) => tipped.find((point) => point.x === x)?.y;
  expect(at(1000)).toBeCloseTo(-5, 6);
  expect(at(2000)).toBeCloseTo(-2, 6);
  expect(at(8000)).toBeCloseTo(4, 6);
  expect(at(500)).toBeCloseTo(-8, 6);
  // The control: off, the same points read flat.
  const flat = createSceneSlope().apply(points(-5), 0, MIN, MAX, 16);
  expect(flat.every((point) => point.y === -5)).toBe(true);
});

it('leaves silence on the floor rather than drawing a rising diagonal', () => {
  const tipped = createSceneSlope().apply(points(MIN), 6, MIN, MAX, 16);
  expect(tipped.every((point) => point.y === MIN)).toBe(true);
});

it('lets the whole spectrum down at once when the treble would pass the top, and gives it back slowly', () => {
  const slope = createSceneSlope();
  // 8 kHz at 18 dB tipped by 6 dB/oct wants 36: 16 over the top.
  const loud = points(18);
  const tipped = slope.apply(loud, 6, MIN, MAX, 16);
  expect(Math.max(...tipped.map((point) => point.y))).toBeCloseTo(MAX, 6);
  // Quiet music no longer needs the room: it comes back over seconds, not at once.
  const quiet = slope.apply(points(-15), 6, MIN, MAX, 16);
  const at1k = quiet.find((point) => point.x === 1000)?.y ?? 0;
  expect(at1k).toBeLessThan(-15 - 10);
  let later = 0;
  for (let step = 0; step < 1200; step += 1) {
    later =
      slope
        .apply(points(-15), 6, MIN, MAX, 16)
        .find((point) => point.x === 1000)?.y ?? 0;
  }
  expect(later).toBeCloseTo(-15, 1);
});
