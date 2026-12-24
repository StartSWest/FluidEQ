/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { HEX_COLOUR } from './lookPackColour';
import { refuseSilently, type TLookRefuse } from './lookPackRefuse';
import {
  parseSideWords,
  WORD_CONTRAST,
  worstWordOn,
  type IWords,
  type TWordSide,
} from './lookPackWords';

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
 * A sheet brings its own words, and is refused with any that do not read on it:
 * one lighter than the panes it takes the place of needs its second inks
 * raised with it (measured on Blueprint: 10:1 fell to 4.6:1 without). They are
 * the sheet's and not `theme.words`, which are written on the theme's other
 * grounds too, the compact player's among them.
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
  /** The three inks written on it, on its wells and on what floats. */
  words: IWords;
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

/** Every part this app does not know is one it would leave out unsaid. */
const refuseUnknown = (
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
const solidOf = (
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

/** The least and the most a tile's side may be, in the window's pixels. */
const TILE_SIDE = [16, 1024] as const;

const tileOf = (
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
  const sideOf = (name: 'width' | 'height'): number | undefined => {
    const side = value[name];
    if (
      typeof side === 'number' &&
      side >= TILE_SIDE[0] &&
      side <= TILE_SIDE[1]
    ) {
      return side;
    }
    refuse({ at: `${at}.${name}`, wrong: 'out-of-range', range: TILE_SIDE });
    return undefined;
  };
  const { picture } = value;
  const isThere =
    typeof picture === 'string' &&
    Object.prototype.hasOwnProperty.call(pictures, picture);
  if (!isThere) {
    refuse({ at: `${at}.picture`, wrong: 'no-such-picture' });
  }
  const width = sideOf('width');
  const height = sideOf('height');
  return !isThere || width === undefined || height === undefined
    ? undefined
    : { picture, width, height };
};

const skinOf = (
  value: unknown,
  side: TWordSide,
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
  refuseUnknown(
    value,
    ['ground', 'words', 'tile', 'line', 'mark', 'well', 'float', 'corner'],
    at,
    refuse,
  );
  const inkOf = (name: string) => solidOf(value[name], `${at}.${name}`, refuse);
  const ground = inkOf('ground');
  const line = inkOf('line');
  const mark = inkOf('mark');
  const well = inkOf('well');
  const float = inkOf('float');
  const corner = inkOf('corner');
  const tile = tileOf(value.tile, pictures, `${at}.tile`, refuse);
  const words = parseSideWords(value.words, side, `${at}.words`, refuse);
  // All of them or none: a line made for a dark sheet on a light one that lost
  // its ground would leave every control undrawn.
  if (
    ground === undefined ||
    words === undefined ||
    line === undefined ||
    mark === undefined ||
    well === undefined ||
    float === undefined
  ) {
    refuse({ at, wrong: 'incomplete' });
    return undefined;
  }
  const [worst] = [
    { on: 'ground', colour: ground },
    { on: 'well', colour: well },
    { on: 'float', colour: float },
  ]
    .map(({ on, colour }) => ({
      on: `${at}.${on}`,
      ...worstWordOn(colour, { sides: [side], words: { [side]: words } }),
    }))
    .sort((a, b) => a.contrast - b.contrast);
  if (worst.contrast < WORD_CONTRAST) {
    refuse({ at: `${at}.words`, wrong: 'words-unreadable', ...worst });
    return undefined;
  }
  return {
    ground,
    words,
    line,
    mark,
    well,
    float,
    ...(tile === undefined ? {} : { tile }),
    ...(corner === undefined ? {} : { corner }),
  };
};

const AT = 'theme.sheet';

export const parseThemeSheet = (
  value: unknown,
  pictures: Record<string, string>,
  refuse: TLookRefuse = refuseSilently,
): IThemeSheet | undefined => {
  if (value === undefined) {
    return undefined;
  }
  if (!isRecord(value)) {
    refuse({ at: AT, wrong: 'not-an-object' });
    return undefined;
  }
  refuseUnknown(value, ['set', 'dark', 'light'], AT, refuse);
  const set = SHEET_SETS.find((name) => name === value.set);
  if (value.set !== undefined && set === undefined) {
    refuse({ at: `${AT}.set`, wrong: 'not-known' });
  }
  const dark = skinOf(value.dark, 'dark', pictures, `${AT}.dark`, refuse);
  const light = skinOf(value.light, 'light', pictures, `${AT}.light`, refuse);
  if (dark === undefined && light === undefined) {
    refuse({ at: AT, wrong: 'incomplete' });
    return undefined;
  }
  return {
    ...(set === undefined ? {} : { set }),
    ...(dark === undefined ? {} : { dark }),
    ...(light === undefined ? {} : { light }),
  };
};
