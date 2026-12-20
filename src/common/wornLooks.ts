/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { LOOK_PACK_ID } from './lookPack';

/**
 * WHAT A SIGNED-IN MEMBER WEARS, AS THE SERVER KEEPS IT (premium 0179, Ivan,
 * 2026-12-20: "which looks the user wear ... así mismo como lo estamos
 * haciendo para las escenas"). One Store look, or none, in each of the
 * places the worn-looks menu lists (`WornLooksSection`), in its order; the
 * server's `worn_look_places()` names the same seven. A window theme brings
 * its own parts, worn in those places under the theme's id, so one id can
 * stand in several places.
 *
 * Null is FluidEQ's own look in that place: its own knob, handle, graph
 * styles and plain cards are nobody's purchase and are not kept.
 */

export const WORN_LOOK_PLACES = [
  'theme',
  'rack',
  'graph',
  'wave',
  'meter',
  'slider',
  'knob',
] as const;

export type TWornLookPlace = (typeof WORN_LOOK_PLACES)[number];

export type TWornLooks = Readonly<Record<TWornLookPlace, string | null>>;

/** FluidEQ's own look in every place. */
export const OWN_LOOKS_ONLY: TWornLooks = {
  theme: null,
  rack: null,
  graph: null,
  wave: null,
  meter: null,
  slider: null,
  knob: null,
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A look id or null as it stands; anything else is not a place's look. */
const lookIn = (value: unknown): string | null | undefined => {
  if (value === null) {
    return null;
  }
  return typeof value === 'string' && LOOK_PACK_ID.test(value)
    ? value
    : undefined;
};

/** Every place, each a look id or null, and nothing else; else none. */
export const readWornLooks = (value: unknown): TWornLooks | undefined => {
  if (
    !isRecord(value) ||
    Object.keys(value).length !== WORN_LOOK_PLACES.length
  ) {
    return undefined;
  }
  return WORN_LOOK_PLACES.reduce<TWornLooks | undefined>((worn, place) => {
    const look = lookIn(value[place]);
    return worn === undefined || look === undefined
      ? undefined
      : { ...worn, [place]: look };
  }, OWN_LOOKS_ONLY);
};

export const sameWornLooks = (a: TWornLooks, b: TWornLooks): boolean =>
  WORN_LOOK_PLACES.every((place) => a[place] === b[place]);
