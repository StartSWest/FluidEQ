/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { EQ_LAYER_TABS, type TEqLayerTab } from '../eq/eqLayerTab';
import { readStored, writeStored } from '../utils/graphStorage';
import type { TWorkspaceTab } from '../workspaceTabs';

/**
 * What the graph's card under a page shows (Ivan, 2026-12-09: "tabs on the
 * graph on all other screens ... to show dsp or bands on any page alongside
 * the graph"): the graph, or one of the EQ page's three tabs in its place.
 */
export type TGraphCardTab = 'graph' | TEqLayerTab;

export const GRAPH_CARD_TABS: readonly TGraphCardTab[] = [
  'graph',
  ...EQ_LAYER_TABS,
];

/**
 * Remembered per page, between visits and launches. On one page the card is
 * where the presets are kept at hand (the rack beside them), on another it
 * is the monitor of what plays; a choice made on the DSP page must not take
 * the graph away from the Library or the Karaoke stage.
 */
const keyOf = (page: TWorkspaceTab) => `fluideq.graphCardTab.${page}`;

const isCardTab = (value: string | null): value is TGraphCardTab =>
  GRAPH_CARD_TABS.some((tab) => tab === value);

const chosen = new Map<TWorkspaceTab, TGraphCardTab>();
const listeners = new Set<() => void>();

const readTab = (page: TWorkspaceTab): TGraphCardTab => {
  const known = chosen.get(page);
  if (known !== undefined) {
    return known;
  }
  const stored = readStored(keyOf(page));
  const tab = isCardTab(stored) ? stored : 'graph';
  chosen.set(page, tab);
  return tab;
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const setGraphCardTab = (page: TWorkspaceTab, next: TGraphCardTab) => {
  if (readTab(page) === next) {
    return;
  }
  chosen.set(page, next);
  writeStored(keyOf(page), next);
  listeners.forEach((listener) => listener());
};

/** The page the card stands under now, and none with the graph off. */
let standing: TWorkspaceTab | undefined;

/** The card's own word that it is on screen, under which page. */
export const useGraphCardStanding = (page: TWorkspaceTab | undefined) =>
  useEffect(() => {
    standing = page;
    return () => {
      standing = undefined;
    };
  }, [page]);

/**
 * Shows this tab of the card under the page that is open, and says whether
 * there is one: something seen on that tab needs no other page then (Ivan,
 * 2026-12-25, of sliders put on in the Store with the graph open under it).
 */
export const showOnGraphCard = (tab: TGraphCardTab): boolean => {
  if (standing === undefined) {
    return false;
  }
  setGraphCardTab(standing, tab);
  return true;
};

const serverTab = (): TGraphCardTab => 'graph';

export const useGraphCardTab = (page: TWorkspaceTab): TGraphCardTab => {
  const read = useCallback(() => readTab(page), [page]);
  return useSyncExternalStore(subscribe, read, serverTab);
};
