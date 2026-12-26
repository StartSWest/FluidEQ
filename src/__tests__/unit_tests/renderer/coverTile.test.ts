/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The square of a song with no cover, on a theme's panel: its initials read on
 * every one of them, whatever the name, it is seen on the panel, and two names
 * still differ.
 */

import { coverFaceOn, coverLean, coverStops } from 'renderer/utils/coverTile';
import {
  contrast,
  intoGamut,
  luminance,
  parseCssColour,
  rgbToLab,
} from 'renderer/utils/oklab';

/** A panel's ground and the words on it: night, middle, pale, and the two worst. */
const PANELS: [string, string, string][] = [
  ['black marble', '#161518', '#fff9ea'],
  ['walnut', '#5a3a22', '#fff6e6'],
  ['a middle blue', '#3a5aa0', '#ffffff'],
  ['brass', '#b99a5a', '#1c1204'],
  ['vellum', '#f0e4c8', '#2a1708'],
  ['white', '#ffffff', '#000000'],
  ['black', '#000000', '#ffffff'],
];
const NAMES = Array.from({ length: 60 }, (_, index) => `Song ${index}`);

const labOf = (hex: string) => rgbToLab(parseCssColour(hex)?.rgb ?? [0, 0, 0]);
const readStop = (stop: string) => {
  const [l, a, b] = (/oklab\(([^)]+)\)/.exec(stop)?.[1] ?? '')
    .split(' ')
    .map(Number);
  return { l, a, b };
};

describe('the square of a song with no cover', () => {
  it.each(PANELS)('reads and is seen on %s', (_name, ground, ink) => {
    const face = coverFaceOn(ground, ink);
    const written = luminance(intoGamut(labOf(ink)));
    NAMES.forEach((name) =>
      coverStops(face, name).forEach((stop) => {
        const lab = readStop(stop);
        expect(
          contrast(luminance(intoGamut(lab)), written),
        ).toBeGreaterThanOrEqual(4.5);
      }),
    );
    // Its far end stands off the panel: a square nobody sees is a hole.
    const own = labOf(ground).l;
    expect(
      Math.max(Math.abs(face.from - own), Math.abs(face.to - own)),
    ).toBeGreaterThan(0.03);
  });

  it('is another colour for another name, and the same for the same', () => {
    const face = coverFaceOn('#f0e4c8', '#2a1708');
    const [one] = coverStops(face, 'Kind of Blue');
    expect(coverStops(face, 'Kind of Blue')[0]).toBe(one);
    const apart = NAMES.map((name) => readStop(coverStops(face, name)[0]));
    const spread = Math.max(...apart.map(({ a }) => a));
    expect(spread - Math.min(...apart.map(({ a }) => a))).toBeGreaterThan(0.05);
  });

  it('leans as far whatever the name', () => {
    const far = NAMES.map((name) => {
      const { a, b } = coverLean(name);
      return Math.hypot(a, b);
    });
    expect(Math.min(...far)).toBeGreaterThan(0);
    expect(Math.max(...far)).toBeCloseTo(Math.min(...far), 6);
  });
});
