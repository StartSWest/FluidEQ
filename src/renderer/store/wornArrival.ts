/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import type { TLookListingKind } from '../../common/lookStore';
import type { TSkinPage } from '../../common/skinPhotos';
import { setEqLayerTab } from '../eq/eqLayerTab';
import { showOnGraphCard, type TGraphCardTab } from '../graph/graphCardTab';
import type { TWorkspaceTab } from '../workspaceTabs';
import openSkinPage from './openSkinPage';

/**
 * Where a look is seen once it is worn (Ivan, 2026-12-15: "wear it sends user
 * to the right place, if they are trying DSP skins it sends them to DSP ...
 * window theme to main EQ ... but top wave and meters don't need to send them
 * since they can see them while on the Store"). A window theme dresses the
 * whole window, the EQ page first among it; a graph style is drawn on that
 * page's graph; a slider pack on its bands; a DSP skin on the DSP page's cards.
 * A knob is on the left panel, with its power key, a top wave and a meter in
 * the window's frame: all of them beside the Store, so nothing jumps (Ivan,
 * 2026-12-25, about knobs that opened the DSP, where a theme's own drawings
 * have dials of their own: "no tiene por qué saltar, porque el store siempre
 * muestra el left pane").
 */
const WEAR_PAGE: Record<TLookListingKind, TWorkspaceTab | undefined> = {
  theme: 'eq',
  graph: 'eq',
  slider: 'eq',
  rack: 'dsp',
  knob: undefined,
  wave: undefined,
  meter: undefined,
  newer: undefined,
};

export const wearPageOf = (kind: TLookListingKind): TWorkspaceTab | undefined =>
  WEAR_PAGE[kind];

/** The tab of the graph's card a look is on, where that card is open. */
const CARD_TAB: Partial<Record<TLookListingKind, TGraphCardTab>> = {
  theme: 'graph',
  slider: 'bands',
  graph: 'graph',
};

/**
 * Whether the Store shows a look once it is worn: a theme dresses the window
 * round it, and the rest are on its frame. Put on from a card on a shelf,
 * these stay on the shelf (Ivan, 2026-12-16: "wear it right there"); sliders,
 * a graph style and a DSP skin are on a page of their own, and pressed there
 * they seemed to do nothing (2026-12-25: "it does from detail but not from the
 * cards outside").
 */
export const isSeenFromStore = (kind: TLookListingKind): boolean =>
  kind === 'theme' || WEAR_PAGE[kind] === undefined;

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
 * the way back to the Store. A knob, a wave or a meter asks for nothing and
 * leaves the window where it is, and so do a theme, sliders and a graph style
 * with the graph's card open under the Store: the card shows them, on their tab (Ivan,
 * 2026-12-25: "si el user tiene el gráfico abierto abajo no hay que saltar,
 * solo a ese tab"). A DSP skin put on from the photo of one of
 * its filters opens on that filter (Ivan, 2026-12-25: "los DSP skin saltan al
 * filtro que está mirando el user en esa foto").
 */
export const announceWorn = (
  look: { id: string; kind: TLookListingKind },
  name: string,
  photo?: TSkinPage,
) => {
  const tab = CARD_TAB[look.kind];
  if (tab !== undefined && showOnGraphCard(tab)) {
    return;
  }
  const page =
    look.kind === 'rack' && photo !== undefined
      ? openSkinPage(photo)
      : wearPageOf(look.kind);
  if (page === undefined) {
    return;
  }
  // The EQ page opens on the tab it was left on: sliders are on Your EQ's, and
  // on Preset's or Tone's there would be none of them to see (Ivan,
  // 2026-12-25).
  if (look.kind === 'slider') {
    setEqLayerTab('bands');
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
