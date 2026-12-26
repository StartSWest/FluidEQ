/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { labToHex, type ILab } from './oklab';
import { labOf } from './windowFill';

/**
 * The inks a DSP graph draws the other side of a pair in, under a window of
 * two colours (`counterInk` and `asideInk` in `dspInks.ts`): the first side
 * wears the second colour, `--active`, so the other wears the first. They
 * were a fixed amber on every theme (Ivan, 2026-12-22: "they should be like
 * primary and sec colors on the theme").
 *
 * Worked out rather than the accent itself: a graph's glass is not the pane
 * an accent is chosen for. A silver receiver's accent is the teal of its own
 * glass, and the exciter's Organic was drawn on it and not seen.
 */
export const PAIR_INKS = ['--dsp-counter', '--dsp-aside'] as const;

/** No darker than this on a dark glass, no lighter than that on a light one. */
const DARK_GLASS_FLOOR = 0.7;
const LIGHT_GLASS_CEILING = 0.55;

/** Two colours nearer than this in OKLab are one line drawn twice. */
const APART = 0.07;

const apart = (one: ILab, other: ILab) =>
  Math.hypot(one.l - other.l, one.a - other.a, one.b - other.b);

/** Both inks, or none where the window's two colours are one. */
export const pairInks = (
  first: string | undefined,
  second: string | undefined,
  isLight: boolean,
): Partial<Record<(typeof PAIR_INKS)[number], string>> => {
  const accent = first === undefined ? undefined : labOf(first);
  const on = second === undefined ? undefined : labOf(second);
  if (!accent || !on || apart(accent, on) < APART) {
    return {};
  }
  if (isLight) {
    const l = Math.min(accent.l, LIGHT_GLASS_CEILING);
    return {
      '--dsp-counter': labToHex({ ...accent, l }),
      '--dsp-aside': labToHex({ ...accent, l: l - 0.13 }),
    };
  }
  const l = Math.max(accent.l, DARK_GLASS_FLOOR);
  return {
    '--dsp-counter': labToHex({ ...accent, l }),
    // Paler as well as lighter, or a strong colour only turns neon.
    '--dsp-aside': labToHex({
      l: Math.min(0.93, l + 0.15),
      a: accent.a * 0.6,
      b: accent.b * 0.6,
    }),
  };
};
