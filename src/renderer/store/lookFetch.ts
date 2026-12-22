/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import type { TLookFetchFailure } from '../../common/lookStore';
import { refreshLookStore } from './lookStoreState';

/**
 * A look's file being brought to this computer (`main/plus/lookStore.ts`,
 * `fetchPack`): asked for when it is wanted, the look a page was opened on
 * or Wear pressed on, never every file at once. Main tells the Store the
 * file is here by its usual word; this only holds what is on its way and
 * what could not come, so the page shows a way to try again rather than
 * waiting for good (Ivan, 2026-12-16: "fix the coming to this computer").
 */
export type TLookFetch =
  { state: 'fetching' } | { state: 'failed'; reason: TLookFetchFailure };

const fetches = new Map<string, TLookFetch>();
const listeners = new Set<() => void>();

const set = (id: string, next: TLookFetch | undefined) => {
  if (next) {
    fetches.set(id, next);
  } else {
    fetches.delete(id);
  }
  listeners.forEach((listener) => listener());
};

/** Asks main for one look's file now; once while it is on its way. */
export const bringLook = (id: string): void => {
  if (fetches.get(id)?.state === 'fetching') {
    return;
  }
  const api = window.electron?.ipcRenderer;
  // A window still on the bridge from before this (until the app restarts):
  // asking for the Store again is how a file came then.
  if (!api?.fetchLookPack) {
    refreshLookStore().catch(() => undefined);
    return;
  }
  set(id, { state: 'fetching' });
  api
    .fetchLookPack(id)
    .then((outcome) =>
      set(
        id,
        outcome.ok ? undefined : { state: 'failed', reason: outcome.reason },
      ),
    )
    .catch(() => set(id, { state: 'failed', reason: 'failed' }));
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** The same outside React (`themeShow/showPlayer.ts`), and told of each change. */
export const lookFetch = (id: string): TLookFetch | undefined =>
  fetches.get(id);
export const watchLookFetches = subscribe;

/** How many looks could not be brought: changes as one fails or is asked again. */
export const useFailedLooks = (): number =>
  useSyncExternalStore(
    subscribe,
    () =>
      [...fetches.values()].filter(({ state }) => state === 'failed').length,
    () => 0,
  );

/** Where one look's file stands: on its way, failed, or nothing asked. */
export const useLookFetch = (id: string): TLookFetch | undefined =>
  useSyncExternalStore(
    subscribe,
    () => fetches.get(id),
    () => undefined,
  );
