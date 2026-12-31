/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';
import type { TDressKind } from './wornPlaces';

/**
 * "DRESS YOUR FLUIDEQ" (Ivan, 2026-12-21, round three; rebuilt for 3.2): the
 * looks and scenes of Plus shown in the sound panel, for somebody without it.
 * The panel's own content waits under it, awake as it was, and comes back when
 * it closes.
 *
 * What is open, for the whole window: the key in the panel's head, the large
 * view over the page and the panel read the same one. What the panel says is
 * not here: that is the account's own case (`dressCase.ts`).
 */
export type TDressItem =
  { kind: 'look'; id: string } | { kind: 'scene'; lookId: string };

/** The shelves: a scene stands with the graph styles, which it plays among. */
export type TDressShelf = Exclude<TDressKind, 'scene'>;

export interface IDressView {
  /** One shelf whole; the shelves together without it. */
  shelf?: TDressShelf;
  /** What the large view shows; the first theme until one is chosen. */
  item?: TDressItem;
  /** It came from the one after it: an arrow back. */
  isBack?: boolean;
  /** The large view was put away: the page is in sight again. */
  isAway?: true;
  /** In the week: the plans, asked for before its last days. */
  isPaying?: true;
  /** The week is over and the answer was no: why, if they care to say. */
  isLeaving?: true;
}

let view: IDressView | undefined;
const listeners = new Set<() => void>();

const set = (next: IDressView | undefined) => {
  view = next;
  listeners.forEach((listener) => listener());
};

export const openDress = (next: IDressView = {}) => set(next);
export const closeDress = () => set(undefined);
export const dressView = (): IDressView | undefined => view;

/** Another look in the large view, on whichever shelf the panel stands. */
export const showInDress = (item: TDressItem, isBack?: boolean) => {
  if (view) {
    set({ ...(view.shelf ? { shelf: view.shelf } : {}), item, isBack });
  }
};

/** One shelf whole, or all of them again: the large view stays as it is. */
export const showShelf = (shelf: TDressShelf | undefined) => {
  if (view) {
    const { shelf: _left, ...rest } = view;
    set(shelf ? { ...rest, shelf } : rest);
  }
};

/** The large view put away, and the panel left as it is. */
export const putAwayDressPicture = () => {
  if (view && !view.isAway) {
    set({ ...view, isAway: true });
  }
};

/** The plans, in the week, or back from them to what there is to wear. */
export const askToPay = (isPaying: boolean) => {
  if (view) {
    const { isPaying: _was, ...rest } = view;
    set(isPaying ? { ...rest, isPaying } : rest);
  }
};

/** No, once the week is over; or back to the question. */
export const leaveDress = () => {
  if (view) {
    set({ ...view, isLeaving: true });
  }
};
export const stayInDress = () => {
  if (view) {
    const { isLeaving: _was, ...rest } = view;
    set(rest);
  }
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useDressView = (): IDressView | undefined =>
  useSyncExternalStore(subscribe, dressView, dressView);

export const sameDressItem = (one: TDressItem, other: TDressItem): boolean =>
  one.kind === 'look'
    ? other.kind === 'look' && one.id === other.id
    : other.kind === 'scene' && one.lookId === other.lookId;
