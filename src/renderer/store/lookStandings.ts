/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import { likeCountOf, type TLookStandings } from '../../common/lookLikes';
import type { ILookListing } from '../../common/lookStore';

/**
 * WHERE EACH LOOK STANDS BY ITS LIKES, as the page on screen goes by it.
 *
 * Taken when a page is opened and held while it is up: the listing is asked
 * again each time the window comes back, and a heart is pressed on the very
 * card it would move, so an order that followed the counts would take the
 * card from under the pointer. The counts on the hearts are always today's;
 * the order is of the moment the page opened.
 */
const NONE: TLookStandings = new Map();
let standings = NONE;
const listeners = new Set<() => void>();

const standingsOf = (listing: readonly ILookListing[]): TLookStandings =>
  new Map(
    listing.flatMap(({ id, likes, recentLikes }) => {
      const count = likeCountOf(likes);
      return count === undefined
        ? []
        : [[id, { likes: count, recent: recentLikes ?? 0 }] as const];
    }),
  );

const set = (next: TLookStandings) => {
  standings = next;
  listeners.forEach((listener) => listener());
};

/** A page opens: the looks stand by the likes they have now. */
export const standLooks = (listing: readonly ILookListing[]) =>
  set(standingsOf(listing));

/** The listing came again under an open page: only looks it did not have take a place. */
export const meetNewLooks = (listing: readonly ILookListing[]) => {
  const fresh = [...standingsOf(listing)].filter(([id]) => !standings.has(id));
  if (fresh.length > 0) {
    set(new Map([...standings, ...fresh]));
  }
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useLookStandings = (): TLookStandings =>
  useSyncExternalStore(
    subscribe,
    () => standings,
    () => NONE,
  );
