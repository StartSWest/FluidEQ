/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';
import type { IGalleryScene } from 'common/plusGallery';
import type { ISaleFrom } from 'common/storeSteps';
import type { TLibraryPlanId } from 'common/subscription';

/**
 * The Get Plus sheet as the window has it: open or not, and what the press
 * that opened it said. One for the whole window, drawn by `PlusSheetHost`.
 *
 * Each key used to draw its own sheet. But nearly every key that offers Plus
 * goes the moment the account has it - the offer in Scenes, a look's, the
 * account panel's - and took the sheet with it, so somebody who had just
 * paid, or just started the free week, saw the window vanish instead of
 * "Plus is on".
 */
export interface IPlusSheet {
  /** The plan to start on, when the press that opened it named one. */
  plan?: TLibraryPlanId;
  /** The scene whose Get was pressed, offered under Plus to keep for good. */
  keep?: { scene: IGalleryScene; name: string };
  /** Where it was pressed (`saleFrom.tsx`). */
  from?: ISaleFrom;
}

let sheet: IPlusSheet | undefined;
const listeners = new Set<() => void>();

const change = (next: IPlusSheet | undefined) => {
  sheet = next;
  listeners.forEach((listener) => listener());
};

export const openPlusSheet = (opened: IPlusSheet) => change(opened);

export const closePlusSheet = () => change(undefined);

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const snapshot = () => sheet;

export const usePlusSheet = (): IPlusSheet | undefined =>
  useSyncExternalStore(subscribe, snapshot, snapshot);
