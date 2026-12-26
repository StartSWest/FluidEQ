/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';
import type { IWeekWindow } from '../../common/weekWindow';
import { closeDress, openDress } from './dressView';

/**
 * THEIR OWN WINDOW AS IT IS, to be dressed in front of them (Ivan, 2026-12-26:
 * "que los usuarios se embuyen a probar el trial"): a picture of the app's own
 * page, held while the panel is open and stored nowhere (`weekWindow.ts`).
 *
 * It is taken before the panel opens, for the panel and its large view would be
 * in it. The key asks for it as the pointer or the focus reaches it, so a press
 * finds it taken and opens at once.
 */
let now: IWeekWindow | undefined;
let taking: Promise<void> | undefined;
const listeners = new Set<() => void>();

const set = (next: IWeekWindow | undefined) => {
  now = next;
  listeners.forEach((listener) => listener());
};

/** Takes it, or waits for the one on its way. A window put away has none. */
export const takeWindowNow = (): Promise<void> => {
  taking ??= (
    window.electron?.ipcRenderer?.weekWindowNow?.() ?? Promise.resolve(false)
  )
    .catch(() => false as const)
    .then((picture) => set(picture || undefined))
    .finally(() => {
      taking = undefined;
    });
  return taking;
};

/** Opens the panel over the window it was pressed in. */
export const openDressHere = async (): Promise<void> => {
  if (taking || !now) {
    await takeWindowNow();
  }
  openDress();
};

/** Closes the panel, and lets the picture go with it. */
export const closeDressHere = () => {
  closeDress();
  set(undefined);
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const snapshot = () => now;

export const windowNow = snapshot;

export const useWindowNow = (): IWeekWindow | undefined =>
  useSyncExternalStore(subscribe, snapshot, snapshot);
