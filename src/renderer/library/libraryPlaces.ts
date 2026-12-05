/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { normaliseFolderPath } from '../../common/library/grouping';
import type { ILibraryRoot } from '../../common/library/types';
import { recallRecent, rememberRecent } from '../utils/recentMap';

/**
 * Where the reader left each list, grid, Cover Flow row and the rail: how far
 * it was scrolled and which row was marked, kept across a tab switch AND a
 * restart (Ivan, 2026-11-18: "it always loads the previous view it was on
 * ... you need to return to that exact position, always").
 *
 * It was a map in each view's module, so a restart came back at the top of
 * every list with nothing marked. It is still a map in memory - a scroll
 * writes it every frame, and `localStorage` is synchronous on the thread
 * drawing the scroll - and goes to storage when a scroll ends, when a row is
 * marked, when a view leaves and when the window does.
 *
 * Kept under the folders the library reads: a place is an offset into a list
 * those folders make, so with a folder added or removed the stored places
 * are let go (`holdPlacesTo`) rather than landing the reader at an offset
 * into a different list. What is OPEN - the album, the folder - is kept
 * apart (`libraryWorkspacePrefs.ts`) and checked against what exists.
 */

export interface ILibraryPlace {
  scrollTop: number;
  /** The row or cover last opened or centred, by its id. */
  activeId?: string;
  /** Cover Flow's: the record open under the row when it was left. */
  openId?: string;
}

/** Which kind of view a place belongs to: the same key means a different
 * offset in a table, a grid and a row of covers. */
export type TLibraryPlaceSurface = 'list' | 'grid' | 'coverflow' | 'rail';

const PLACES_KEY = 'fluideq.library.places';

/** Places worth keeping: a key holds the search text and the box writes a
 * new one on every keystroke. Past this the least recently used goes. */
const KEPT_PLACES = 200;

interface IStoredPlaces {
  roots: string | undefined;
  places: [string, ILibraryPlace][];
}

const isPlace = (value: unknown): value is ILibraryPlace => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { scrollTop, activeId, openId } = value as Record<string, unknown>;
  return (
    typeof scrollTop === 'number' &&
    Number.isFinite(scrollTop) &&
    scrollTop >= 0 &&
    (activeId === undefined || typeof activeId === 'string') &&
    (openId === undefined || typeof openId === 'string')
  );
};

/** What storage holds, or nothing: a value an older build or a hand wrote
 * is read entry by entry, and anything that is not a place is left out. */
const readStored = (): IStoredPlaces => {
  try {
    const parsed: unknown = JSON.parse(
      window.localStorage.getItem(PLACES_KEY) ?? 'null',
    );
    if (typeof parsed !== 'object' || parsed === null) {
      return { roots: undefined, places: [] };
    }
    const { roots, places } = parsed as Record<string, unknown>;
    return {
      roots: typeof roots === 'string' ? roots : undefined,
      places: Array.isArray(places)
        ? places.filter(
            (entry): entry is [string, ILibraryPlace] =>
              Array.isArray(entry) &&
              typeof entry[0] === 'string' &&
              isPlace(entry[1]),
          )
        : [],
    };
  } catch {
    return { roots: undefined, places: [] };
  }
};

const stored = readStored();
const places = new Map<string, ILibraryPlace>(
  stored.places.slice(-KEPT_PLACES),
);
/** The folders the places in memory were taken under; unknown until the
 * index first answers, and then whatever the stored ones were taken under. */
let placesRoots = stored.roots;
let isDirty = false;

const placeKey = (surface: TLibraryPlaceSurface, key: string) =>
  `${surface}|${key}`;

export const recallPlace = (
  surface: TLibraryPlaceSurface,
  key: string,
): ILibraryPlace | undefined => recallRecent(places, placeKey(surface, key));

export const keepPlace = (
  surface: TLibraryPlaceSurface,
  key: string,
  place: ILibraryPlace,
): void => {
  rememberRecent(places, placeKey(surface, key), place, KEPT_PLACES);
  isDirty = true;
};

/** Writes what changed since the last write. Cheap when nothing did. */
export const savePlaces = (): void => {
  if (!isDirty) {
    return;
  }
  isDirty = false;
  const value: IStoredPlaces = {
    roots: placesRoots,
    places: Array.from(places.entries()),
  };
  try {
    window.localStorage.setItem(PLACES_KEY, JSON.stringify(value));
  } catch {
    // Storage refused: the places still hold for this session.
  }
};

/** The library's folders as one value, in an order that does not depend on
 * the order they were added in. */
export const rootsSignature = (roots: readonly ILibraryRoot[]): string =>
  roots
    .map((root) => root.path)
    .sort()
    .join('\n');

/**
 * The library now reads `signature`'s folders: places taken under other
 * folders are offsets into lists that are no longer the same, and go.
 */
export const holdPlacesTo = (signature: string): void => {
  if (placesRoots === signature) {
    return;
  }
  if (placesRoots !== undefined) {
    places.clear();
  }
  placesRoots = signature;
  isDirty = true;
  savePlaces();
};

// The window closing or reloading: the last scroll is what the reader comes
// back to.
window.addEventListener('pagehide', savePlaces);

/**
 * Whether `folderPath` is one of the library's folders or beneath one: a
 * folder remembered from before a root was removed is a place that no longer
 * exists, and the reader comes back to the shelf above it instead.
 */
export const isBeneathRoots = (
  folderPath: string,
  roots: readonly ILibraryRoot[],
): boolean =>
  roots.some((entry) => {
    const root = normaliseFolderPath(entry.path);
    return folderPath === root || folderPath.startsWith(`${root}/`);
  });
