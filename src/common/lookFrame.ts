/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** A thin line all the way round, in from the edge's outer side. */
export interface ILookFrameLine {
  colour: string;
  inset: number;
  width: number;
  radius: number;
}

/** A material laid in nine: its corners as they are, its sides led along. */
export interface ILookFramePicture {
  /** The file, by its name beside `frame.json`. */
  name: string;
  /** How long its side is, and how much of it is a corner. */
  size: number;
  slice: number;
  repeat: 'stretch' | 'round';
}

/** The page's four sides, in the order CSS names them. */
export interface ILookFrameSides {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/**
 * The edge a theme's devices stand in: one for the theme, the same round every
 * page, laid by the app so that no page can bring another (Ivan, 2026-12-23:
 * "I don't like the different wrappers on different filters, each theme needs
 * to be consistent ... a unique wrapper shape on all filters for each theme").
 * Lengths are in the drawing's units.
 */
export interface ILookFrame {
  /**
   * What it takes of the page's room at each side; the drawing stands inside.
   * A console has an armrest along its foot, a book a spine at its left.
   */
  depth: ILookFrameSides;
  /** Its outer corner. */
  radius: number;
  /** What stands outside the line, to the outer side. */
  rim?: string;
  line?: ILookFrameLine;
  picture?: ILookFramePicture;
}

const COLOUR = /^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/i;
const PICTURE = /^[a-z][a-z0-9-]{0,40}\.(?:webp|png)$/;
/** No edge is wider than this: a page's own controls begin right after it. */
const LONGEST = 40;
/** A corner may hang over the page: snow, a strip of tape. */
const LONGEST_SLICE = 200;
const LARGEST_PICTURE = 2000;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const colourOf = (value: unknown): string | undefined =>
  typeof value === 'string' && COLOUR.test(value) ? value : undefined;

const lengthOf = (value: unknown, most = LONGEST): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(most, Math.max(0, value))
    : 0;

/** One number for all four, or four: top, right, bottom, left. */
const sidesOf = (value: unknown): ILookFrameSides => {
  const [top, right, bottom, left] = Array.isArray(value)
    ? value.map((side) => lengthOf(side))
    : Array.from({ length: 4 }, () => lengthOf(value));
  return {
    top: top ?? 0,
    right: right ?? 0,
    bottom: bottom ?? 0,
    left: left ?? 0,
  };
};

const pictureOf = (
  value: Record<string, unknown>,
  onSecond: boolean,
): ILookFramePicture | undefined => {
  const named = (onSecond ? value.picture_second : undefined) ?? value.picture;
  const size = lengthOf(value.picture_size, LARGEST_PICTURE);
  const slice = lengthOf(value.slice, LONGEST_SLICE);
  if (
    typeof named !== 'string' ||
    !PICTURE.test(named) ||
    slice <= 0 ||
    size < 2 * slice
  ) {
    return undefined;
  }
  return {
    name: named,
    size,
    slice,
    repeat: value.repeat === 'round' ? 'round' : 'stretch',
  };
};

/**
 * A theme's `frame.json` as one of its pages wears it: in the theme's second
 * colour on the pages it names. None where the theme has no frame, or one of
 * a shape this app does not draw.
 */
export const readLookFrame = (
  value: unknown,
  piece: string,
): ILookFrame | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const onSecond =
    Array.isArray(value.second_on) && value.second_on.includes(piece);
  const colour =
    (onSecond ? colourOf(value.second) : undefined) ?? colourOf(value.line);
  const line = colour && {
    colour,
    inset: lengthOf(value.inset),
    width: lengthOf(value.width),
    radius: lengthOf(value.radius),
  };
  const radius = lengthOf(value.rim_radius);
  if (value.shape === 'line' && line) {
    return { depth: sidesOf(0), radius, rim: colourOf(value.rim), line };
  }
  const picture =
    value.shape === 'picture' ? pictureOf(value, onSecond) : undefined;
  return (
    picture && {
      depth: sidesOf(value.depth),
      radius,
      picture,
      ...(line ? { line } : {}),
    }
  );
};
