/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import { readStored, writeStored } from './graphStorage';

/**
 * The looks starred in the look picker, which its Favorites place shows
 * (Ivan, 2026-12-07: "lets add a new tab favorites"). Styles and scenes
 * alike, the member's own included: a scene or a look the member made by
 * its id, a built-in style by its form (`favoriteKeyOfStyle`), because the
 * style's id changes with its palette.
 *
 * Kept on this computer and nowhere else: a favourite is the listener's own
 * shortlist, not a like, and nobody is told. Something the listener made, so
 * "Reset all settings" keeps it (`settingsReset.ts`). A look removed from
 * the picker leaves it too (`forgetLookFavorite`), so a scene downloaded
 * again later does not come back already starred by somebody who threw it
 * away. Newest first, and bounded.
 */

const KEY = 'fluideq.lookFavorites';
const MAX_FAVORITES = 500;
const MAX_ID_LENGTH = 200;

const read = (): readonly string[] => {
  try {
    const parsed: unknown = JSON.parse(readStored(KEY) ?? '[]');
    if (!Array.isArray(parsed)) {
      return [];
    }
    const ids = parsed.filter(
      (id): id is string =>
        typeof id === 'string' && id.length > 0 && id.length <= MAX_ID_LENGTH,
    );
    return [...new Set(ids)].slice(0, MAX_FAVORITES);
  } catch {
    return [];
  }
};

let favorites: readonly string[] = read();
const listeners = new Set<() => void>();

const publish = (next: readonly string[]) => {
  favorites = next;
  writeStored(KEY, JSON.stringify(next));
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const isLookFavorite = (lookId: string): boolean =>
  favorites.includes(lookId);

/** Stars `lookId`, or takes its star away. */
export const toggleLookFavorite = (lookId: string): void => {
  if (lookId.length === 0 || lookId.length > MAX_ID_LENGTH) {
    return;
  }
  publish(
    isLookFavorite(lookId)
      ? favorites.filter((id) => id !== lookId)
      : [lookId, ...favorites].slice(0, MAX_FAVORITES),
  );
};

/** `lookId` left the picker: its star goes with it. */
export const forgetLookFavorite = (lookId: string): void => {
  if (isLookFavorite(lookId)) {
    publish(favorites.filter((id) => id !== lookId));
  }
};

/** The starred ids, newest first, as one stable array until a star moves. */
export const useLookFavorites = (): readonly string[] =>
  useSyncExternalStore(
    subscribe,
    () => favorites,
    () => favorites,
  );

/** For tests: what this computer has stored, read again. */
export const reloadLookFavoritesForTesting = () => {
  favorites = read();
  listeners.forEach((listener) => listener());
};
