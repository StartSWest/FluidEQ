/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * When the maker's note asking for support comes up by itself (Ivan,
 * 2026-12-08): on the first launch, once the welcome is out of the way, and
 * then once a week until it is answered with "I already support FluidEQ".
 * Closing it, or pressing Support without saying it went through, is not an
 * answer, so it comes back the week after.
 *
 * Decided from dates kept on this machine, read when the window opens and
 * each time it comes back to the front - never from a timer counting down.
 * Nothing about it leaves the machine.
 */

/**
 * When the note was last in front of this person, as epoch milliseconds: put
 * up by itself, or met on the last page of What's New, which says the same.
 */
export const SUPPORT_NOTE_SHOWN_KEY = 'fluideq.supportNote.lastShown';

/** A week between one showing and the next. */
export const SUPPORT_NOTE_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;

/** The stored time, or nothing for a value that is absent or unreadable. */
export const readSupportNoteShown = (
  raw: string | null,
): number | undefined => {
  if (raw === null) {
    return undefined;
  }
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? value : undefined;
};

interface ISupportNoteFacts {
  now: number;
  lastShown: number | undefined;
  /** The self-declared flag "I contributed" and "I already support" set. */
  hasContributed: boolean;
  /** A Plus member already pays for the work every month. */
  isPlusMember: boolean;
}

/**
 * Whether a week has gone by since the note was last seen, or it never was.
 * A last showing in the future means the clock was set back; waiting for that
 * date to come round again could hide the note for years, so it counts as due.
 */
export const isSupportNoteDue = ({
  now,
  lastShown,
  hasContributed,
  isPlusMember,
}: ISupportNoteFacts): boolean => {
  if (hasContributed || isPlusMember) {
    return false;
  }
  if (lastShown === undefined || lastShown > now) {
    return true;
  }
  return now - lastShown >= SUPPORT_NOTE_INTERVAL_MS;
};
