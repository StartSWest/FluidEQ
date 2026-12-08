/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  isSupportNoteDue,
  readSupportNoteShown,
  SUPPORT_NOTE_SHOWN_KEY,
} from 'common/supportNote';
import { usePlusSubscription } from '../plus/plusSubscriptionStore';
import { useWindowMode } from '../player/windowModeStore';

/**
 * Records that the note was in front of the person now. Called when it opens
 * and when the last page of What's New, which carries the same words, is
 * reached: someone who read to the end has seen it for this week.
 */
export const markSupportNoteShown = (now: number = Date.now()) => {
  try {
    localStorage.setItem(SUPPORT_NOTE_SHOWN_KEY, String(now));
  } catch {
    // Storage refused (a full or locked profile): the note comes back at the
    // next launch instead of in a week, which is the gentler failure than
    // never asking again.
  }
};

const readLastShown = (): number | undefined => {
  try {
    return readSupportNoteShown(localStorage.getItem(SUPPORT_NOTE_SHOWN_KEY));
  } catch {
    return undefined;
  }
};

/**
 * Any dialog standing in the window, whoever opened it. The shell's own are
 * passed in as `blocked` and re-checked as they close; this catches the rest
 * (the engine's, a page's own) at the moment of deciding.
 */
const anotherDialogOpen = () =>
  document.querySelector('[aria-modal="true"]') !== null;

interface ISupportNoteScheduleProps {
  /**
   * Something the note must not cover: one of the shell's dialogs, the
   * welcome, Karaoke or a film in front, the window full screen.
   */
  blocked: boolean;
  hasContributed: boolean;
}

/**
 * Whether the maker's note is up, and the way to put it away.
 *
 * Asked at launch and each time the window comes back to the front; an ask
 * that finds the window busy waits, and is answered the moment the shell's
 * dialogs that were in the way close (the welcome tour on a first launch).
 * The compact player is never covered: the note waits for the full window.
 */
const useSupportNoteSchedule = ({
  blocked,
  hasContributed,
}: ISupportNoteScheduleProps) => {
  const isPlusMember = usePlusSubscription()?.subscribed === true;
  const { mode } = useWindowMode();
  const [isOpen, setIsOpen] = useState(false);
  // Each launch and each return to the front is one ask, counted so a second
  // ask while the first still waits is not lost in a state that did not change.
  const [asks, setAsks] = useState(1);
  const answered = useRef(0);

  useEffect(() => {
    const ask = () => {
      if (document.visibilityState === 'visible') {
        setAsks((count) => count + 1);
      }
    };
    window.addEventListener('focus', ask);
    document.addEventListener('visibilitychange', ask);
    return () => {
      window.removeEventListener('focus', ask);
      document.removeEventListener('visibilitychange', ask);
    };
  }, []);

  useEffect(() => {
    if (isOpen || answered.current >= asks) {
      return;
    }
    const busy =
      blocked ||
      mode === 'player' ||
      document.visibilityState !== 'visible' ||
      anotherDialogOpen();
    if (busy) {
      // Waits for whatever is in the way; the next return to the front asks
      // again if it closes without the shell hearing of it.
      return;
    }
    answered.current = asks;
    const now = Date.now();
    if (
      isSupportNoteDue({
        now,
        lastShown: readLastShown(),
        hasContributed,
        isPlusMember,
      })
    ) {
      markSupportNoteShown(now);
      setIsOpen(true);
    }
  }, [asks, blocked, mode, hasContributed, isPlusMember, isOpen]);

  const close = useCallback(() => setIsOpen(false), []);
  return { isOpen, close };
};

export default useSupportNoteSchedule;
