/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { refuseSilently, type TLookRefuse } from './lookPackRefuse';

/**
 * A THEME'S DRAWN FRAME AND THE SHAPE OF ITS CORNERS (Ivan, 2026-12-22: the
 * themes' limits lifted, "not just the graph but all windows"). A pane's edge
 * was a line or a bevel with one small fitting, the same in all four corners;
 * a gilded frame, a riveted plate or an Art Deco corner could not be said.
 *
 * - `frame`: one picture cut in nine and laid round every pane. `width` is the
 *   band it covers along the sides, and what stands on a pane moves in by it,
 *   so nothing is written over. `reach` is how far its corners come in: the
 *   picture holds its own corners, all four different if it likes, and past
 *   the band its sides are drawn see-through.
 * - `corner`: the shape of the panes' corners, as large as `layout.radius`.
 *
 * Read as the rest of a pack is: what this app cannot use is dropped, and an
 * app that predates both draws the rim and the fitting it always drew.
 */

export const FRAME_REPEATS = ['stretch', 'round'] as const;
export type TFrameRepeat = (typeof FRAME_REPEATS)[number];

export interface IDrawnFrame {
  picture: string;
  /** Another picture for a light window; without one, the same on both. */
  light?: string;
  /** How many px of the picture's edge are drawn across `reach`. */
  slice: number;
  /** The band along a pane's sides, px. */
  width: number;
  /** How far its corners come into the pane, px; the band's width where unsaid. */
  reach: number;
  repeat: TFrameRepeat;
}

export const CORNER_SHAPES = ['round', 'cut', 'notch', 'scoop'] as const;
export type TCornerShape = (typeof CORNER_SHAPES)[number];

export const FRAME_SLICE = [4, 256] as const;
/** Wider, the band took from a 1600 px window the room its own tabs need. */
export const FRAME_WIDTH = [2, 18] as const;
/** The most a frame's corner may come in: past it, it lies on what a pane shows. */
export const FRAME_REACH_MAX = 48;

type TPictures = Record<string, string>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const within = (
  value: unknown,
  [low, high]: readonly [number, number],
): value is number =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value >= low &&
  value <= high;

const isPicture = (value: unknown, pictures: TPictures): value is string =>
  typeof value === 'string' && pictures[value] !== undefined;

/** The drawn frame, or none when any part it cannot do without is wrong. */
export const parseDrawnFrame = (
  value: unknown,
  pictures: TPictures,
  refuse: TLookRefuse = refuseSilently,
): IDrawnFrame | undefined => {
  if (value === undefined) {
    return undefined;
  }
  const at = 'theme.frame.rim.frame';
  if (!isRecord(value)) {
    refuse({ at, wrong: 'not-an-object' });
    return undefined;
  }
  const { picture, slice, width, reach, light, repeat } = value;
  const isDrawn = isPicture(picture, pictures);
  if (!isDrawn) {
    refuse({ at: `${at}.picture`, wrong: 'no-such-picture' });
  }
  const isCut = within(slice, FRAME_SLICE);
  if (!isCut) {
    refuse({ at: `${at}.slice`, wrong: 'out-of-range', range: FRAME_SLICE });
  }
  const isWide = within(width, FRAME_WIDTH);
  if (!isWide) {
    refuse({ at: `${at}.width`, wrong: 'out-of-range', range: FRAME_WIDTH });
  }
  if (!isDrawn || !isCut || !isWide) {
    return undefined;
  }
  const reaches = [width, FRAME_REACH_MAX] as const;
  const isReach = within(reach, reaches);
  if (reach !== undefined && !isReach) {
    refuse({
      at: `${at}.reach`,
      wrong: 'out-of-range',
      range: reaches,
      read: width,
    });
  }
  const how = FRAME_REPEATS.find((option) => option === repeat);
  if (repeat !== undefined && how === undefined) {
    refuse({ at: `${at}.repeat`, wrong: 'not-a-choice', read: 'stretch' });
  }
  const hasLight = isPicture(light, pictures);
  if (light !== undefined && !hasLight) {
    refuse({ at: `${at}.light`, wrong: 'no-such-picture', read: picture });
  }
  return {
    picture,
    slice,
    width,
    reach: isReach ? reach : width,
    repeat: how ?? 'stretch',
    ...(hasLight ? { light } : {}),
  };
};

/** The panes' corner shape; `round` is what no shape says. */
export const parseCornerShape = (
  value: unknown,
  refuse: TLookRefuse = refuseSilently,
): Exclude<TCornerShape, 'round'> | undefined => {
  if (value === undefined || value === 'round') {
    return undefined;
  }
  const shape = CORNER_SHAPES.find((option) => option === value);
  if (shape === undefined || shape === 'round') {
    refuse({ at: 'theme.frame.layout.corner', wrong: 'not-a-choice' });
    return undefined;
  }
  return shape;
};
