/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  GRAPH_STYLE_FAMILIES,
  type TGraphStyleFamily,
} from 'common/graphStyleFamilies';
import { isPlusCategory, type TPlusCategory } from 'common/plusGallery';
import {
  LOOK_SORTS,
  type TLookSort,
  type TSortShelf,
} from '../utils/lookOrder';
import {
  isUnseenSceneVersion,
  seenSceneVersion,
} from '../utils/seenSceneVersions';
import {
  favoriteKeyOfStyle,
  matchesSearch,
  type IPlusRow,
  type IStyleRow,
} from './lookPickerRows';

/**
 * What the look picker shows, as three separate questions (Ivan, 2026-11-19:
 * "made by you, made by FluidEQ, made by whatever ... I don't know").
 *
 * WHERE, the rail's place: everything, the listener's favourites, what is
 * new, a family of styles, or a category of scenes - only ever what a look
 * IS, or what the listener made of it. FROM, the tabs over the
 * grid: who made it. HOW, the sort. The makers used to be two more pills at
 * the end of the categories, so "Made by you" sat beside "Water" as if it
 * were a kind of picture, and choosing it threw the category away.
 */

/** `all-scenes` is not a family: the styles' own `scenes` family is Animated. */
export type TPickerPlace =
  | 'everything'
  | 'favorites'
  | 'fresh'
  | 'all-scenes'
  | TGraphStyleFamily
  | TPlusCategory;

export type TPickerFrom = 'all' | 'fluideq' | 'members' | 'yours';

/** The order a place is shown in, shared with the arrows (`lookOrder.ts`). */
export type TPickerSort = TLookSort;

export type TPickerView = 'grid' | 'details';

export const PICKER_SORTS = LOOK_SORTS;

/**
 * Which order a place is laid out in: New and updated by its own, every
 * other place, a search included, by the catalogue's - the one the arrows
 * walk (`TSortShelf`).
 */
export const sortShelfOf = (place: TPickerPlace | undefined): TSortShelf =>
  place === 'fresh' ? 'fresh' : 'catalogue';

/**
 * How a scene has changed for this listener: a version newer than the one
 * last played here (`updated`), a newer one in the gallery than the one on
 * this computer (`newer`), or published lately and never played (`new`).
 */
export type TFreshness = 'new' | 'updated' | 'newer';

/**
 * How long a scene counts as new after the gallery first published it.
 * Two weeks: the gallery's own "This week" lists are a week, and a picker
 * opened once a week would otherwise never see a scene marked.
 */
const NEW_FOR_MS = 14 * 24 * 60 * 60 * 1000;

/**
 * `now` is when the picker opened, so the marks do not change while it is
 * open; Help's drawing passes none and marks nothing new.
 */
export const freshnessOf = (
  row: IPlusRow,
  now: number | undefined,
): TFreshness | undefined => {
  if (row.locked) {
    return undefined;
  }
  if (isUnseenSceneVersion(row.id, row.version)) {
    return 'updated';
  }
  if (row.latest !== undefined) {
    return 'newer';
  }
  const published = row.publishedAt ? Date.parse(row.publishedAt) : NaN;
  return now !== undefined &&
    seenSceneVersion(row.id) === undefined &&
    now - published < NEW_FOR_MS
    ? 'new'
    : undefined;
};

/** Who made a look, as its tile's mark says it (`OriginMark`). */
export const originOf = (row: IStyleRow | IPlusRow): TPickerFrom => {
  if ('look' in row) {
    return row.yours ? 'yours' : 'fluideq';
  }
  if (row.maker === 'mine') {
    return 'yours';
  }
  return row.maker === 'members' ? 'members' : 'fluideq';
};

/**
 * Every From tab a scene is shown under besides All. A helper account's
 * scenes are FluidEQ's (premium 0121), and to the helper itself they are
 * Yours and FluidEQ's both (`alsoFluidEQ`): Ivan, 2026-11-25, "all should
 * be on both sides: all mine and all FluidEQ, same number". For every other
 * account a scene has one maker.
 */
export const fromsOfScene = (row: IPlusRow): TPickerFrom[] => {
  const origin = originOf(row);
  return origin === 'yours' && row.alsoFluidEQ === true
    ? ['fluideq', 'yours']
    : [origin];
};

