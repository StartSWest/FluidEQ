/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { HEX_COLOUR } from './lookPackColour';
import { refuseSilently, type TLookRefuse } from './lookPackRefuse';

/**
 * THE WHOLE WINDOW ON THE THEME'S OWN SHEET (Ivan, 2026-12-24, over
 * Blueprint's Denoise page: "the rest of the app is falling behind on theming
 * lets see how can we theme the entire app"; of three degrees shown to him he
 * took the third, "quiero que todo se cambie luzca asi de nice como la 3").
 *
 * One material runs under the title bar, the pages, the side panes and the
 * transport bar, where each had a face of its own, and the controls may be
 * drawn by a hand of the theme's (`set`). What each zone has drawn on it is
 * the theme's own piece (`renderer/shell/WindowDrawing.tsx`), not this recipe.
 *
 * The words are `theme.words`: a sheet lighter than the panes it takes the
 * place of needs its second inks raised with it (measured on Blueprint: 10:1
 * fell to 4.6:1 without).
 *
 * An app that predates it drops the field and draws the theme as before.
 */

/**
 * Whose hand drew the window's controls, a family that goes together: its
 * switch, its keys, its volume, where we are, the side cards. The
 * draughtsman's are a drawn box and its tick, square keys in one line, a ruled
 * wedge, a cursor on a scale and ringed numbers. With none, every control
 * keeps the face the theme's frame gave it.
 */
export const SHEET_SETS = ['draughtsman'] as const;
export type TSheetSet = (typeof SHEET_SETS)[number];

/** A quiet picture of the material, laid again and again over the ground. */
export interface ISheetTile {
  picture: string;
  width: number;
  height: number;
}

/** The sheet for one window ink. Every colour is a plain one. */
export interface ISheetSkin {
  ground: string;
  tile?: ISheetTile;
  /** What is drawn: edges, rules, ticks. Its weaker lines are shares of it. */
  line: string;
  /** What is on and where we are, now: the draughtsman's pencil. */
  mark: string;
  /** The inside of a field, a menu's face, a drawn box. */
  well: string;
  /** What floats over the sheet: a menu, a dialog. */
  float: string;
  /** A strip across each corner of what floats, as tape holds a drawing. */
  corner?: string;
}

export interface IThemeSheet {
  set?: TSheetSet;
  dark?: ISheetSkin;
  light?: ISheetSkin;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Opaque only: what lies under the whole window has nothing under it. */
const solid = (value: unknown): string | undefined =>
  typeof value === 'string' && HEX_COLOUR.test(value) && value.length === 7
    ? value.toLowerCase()
    : undefined;

const TILE_LEAST = 16;
const TILE_MOST = 1024;

const tileOf = (
  value: unknown,
  pictures: Record<string, string>,
): ISheetTile | undefined => {
  if (
    !isRecord(value) ||
    typeof value.picture !== 'string' ||
    !Object.prototype.hasOwnProperty.call(pictures, value.picture)
  ) {
    return undefined;
  }
  const [width, height] = [value.width, value.height].map((side) =>
    typeof side === 'number' && side >= TILE_LEAST && side <= TILE_MOST
      ? side
      : undefined,
  );
  return width === undefined || height === undefined
    ? undefined
    : { picture: value.picture, width, height };
};

const skinOf = (
  value: unknown,
  pictures: Record<string, string>,
  at: string,
  refuse: TLookRefuse,
): ISheetSkin | undefined => {
  if (value === undefined) {
    return undefined;
  }
  if (!isRecord(value)) {
    refuse({ at, wrong: 'not-an-object' });
    return undefined;
  }
  const ground = solid(value.ground);
  const line = solid(value.line);
  const mark = solid(value.mark);
  const well = solid(value.well);
  const float = solid(value.float);
  // All of them or none: a line made for a dark sheet on a light one that
  // lost its ground would leave every control undrawn.
  if (
    ground === undefined ||
    line === undefined ||
    mark === undefined ||
    well === undefined ||
    float === undefined
  ) {
    refuse({ at, wrong: 'incomplete' });
    return undefined;
  }
  const corner = solid(value.corner);
  const tile = tileOf(value.tile, pictures);
  if (value.tile !== undefined && tile === undefined) {
    refuse({ at: `${at}.tile`, wrong: 'no-such-picture' });
  }
  return {
    ground,
    line,
    mark,
    well,
    float,
    ...(tile === undefined ? {} : { tile }),
    ...(corner === undefined ? {} : { corner }),
  };
};

export const parseThemeSheet = (
  value: unknown,
  pictures: Record<string, string>,
  refuse: TLookRefuse = refuseSilently,
): IThemeSheet | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const dark = skinOf(value.dark, pictures, 'theme.sheet.dark', refuse);
  const light = skinOf(value.light, pictures, 'theme.sheet.light', refuse);
  if (dark === undefined && light === undefined) {
    return undefined;
  }
  const drawn = SHEET_SETS.find((name) => name === value.set);
  return {
    ...(drawn === undefined ? {} : { set: drawn }),
    ...(dark === undefined ? {} : { dark }),
    ...(light === undefined ? {} : { light }),
  };
};
