/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import type { IAnnouncement } from 'common/sceneAnnouncements';
import type { TSceneAnnouncementState } from 'main/ipc/sceneAnnouncements';

/**
 * The announcement of new scenes this account has not been shown yet, as
 * main has it (`ipc/sceneAnnouncements.ts`).
 */

let announcement: TSceneAnnouncementState = null;
let subscribed = false;
const listeners = new Set<() => void>();

const notify = () => listeners.forEach((listener) => listener());

const publish = (next: TSceneAnnouncementState) => {
  announcement = next;
  notify();
};

const bridge = () => window.electron?.ipcRenderer;

const start = () => {
  if (subscribed) {
    return () => {};
  }
  subscribed = true;
  const api = bridge();
  api
    ?.getSceneAnnouncement?.()
    .then(publish)
    .catch(() => {
      // No backend, or no handler: nothing to announce, already the state.
    });
  return api?.onSceneAnnouncement?.(publish) ?? (() => {});
};

let stop: (() => void) | undefined;

const subscribe = (listener: () => void) => {
  if (!stop) {
    stop = start();
  }
  listeners.add(listener);
  // The last reader gone, main is no longer listened to: a page that comes
  // back starts again, rather than adding a second listener to the first.
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && stop) {
      stop();
      stop = undefined;
    }
  };
};

const snapshot = (): IAnnouncement | null => announcement;

export const useShownAnnouncement = (): IAnnouncement | null =>
  useSyncExternalStore(subscribe, snapshot, snapshot);

/**
 * The card was put away, by any of its ways out: never shown again on this
 * computer for this account.
 */
export const putAnnouncementAway = async (shownNow: IAnnouncement) => {
  publish(null);
  const next = await bridge()?.sceneAnnouncementSeen?.(shownNow.id);
  if (next !== undefined) {
    publish(next);
  }
};
