/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

import { readSurface } from '../utils/theme';

/**
 * A line's colour along the frequency scale: its own at the low end, the
 * window's second colour at the high one, as the EQ page's graph has always
 * been drawn. Only where the window names the far end (`--dsp-line-end`,
 * `_plainWindow.scss`): a worn theme chose one colour for each line, and
 * keeps it.
 */

type TPaint = string | CanvasGradient;

const HEX = /^#[0-9a-f]{6}$/i;

/** The colour the scale ends on, or nothing where a line is one colour. */
export const scaleEndInk = (): string | undefined => {
  const end = readSurface('--dsp-line-end', '');
  return HEX.test(end) ? end : undefined;
};

const alphaHex = (alpha: number) =>
  Math.round(Math.min(1, Math.max(0, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');

/** A paint from `ink` at `fromX` to the far end's colour at `toX`. */
export const scalePaint = (
  context: CanvasRenderingContext2D,
  fromX: number,
  toX: number,
  ink: string,
  alpha = 1,
): TPaint => {
  const end = scaleEndInk();
  if (!end) {
    return ink;
  }
  const paint = context.createLinearGradient(fromX, 0, toX, 0);
  paint.addColorStop(0, ink);
  paint.addColorStop(1, `${end}${alphaHex(alpha)}`);
  return paint;
};

/** The colour a mark has at `share` of the way along the scale, 0 to 1. */
export const scaleInkAt = (ink: string, share: number): string => {
  const end = scaleEndInk();
  const far = Math.round(Math.min(1, Math.max(0, share)) * 100);
  return end ? `color-mix(in srgb, ${ink}, ${end} ${far}%)` : ink;
};

const channelsOf = (hex: string): number[] =>
  [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

/**
 * The colour of a band standing at `share` of the scale, as the `r, g, b` the
 * canvases add their alpha to; `fallback` where a line is one colour.
 */
export const scaleChannelsAt = (share: number, fallback: string): string => {
  const end = scaleEndInk();
  const start = readSurface('--accent', '');
  if (!end || !HEX.test(start)) {
    return fallback;
  }
  const far = channelsOf(end);
  return channelsOf(start)
    .map((near, index) => Math.round(near + (far[index] - near) * share))
    .join(', ');
};
