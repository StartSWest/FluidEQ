/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { libraryTileHue } from '../../common/library/artwork';
import {
  contrast,
  intoGamut,
  luminance,
  parseCssColour,
  rgbToLab,
} from './oklab';

/**
 * THE SQUARE DRAWN FOR A SONG WITH NO COVER, ON A THEME'S PANEL (Ivan,
 * 2026-12-24, of the app's own pictures on the themes' pages: "todos los
 * temas need to change things like that"). Its colour comes from the song's
 * name, 58 to 66 % saturated at any hue, and a list of them on vellum or
 * marble was a box of crayons.
 *
 * On a panel it is a piece of that panel's own material, a step lighter or
 * darker, and the name only leans it to one side: two names still differ, and
 * both are the theme's. With no theme's sheet it is what it always was
 * (`_libraryList.scss`).
 */

/**
 * How far a name takes it from the panel's own colour, in OKLab. At 0.055 the
 * list on vellum was the same crayons in pastel.
 */
const LEAN = 0.032;
/** How much of the panel's own colour it keeps. */
const KEEP = 0.9;
/** How far its two ends stand from the panel's lightness. */
const FAR = 0.13;
const NEAR = 0.06;
/** Past the 4.5:1 of any word: its ends are rounded on their way to the sheet. */
const INITIALS_CONTRAST = 4.8;
const HUES = Array.from({ length: 24 }, (_, index) => index * 15);

/** One panel's squares: the lightness of their two ends, and what they keep of its colour. */
export interface ICoverFace {
  from: number;
  to: number;
  a: number;
  b: number;
}

const leanOf = (hue: number) => ({
  a: LEAN * Math.cos((hue * Math.PI) / 180),
  b: LEAN * Math.sin((hue * Math.PI) / 180),
});

const luminanceOf = (hex: string): number =>
  luminance(intoGamut(rgbToLab(parseCssColour(hex)?.rgb ?? [0, 0, 0])));

/** What a panel's squares are made of, with `ink` readable on every one of them. */
export const coverFaceOn = (ground: string, ink: string): ICoverFace => {
  const own = rgbToLab(parseCssColour(ground)?.rgb ?? [0, 0, 0]);
  const written = luminanceOf(ink);
  const [a, b] = [own.a * KEEP, own.b * KEEP];
  const reads = (l: number) =>
    HUES.every((hue) => {
      const lean = leanOf(hue);
      const under = luminance(intoGamut({ l, a: a + lean.a, b: b + lean.b }));
      return contrast(under, written) >= INITIALS_CONTRAST;
    });
  // Towards the ink, where a square stands out as a thing laid on the panel;
  // on a middle tone there is no room that way and it is cut into it instead.
  const toInk = written > luminanceOf(ground) ? 1 : -1;
  const way = reads(own.l + toInk * FAR) ? toInk : -toInk;
  const ends = [NEAR, FAR].map((step) =>
    Math.min(0.98, Math.max(0.04, own.l + way * step)),
  );
  return { from: Math.max(...ends), to: Math.min(...ends), a, b };
};

/** What a name adds, for the square's style. */
export const coverLean = (label: string): { a: number; b: number } =>
  leanOf(libraryTileHue(label));

/** The two ends as colours, for a canvas: what the stylesheet adds up itself. */
export const coverStops = (
  face: ICoverFace,
  label: string,
): [string, string] => {
  const lean = coverLean(label);
  const at = (l: number) => `oklab(${l} ${face.a + lean.a} ${face.b + lean.b})`;
  return [at(face.from), at(face.to)];
};
