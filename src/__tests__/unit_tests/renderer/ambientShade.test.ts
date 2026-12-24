/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A scene's flying elements over a white window (`ambientShade.ts`): the black
 * each is drawn as darkens the page by exactly what the stylesheet's greys,
 * inversion and multiply did, in one plain drawing.
 */

import { shadePixels } from '../../../renderer/ambient/ambientShade';

/** `filter: grayscale(1) invert(1)` and `mix-blend-mode: multiply`, on 0..1. */
const byTheStylesheet = (
  [red, green, blue, alpha]: number[],
  page: number,
): number => {
  const grey = (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255;
  const strength = alpha / 255;
  return page * (1 - strength) + strength * page * (1 - grey);
};

const COLOURS = [
  [255, 255, 255, 255],
  [255, 255, 255, 90],
  [240, 180, 60, 200],
  [30, 90, 220, 255],
  [0, 0, 0, 255],
  [255, 0, 0, 0],
];

it('darkens the page by as much as the three passes did', () => {
  COLOURS.forEach((colour) => {
    const pixels = new Uint8ClampedArray(colour);
    shadePixels(pixels);
    expect([...pixels.slice(0, 3)]).toEqual([0, 0, 0]);
    [1, 0.8, 0.35].forEach((page) => {
      const now = page * (1 - pixels[3] / 255);
      // Within the half step an alpha of eight bits rounds by.
      expect(Math.abs(now - byTheStylesheet(colour, page))).toBeLessThan(
        0.5 / 255 + 1e-9,
      );
    });
  });
});

it('turns a white shape into the darkest shade and a black one into none', () => {
  const pixels = new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255]);
  shadePixels(pixels);
  expect([...pixels]).toEqual([0, 0, 0, 255, 0, 0, 0, 0]);
});
