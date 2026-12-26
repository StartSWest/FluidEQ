/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';
import { tintOf } from '../dress/beforeWeek';
import { readBothWindows, type IBothWindows } from '../dress/bothWindows';
import { choicesOf } from '../dress/weekOutfit';
import type { IWornChoices } from '../store/wornLooksReport';
import { readStored, removeStored, writeStored } from '../utils/graphStorage';
import type { IWindowTintSnapshot } from '../utils/windowTint';

/**
 * THE WINDOW ITS OWNER LEFT, kept from the first theme the show puts on until
 * they have it back or dress it themselves. A theme sets the whole window,
 * so what the show wears is nobody's choice: while this is kept, it is what
 * the window's owner wears, for the account's record of worn looks and for
 * the free week, and the show's themes are only passing through.
 */
export interface IWindowBefore {
  worn: IWornChoices;
  /** What each of the two windows had chosen of what a theme sets in both. */
  both: IBothWindows;
  tint: IWindowTintSnapshot;
}

export const WINDOW_BEFORE_KEY = 'fluideq.themeShowBefore';

const read = (): IWindowBefore | undefined => {
  const text = readStored(WINDOW_BEFORE_KEY);
  if (text === null) {
    return undefined;
  }
  try {
    const kept: unknown = JSON.parse(text);
    if (typeof kept !== 'object' || kept === null) {
      return undefined;
    }
    const worn = 'worn' in kept ? choicesOf(kept.worn) : undefined;
    const tint = 'tint' in kept ? tintOf(kept.tint) : undefined;
    const both = 'both' in kept ? readBothWindows(kept.both) : undefined;
    return worn && tint && both ? { worn, tint, both } : undefined;
  } catch {
    // Not a window: as if none had been kept.
    return undefined;
  }
};

let before = read();
const listeners = new Set<() => void>();

const set = (next: IWindowBefore | undefined) => {
  before = next;
  if (next) {
    writeStored(WINDOW_BEFORE_KEY, JSON.stringify(next));
  } else {
    removeStored(WINDOW_BEFORE_KEY);
  }
  listeners.forEach((listener) => listener());
};

export const windowBefore = (): IWindowBefore | undefined => before;

/** Keeps the window as it stands `now`, once: the show's own themes are never kept over it. */
export const keepWindowBefore = (now: IWindowBefore) => {
  if (!before) {
    set(now);
  }
};

export const forgetWindowBefore = () => {
  if (before) {
    set(undefined);
  }
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useWindowBefore = (): IWindowBefore | undefined =>
  useSyncExternalStore(subscribe, windowBefore, windowBefore);

/** As a window that opens reads it, for the tests. */
export const readWindowBeforeAgain = () => {
  before = read();
  listeners.forEach((listener) => listener());
};
