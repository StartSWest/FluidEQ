/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef, useSyncExternalStore } from 'react';

/**
 * Which chats' panes the window shows, for main to keep their Claude Code
 * only while one is up or works (`main/studioChat/chatRest.ts`).
 *
 * A pane that moves - the Studio's chat from its column into a tab as the
 * bench narrows, Tune with AI from the DSP page to the Library's - is one
 * copy unmounted and another mounted in the same commit, so for an instant
 * no pane shows that chat. Counted here and read by one hook at the root
 * when React renders again, main hears the panes as they ended up and never
 * that instant, which would have let a chat's Claude Code go as the member
 * moved it.
 */

/** Keys never hold it: a project's id, or a tuning's encoded key. */
const SEPARATOR = '\u0000';

const shown = new Map<string, number>();
const listeners = new Set<() => void>();
let text = '';

const changed = () => {
  const next = [...shown.keys()].sort().join(SEPARATOR);
  if (next === text) {
    return;
  }
  text = next;
  listeners.forEach((listener) => listener());
};

/** A pane of the chat `key` is up: until the returned call takes it down. */
export const showChatPane = (key: string): (() => void) => {
  shown.set(key, (shown.get(key) ?? 0) + 1);
  changed();
  let isShown = true;
  return () => {
    if (!isShown) {
      return;
    }
    isShown = false;
    const left = (shown.get(key) ?? 1) - 1;
    if (left > 0) {
      shown.set(key, left);
    } else {
      shown.delete(key);
    }
    changed();
  };
};

/** This component is a pane of the chat `key`, while it is mounted. */
export const useChatPane = (key: string | undefined) => {
  useEffect(() => (key === undefined ? undefined : showChatPane(key)), [key]);
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const snapshot = () => text;

const bridge = () => window.electron?.ipcRenderer;

/**
 * Main told of the panes shown, as each change settles: rendered once, at
 * the root, and on its own so a pane coming and going renders nothing else.
 *
 * What it sends is what stands when its effect runs, not what it rendered:
 * at the window's first commit it can run before a pane's own effect has
 * counted that pane. Nothing shown is not said before something has been,
 * so that first moment never reads as every pane gone; main starts out
 * keeping nothing shown anyway.
 */
export function ChatPanesReport(): null {
  const now = useSyncExternalStore(subscribe, snapshot, snapshot);
  const hasSaid = useRef(false);
  useEffect(() => {
    const keys = text === '' ? [] : text.split(SEPARATOR);
    if (keys.length === 0 && !hasSaid.current) {
      return;
    }
    hasSaid.current = true;
    bridge()
      ?.studioChatPanes?.(keys)
      .catch(() => undefined);
  }, [now]);
  return null;
}
