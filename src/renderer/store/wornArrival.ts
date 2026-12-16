/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import type { TLookListingKind } from '../../common/lookStore';
import type { TWorkspaceTab } from '../workspaceTabs';

/**
 * Where a look is seen once it is worn (Ivan, 2026-12-15: "wear it sends user
 * to the right place, if they are trying DSP skins it sends them to DSP ...
 * window theme to main EQ ... but top wave and meters don't need to send them
 * since they can see them while on the Store"). A window theme dresses the
 * whole window, the EQ page first among it; a graph style is drawn on that
 * page's graph; a slider pack on its bands; a DSP skin and a knob pack on the
 * DSP page's cards. A top wave and a meter are in the window's frame, seen
 * from the Store itself.
 */
const WEAR_PAGE: Record<TLookListingKind, TWorkspaceTab | undefined> = {
  theme: 'eq',
  graph: 'eq',
  slider: 'eq',
  rack: 'dsp',
  knob: 'dsp',
  wave: undefined,
  meter: undefined,
  newer: undefined,
};

export const wearPageOf = (kind: TLookListingKind): TWorkspaceTab | undefined =>
  WEAR_PAGE[kind];

/** The look just worn and the page it was worn for: what the way back names. */
export interface IWornArrival {
  id: string;
  kind: TLookListingKind;
  name: string;
  page: TWorkspaceTab;
}

let arrival: IWornArrival | undefined;
const listeners = new Set<() => void>();
const pageListeners = new Set<(page: TWorkspaceTab) => void>();

const emit = () => listeners.forEach((listener) => listener());

/** The window's tabs are `App.tsx`'s: it listens, and opens the page asked for. */
export const subscribeWearPageRequests = (
  listener: (page: TWorkspaceTab) => void,
) => {
  pageListeners.add(listener);
  return () => {
    pageListeners.delete(listener);
  };
};

/**
 * A look was just put on: open the page it is seen on, and keep its name for
 * the way back to the Store. A wave or a meter asks for nothing and leaves
 * the window where it is.
 */
export const announceWorn = (
  look: { id: string; kind: TLookListingKind },
  name: string,
) => {
  const page = wearPageOf(look.kind);
  if (page === undefined) {
    return;
  }
  arrival = { id: look.id, kind: look.kind, name, page };
  emit();
  pageListeners.forEach((listener) => listener(page));
};

export const clearWornArrival = () => {
  if (arrival !== undefined) {
    arrival = undefined;
    emit();
  }
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const snapshot = () => arrival;

export const useWornArrival = (): IWornArrival | undefined =>
  useSyncExternalStore(subscribe, snapshot, snapshot);
