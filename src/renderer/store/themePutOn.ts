/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  LOOK_PACK_PARTS,
  lookPackParts,
  type ILookPack,
  type TLookPackPart,
} from '../../common/lookPack';
import { readStored, removeStored, writeStored } from '../utils/graphStorage';
import { labOf } from '../utils/windowFill';
import { hueOf } from '../utils/windowLight';

/** The parts of the worn theme already put on (`catchUpTheme` in `wornLooks`). */
const THEME_PARTS_KEY = 'fluideq.windowTheme.parts';

/**
 * The parts a theme puts on once, through the menus' own setters. The rest
 * (its surfaces, the compact player's, a slider's pane) are drawn from the
 * pack for as long as it is worn, so a newer pack shows them by itself.
 */
const PUT_ON: readonly TLookPackPart[] = [
  'colours',
  'knob',
  'slider',
  'graph',
  'rack',
  'wave',
  'meter',
];

/**
 * What a worn theme put on: its parts, and its tint apart from its
 * Brightness. A pack that came back with a tint it lacked before never
 * showed it, the two share the 'colours' part: Walnut workshop and Night
 * glass were sold with a Brightness and no tint, and once raised with their
 * tint the window kept the pink of the theme worn before them (Ivan,
 * 2026-12-14: "los themas ya no estan cambiando el color de la app").
 */
export type TPutOn = TLookPackPart | 'tint' | 'tintSecond';
const PUT_ON_NAMES: readonly TPutOn[] = [
  ...LOOK_PACK_PARTS,
  'tint',
  'tintSecond',
];

/** The theme's tint as the window reads one, or none it can read. */
export const tintOf = (pack: ILookPack) => {
  const tint = pack.theme?.tint;
  const lab = tint ? labOf(tint) : undefined;
  return tint && lab ? { tint, hue: hueOf(lab) } : undefined;
};

export const partsToPutOn = (pack: ILookPack): TPutOn[] => [
  ...lookPackParts(pack).filter((part) => PUT_ON.includes(part)),
  ...(tintOf(pack) ? (['tint'] as const) : []),
  ...(pack.theme?.tintSecond ? (['tintSecond'] as const) : []),
];

/** The worn theme's parts already put on, or none known (worn before 12-14). */
export const readPutOn = (): TPutOn[] | undefined => {
  const stored = readStored(THEME_PARTS_KEY);
  if (stored === null) {
    return undefined;
  }
  try {
    const value: unknown = JSON.parse(stored);
    return Array.isArray(value)
      ? PUT_ON_NAMES.filter((part) => value.includes(part))
      : undefined;
  } catch {
    // A record that is not one is a theme worn before it was kept.
    return undefined;
  }
};

export const writePutOn = (parts: readonly TPutOn[]) =>
  writeStored(
    THEME_PARTS_KEY,
    JSON.stringify(PUT_ON_NAMES.filter((part) => parts.includes(part))),
  );

/** The record gone with the theme. */
export const forgetPutOn = () => removeStored(THEME_PARTS_KEY);