/**
 * FROM IS WHERE A SCENE COMES FROM, AND NOTHING ELSE (Ivan, 2026-11-25, of
 * "FluidEQ 71" over thirty-two of FluidEQ's scenes: "this is confusing,
 * 71?? we don't have 71 FluidEQ Plus scenes"). The tabs counted the
 * thirty-nine standard styles into FluidEQ and All, and the member's saved
 * styles into Yours, so a tab's number was never the number of scenes it
 * showed. Now a tab other than All shows that maker's scenes alone and no
 * style - a style has no maker to choose between - and All holds back
 * nothing. A family of styles is outside the question altogether: there
 * From is not offered (`LookPickerBody`) and narrows nothing, so a tab left
 * on Members never empties Analysis.
 */
export const keepFrom = (row: IStyleRow | IPlusRow, from: TPickerFrom) =>
  from === 'all' || (!('look' in row) && fromsOfScene(row).includes(from));

export const isStylePlace = (place: TPickerPlace): place is TGraphStyleFamily =>
  (GRAPH_STYLE_FAMILIES as readonly string[]).includes(place);

/** Whether the place holds styles at all, or only scenes. */
export const placeHoldsStyles = (place: TPickerPlace) =>
  place === 'everything' || place === 'favorites' || isStylePlace(place);

export const placeHoldsScenes = (place: TPickerPlace) => !isStylePlace(place);

/**
 * Favourites holds whatever is starred and still in the picker, styles and
 * scenes together (`lookFavorites.ts`): a star on a scene that has since
 * been removed shows nothing, and counts nothing.
 */
export const keepStyleIn = (
  row: IStyleRow,
  place: TPickerPlace,
  favorites: ReadonlySet<string>,
) => {
  if (place === 'favorites') {
    return favorites.has(favoriteKeyOfStyle(row));
  }
  return place === 'everything' || row.family === place;
};

export const keepSceneIn = (
  row: IPlusRow,
  place: TPickerPlace,
  fresh: TFreshness | undefined,
  favorites: ReadonlySet<string>,
) => {
  if (place === 'everything' || place === 'all-scenes') {
    return true;
  }
  if (place === 'favorites') {
    return favorites.has(row.id);
  }
  if (place === 'fresh') {
    return fresh !== undefined;
  }
  return isPlusCategory(place) && row.categories.includes(place);
};

/** The style families something is filed under, in the families' order. */
export const stylePlaces = (rows: readonly IStyleRow[]): TGraphStyleFamily[] =>
  GRAPH_STYLE_FAMILIES.filter((family) =>
    rows.some((row) => row.family === family),
  );

/**
 * Every maker that has a scene to show, as the old maker pills only showed
 * when there was somebody to pick. None at all - no scene on this computer
 * yet - and there is nothing to choose between: only All.
 */
export const pickerFroms = (plusRows: readonly IPlusRow[]): TPickerFrom[] => {
  const has = (from: TPickerFrom) =>
    plusRows.some((row) => fromsOfScene(row).includes(from));
  const makers: TPickerFrom[] = ['fluideq', 'members', 'yours'];
  return ['all', ...makers.filter(has)];
};

/**
 * Whether the From tabs belong over a place: only where scenes can be, and
 * only once there is a maker to choose. A family of styles holds none.
 */
export const offersFrom = (
  place: TPickerPlace | undefined,
  froms: readonly TPickerFrom[],
) => froms.length > 1 && (place === undefined || placeHoldsScenes(place));

export interface ISelectedLooks {
  styles: IStyleRow[];
  scenes: IPlusRow[];
}

/**
 * The looks a place holds from a maker, matching what is typed. A search
 * looks everywhere (`place` undefined): somebody typing a name does not want
 * it hidden by the place they happened to be standing in.
 *
 * What a From tab counts is exactly the scenes it then shows: the same
 * call, with no other rule between the number and the grid.
 */
export const selectLooks = (
  styleRows: readonly IStyleRow[],
  plusRows: readonly IPlusRow[],
  freshness: ReadonlyMap<string, TFreshness>,
  favorites: ReadonlySet<string>,
  place: TPickerPlace | undefined,
  from: TPickerFrom,
  query: string,
): ISelectedLooks => {
  const typed = query.trim().length > 0;
  // A family of styles is outside From's question (`keepFrom`).
  const styleFrom = place !== undefined && isStylePlace(place) ? 'all' : from;
  const keep = (row: IStyleRow | IPlusRow) =>
    keepFrom(row, 'look' in row ? styleFrom : from) &&
    (!typed || matchesSearch(row.search, query));
  return {
    styles: styleRows.filter(
      (row) =>
        keep(row) &&
        (place === undefined ||
          (placeHoldsStyles(place) && keepStyleIn(row, place, favorites))),
    ),
    scenes: plusRows.filter(
      (row) =>
        keep(row) &&
        (place === undefined ||
          keepSceneIn(row, place, freshness.get(row.id), favorites)),
    ),
  };
};
