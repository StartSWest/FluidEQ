/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';

/**
 * Which shared preset is being tried, for whatever names the playing preset
 * (the EQ's preset picker shows its name while it plays), and a try asked
 * for from outside the Preset tab: a Featured or Community row picked in the
 * preset picker opens the tab, and the tab — which holds the trial and puts
 * the listener's sound back — takes the ask and plays it.
 */

interface ITrialState {
  /** The people id playing on trial, or undefined. */
  trying: string | undefined;
  /** A people id the picker asked the tab to try, not yet taken. */
  asked: string | undefined;
}

let state: ITrialState = { trying: undefined, asked: undefined };
const listeners = new Set<() => void>();

const publish = (next: ITrialState) => {
  state = next;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const setPeopleTrying = (id: string | undefined): void => {
  if (state.trying !== id) {
    publish({ ...state, trying: id });
  }
};

export const usePeopleTrying = (): string | undefined =>
  useSyncExternalStore(subscribe, () => state.trying);

export const askPeopleTry = (id: string): void =>
  publish({ ...state, asked: id });

export const takePeopleTry = (): void => {
  if (state.asked !== undefined) {
    publish({ ...state, asked: undefined });
  }
};

export const usePeopleTryAsked = (): string | undefined =>
  useSyncExternalStore(subscribe, () => state.asked);
