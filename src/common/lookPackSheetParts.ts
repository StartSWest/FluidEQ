/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { HEX_COLOUR } from './lookPackColour';
import type { TLookRefuse } from './lookPackRefuse';

/** What a sheet and its panels are both made of (`lookPackSheet.ts`). */

/** A quiet picture of the material, laid again and again over the ground. */
export interface ISheetTile {
  picture: string;
  width: number;
  height: number;
}

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Every part this app does not know is one it would leave out unsaid. */
export const refuseUnknown = (
  value: Record<string, unknown>,
  known: readonly string[],
  at: string,
  refuse: TLookRefuse,
) =>
  Object.keys(value)
    .filter((name) => !known.includes(name))
    .forEach((name) => refuse({ at: `${at}.${name}`, wrong: 'not-known' }));

/**
 * Opaque only: what lies under the whole window has nothing under it. One left
 * out is for whoever asked to say.
 */
export const solidOf = (
  value: unknown,
  at: string,
  refuse: TLookRefuse,
): string | undefined => {
  if (value === undefined) {
    return undefined;
  }
  if (
    typeof value === 'string' &&
    HEX_COLOUR.test(value) &&
    value.length === 7
  ) {
    return value.toLowerCase();
  }
  refuse({ at, wrong: 'not-a-colour' });
  return undefined;
};

/** A size in the window's pixels, inside what this app draws it well at. */
export const sizeOf = (
  value: unknown,
  range: readonly [number, number],
  at: string,
  refuse: TLookRefuse,
): number | undefined => {
  if (typeof value === 'number' && value >= range[0] && value <= range[1]) {
    return value;
  }
  refuse({ at, wrong: 'out-of-range', range });
  return undefined;
};

/** The least and the most a tile's side may be, in the window's pixels. */
const TILE_SIDE = [16, 1024] as const;

export const tileOf = (
  value: unknown,
  pictures: Record<string, string>,
  at: string,
  refuse: TLookRefuse,
): ISheetTile | undefined => {
  if (value === undefined) {
    return undefined;
  }
  if (!isRecord(value)) {
    refuse({ at, wrong: 'not-an-object' });
    return undefined;
  }
  refuseUnknown(value, ['picture', 'width', 'height'], at, refuse);
  const { picture } = value;
  const isThere =
    typeof picture === 'string' &&
    Object.prototype.hasOwnProperty.call(pictures, picture);
  if (!isThere) {
    refuse({ at: `${at}.picture`, wrong: 'no-such-picture' });
  }
  const width = sizeOf(value.width, TILE_SIDE, `${at}.width`, refuse);
  const height = sizeOf(value.height, TILE_SIDE, `${at}.height`, refuse);
  return !isThere || width === undefined || height === undefined
    ? undefined
    : { picture, width, height };
};
