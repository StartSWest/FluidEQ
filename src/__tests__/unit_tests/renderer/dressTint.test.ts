/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { tintOf } from 'renderer/dress/dressTint';

/** The colour a theme on view lends to the button that starts the free week. */

const picture = (...parts: [colour: number[], count: number][]) =>
  parts.flatMap(([colour, count]) =>
    Array.from({ length: count }, () => [...colour, 255]).flat(),
  );
const channels = (hex: string | undefined) =>
  [1, 3, 5].map((at) => parseInt((hex ?? '').slice(at, at + 2), 16));
const luminance = (hex: string | undefined) => {
  const [red, green, blue] = channels(hex).map((value) => {
    const part = value / 255;
    return part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

it('is the lit colour, however much wall there is round it', () => {
  const [red, green, blue] = channels(
    tintOf(picture([[52, 40, 34], 900], [[250, 170, 40], 40])),
  );
  expect(red).toBeGreaterThan(green);
  expect(green).toBeGreaterThan(blue);
  expect(blue).toBeLessThan(110);
});

it('is light enough for dark words, and keeps its hue as it is made so', () => {
  const tint = tintOf(picture([[90, 8, 12], 200]));
  expect(luminance(tint)).toBeGreaterThanOrEqual(0.31);
  const [red, green, blue] = channels(tint);
  expect(red - Math.max(green, blue)).toBeGreaterThan(60);
});

it('is none where a picture has no colour to lend', () => {
  expect(tintOf(picture([[120, 121, 120], 400]))).toBeUndefined();
  expect(tintOf([])).toBeUndefined();
});
