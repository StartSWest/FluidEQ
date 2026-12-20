/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  type RefObject,
} from 'react';

/**
 * A chat pane's way into its accounts and back (Ivan, 2026-11-09: "a close
 * button there so we can close the pane and back to chat"): they close by
 * their × or Escape, and hand focus back to what opened them - the line
 * naming the plan, or ⋯, whose Accounts item has gone with its menu. The
 * Studio's chat and Tune with AI are the same here.
 */
export default function useChatAccounts(
  pane: RefObject<HTMLElement | null>,
  isOpen: boolean,
  setOpen: (isOpen: boolean) => void,
) {
  const where = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const from = useRef<HTMLElement | null>(null);

  const open = (opener: HTMLElement | null) => {
    from.current = opener;
    setOpen(true);
  };
  const close = useCallback(() => {
    const opener = from.current;
    from.current = null;
    setOpen(false);
    (opener?.isConnected ? opener : where.current)?.focus();
  }, [setOpen]);

  const leave = useEffectEvent(close);
  useEffect(() => {
    const node = pane.current;
    if (!isOpen || !node) {
      return undefined;
    }
    // Opened from ⋯, focus falls to the page with the menu's item, where
    // Escape would never reach the pane: it starts on the way out instead.
    if (!node.contains(document.activeElement)) {
      closeRef.current?.focus();
    }
    // An open ⋯ menu takes Escape before this hears it (`useChatPopover`).
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        leave();
      }
    };
    node.addEventListener('keydown', onKeyDown);
    return () => node.removeEventListener('keydown', onKeyDown);
  }, [isOpen, pane]);

  return {
    /** The line naming the plan. */
    where,
    /** The accounts' own ×. */
    closeRef,
    open,
    close,
  };
}
