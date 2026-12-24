/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The edge a theme's devices stand in: one for the theme, the same round every
 * page, laid by the app so that no page can bring another (Ivan, 2026-12-23:
 * "I don't like the different wrappers on different filters, each theme needs
 * to be consistent ... a unique wrapper shape on all filters for each theme").
 * Lengths are in the drawing's units.
 */
export interface ILookFrame {
  /** What stands outside the line, to the drawing's edge. */
  rim: string;
  rimRadius: number;
  /** How far in from the drawing's edge the line stands. */
  inset: number;
  line: string;
  width: number;
  radius: number;
}

const COLOUR = /^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/i;
/** No edge is wider than this: a page's own controls begin right after it. */
const LONGEST = 40;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const colourOf = (value: unknown): string | undefined =>
  typeof value === 'string' && COLOUR.test(value) ? value : undefined;

const lengthOf = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(LONGEST, Math.max(0, value))
    : 0;

/**
 * A theme's `frame.json` as one of its pages wears it: the line is in the
 * theme's second colour on the pages it names. None where the theme has no
 * frame, or one of a shape this app does not draw.
 */
export const readLookFrame = (
  value: unknown,
  piece: string,
): ILookFrame | undefined => {
  if (!isRecord(value) || value.shape !== 'line') {
    return undefined;
  }
  const first = colourOf(value.line);
  if (!first) {
    return undefined;
  }
  const onSecond =
    Array.isArray(value.second_on) && value.second_on.includes(piece);
  return {
    rim: colourOf(value.rim) ?? first,
    rimRadius: lengthOf(value.rim_radius),
    inset: lengthOf(value.inset),
    line: (onSecond ? colourOf(value.second) : undefined) ?? first,
    width: lengthOf(value.width),
    radius: lengthOf(value.radius),
  };
};
