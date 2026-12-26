/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';

/**
 * "DRESS YOUR FLUIDEQ" (Ivan, 2026-12-21, round three): the looks and scenes
 * of Plus shown in the sound panel, for somebody without it. The panel's own
 * content waits under it, awake as it was, and comes back when it closes.
 *
 * What is open, for the whole window: the key in the panel's head, the
 * picture over the page and the panel read the same one.
 */
export type TDressItem =
  { kind: 'look'; id: string } | { kind: 'scene'; lookId: string };

export type TDressView =
  /** The looks: whole themes first, then the parts. */
  | { step: 'shelf' }
  /** One look, its picture over the page, and the one offer. */
  | { step: 'item'; item: TDressItem }
  /** The week has started with a look on: the rest of the window. */
  | { step: 'week'; item: TDressItem }
  /** The week's last two days: what goes, and how to keep it. */
  | { step: 'ending' };

let view: TDressView | undefined;
const listeners = new Set<() => void>();

const set = (next: TDressView | undefined) => {
  view = next;
  listeners.forEach((listener) => listener());
};

export const openDress = (next: TDressView) => set(next);
export const closeDress = () => set(undefined);
export const dressView = (): TDressView | undefined => view;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useDressView = (): TDressView | undefined =>
  useSyncExternalStore(subscribe, dressView, dressView);

export const sameDressItem = (one: TDressItem, other: TDressItem): boolean =>
  one.kind === 'look'
    ? other.kind === 'look' && one.id === other.id
    : other.kind === 'scene' && one.lookId === other.lookId;
