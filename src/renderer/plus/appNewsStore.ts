/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';
import {
  currentAppNews,
  EMPTY_NEWS,
  type IAppNews,
  type IAppNewsState,
} from 'common/appNews';

let state = EMPTY_NEWS;
let preview: IAppNews | undefined;
let open = false;
let revision = 0;
let nextExpiry = Number.POSITIVE_INFINITY;
let stop: (() => void) | undefined;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());
const api = () => window.electron?.ipcRenderer;
const publish = (next: IAppNewsState) => {
  state = next;
  nextExpiry = Math.min(...state.items.map((item) => item.expiresAt));
  revision += 1;
  notify();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  if (!stop) {
    const off = api()?.onAppNews?.(publish);
    /** Resolves once the answer is published, or passed over as stale. */
    const read = async (refresh = false) => {
      const before = revision;
      try {
        const next = await api()?.getAppNews?.(refresh);
        if (next && before === revision) {
          publish(next);
        }
      } catch {
        // Main pushes the feed again on its own next refresh.
      }
    };
    // Main asks the server on launch, on every account change and on its
    // come-back signal (`sceneAnnouncements.ts`, `comeBackSignals.ts`) and
    // pushes the answer here. This store used to ask again on every focus,
    // visibility change and `online`: 26,232 calls on 2026-11-28, 38% of the
    // server's requests, nearly all answered with an empty list. Only a feed
    // main could not read is asked for again when the network returns, and
    // once: not while that read is in flight, and not once the feed answered.
    let recovering = false;
    const reconnect = () => {
      if (!state.offline || recovering) {
        return;
      }
      recovering = true;
      read(true).finally(() => {
        recovering = false;
      });
    };
    window.addEventListener('online', reconnect);
    read().catch(() => undefined);
    stop = () => {
      off?.();
      window.removeEventListener('online', reconnect);
    };
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      stop?.();
      stop = undefined;
    }
  };
};

export const useAppNews = () =>
  useSyncExternalStore(
    subscribe,
    () => state,
    () => EMPTY_NEWS,
  );
export const useNewsOpen = () =>
  useSyncExternalStore(
    subscribe,
    () => open,
    () => false,
  );
export const useNewsPreview = () =>
  useSyncExternalStore(
    subscribe,
    () => preview,
    () => undefined,
  );
export const openAppNews = () => {
  open = true;
  notify();
};
export const closeAppNews = () => {
  open = false;
  preview = undefined;
  notify();
};
/** An admin draft cannot outlive the authorized editor that opened it. */
export const clearNewsPreview = () => {
  if (preview) {
    closeAppNews();
  }
};
export const previewAppNews = (item: IAppNews) => {
  preview = item;
  open = true;
  notify();
};

export const putNewsAway = async (newsId: number) => {
  const item = state.items.find((entry) => entry.id === newsId);
  if (!item || !state.unread.includes(item.id)) {
    return;
  }
  publish({
    ...state,
    unread: state.unread.filter(
      (id) =>
        !state.items.some(
          (entry) => entry.id === id && entry.startsAt <= item.startsAt,
        ),
    ),
  });
  const ticket = revision;
  try {
    const next = await api()?.appNewsSeen?.(item.id);
    // A sign-out/feed push can overtake the acknowledgement from main.
    if (next && ticket === revision) {
      publish(next);
    }
  } catch {
    // Keep the session dismissal when main is temporarily unavailable.
  }
};

/** Expiration is reevaluated on painted frames and events, never a feed poll. */
export const expirePaintedNews = () => {
  if (Date.now() < nextExpiry) {
    return;
  }
  const items = currentAppNews(state.items);
  if (items.length !== state.items.length) {
    publish({
      ...state,
      items,
      unread: state.unread.filter((id) => items.some((item) => item.id === id)),
    });
  }
};

export const resetAppNewsStore = () => {
  stop?.();
  stop = undefined;
  state = EMPTY_NEWS;
  preview = undefined;
  open = false;
  revision += 1;
  nextExpiry = Number.POSITIVE_INFINITY;
  listeners.clear();
};
