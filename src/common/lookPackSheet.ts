/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { refuseSilently, type TLookRefuse } from './lookPackRefuse';
import {
  clearOf,
  keepPanels,
  panelsOf,
  settleZones,
  type TClearZone,
  type TSheetPanels,
} from './lookPackSheetPanels';
import {
  isRecord,
  refuseUnknown,
  solidOf,
  tileOf,
  type ISheetTile,
} from './lookPackSheetParts';
import {
  parseSideWords,
  WORD_CONTRAST,
  WORD_SIDES,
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
 * transport bar, and each of them lies on it or is a panel of its own
 * (`lookPackSheetPanels.ts`); the controls may be drawn by a hand of the
 * theme's (`set`). What each zone has drawn on it is the theme's own piece
 * (`renderer/shell/WindowDrawing.tsx`), not this recipe.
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
  /** The zones with a piece of the theme's material behind them. */
  panels?: TSheetPanels;
}

export interface IThemeSheet {
  set?: TSheetSet;
  /** The zones that lie on the sheet itself, with nothing of their own. */
  clear?: TClearZone[];
  dark?: ISheetSkin;
  light?: ISheetSkin;
}

const skinOf = (
  value: unknown,
  side: TWordSide,
  hasClear: boolean,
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
    [
      'ground',
      'words',
      'tile',
      'line',
      'mark',
      'well',
      'float',
      'corner',
      'panels',
    ],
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
  // What shows between panels alone has nothing written on it.
  const [worst] = [
    ...(hasClear ? [{ on: 'ground', colour: ground }] : []),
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
  const panels = panelsOf(
    value.panels,
    side,
    words,
    pictures,
    `${at}.panels`,
    refuse,
  );
  return {
    ground,
    words,
    line,
    mark,
    well,
    float,
    ...(tile === undefined ? {} : { tile }),
    ...(corner === undefined ? {} : { corner }),
    ...(Object.keys(panels).length === 0 ? {} : { panels }),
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
  refuseUnknown(value, ['set', 'clear', 'dark', 'light'], AT, refuse);
  const set = SHEET_SETS.find((name) => name === value.set);
  if (value.set !== undefined && set === undefined) {
    refuse({ at: `${AT}.set`, wrong: 'not-known' });
  }
  const asked = clearOf(value.clear, `${AT}.clear`, refuse);
  const skins = WORD_SIDES.flatMap((side) => {
    const at = `${AT}.${side}`;
    const hasClear = asked.length > 0;
    const skin = skinOf(value[side], side, hasClear, pictures, at, refuse);
    return skin === undefined ? [] : [{ side, at, skin }];
  });
  if (skins.length === 0) {
    refuse({ at: AT, wrong: 'incomplete' });
    return undefined;
  }
  const { clear, panels } = settleZones(
    asked,
    skins.map(({ at, skin }) => ({ at, panels: skin.panels ?? {} })),
    AT,
    refuse,
  );
  return {
    ...(set === undefined ? {} : { set }),
    ...(clear.length === 0 ? {} : { clear }),
    ...Object.fromEntries(
      skins.map(({ side, skin: { panels: own, ...plain } }) => [
        side,
        panels.length === 0 || own === undefined
          ? plain
          : { ...plain, panels: keepPanels(own, panels) },
      ]),
    ),
  };
};
