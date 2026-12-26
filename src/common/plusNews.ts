/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ILookListing } from './lookStore';

/**
 * WHAT IS NEW IN PLUS FOR SOMEBODY WHOSE FREE WEEK ENDED (Ivan, 2026-12-25:
 * "in the app remind users of amazing things if they subscribe").
 *
 * A reminder with nothing new in it is a nag, so there is one only when looks
 * joined Plus since the person last had word of it: since their week ended,
 * and then since the last reminder. Both are the same rule, one moment
 * (`plusNewsSince`), which also keeps two reminders a fortnight apart and the
 * first one a fortnight from the question the week itself ends with.
 *
 * It is the corner's own card for a new look (`NewLookNotice`) in other
 * words, never a second one beside it.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/** The least time between two words about Plus to the same person. */
export const PLUS_NEWS_APART_MS = 14 * DAY_MS;

/** What this computer remembers of the reminders, for one account. */
export interface IPlusNewsMemory {
  /** When the last one was on screen (ISO). */
  newsToldAt?: string;
  /** "Don't remind me again" was pressed: none, ever. */
  newsOff?: true;
}

/**
 * The moment what is new is counted from, or undefined while no reminder may
 * be shown: they asked for none, or heard of Plus less than a fortnight ago.
 */
export const plusNewsSince = (
  endedAt: string,
  memory: IPlusNewsMemory,
  now: number,
): string | undefined => {
  if (memory.newsOff) {
    return undefined;
  }
  const toldAt = memory.newsToldAt ? Date.parse(memory.newsToldAt) : 0;
  const since = Math.max(Date.parse(endedAt), toldAt);
  return now - since >= PLUS_NEWS_APART_MS
    ? new Date(since).toISOString()
    : undefined;
};

/**
 * The looks on sale that joined Plus after `since` and are not theirs, the
 * newest first and whole themes before single parts. One this build cannot
 * draw (`newer`) is left out: a reminder never leads to a look they could not
 * put on.
 */
export const joinedPlusSince = (
  listing: readonly ILookListing[],
  since: number,
  now: number,
): ILookListing[] =>
  listing
    .filter(
      (look) =>
        look.onSale &&
        !look.owned &&
        look.kind !== 'newer' &&
        (look.opensAt ?? 0) <= now &&
        look.plusFrom !== undefined &&
        look.plusFrom > since &&
        look.plusFrom <= now,
    )
    .sort(
      (a, b) =>
        Number(b.kind === 'theme') - Number(a.kind === 'theme') ||
        (b.plusFrom ?? 0) - (a.plusFrom ?? 0),
    );

/**
 * The reminders as the server has them for this account: its one switch for
 * all of them, and whether the account asked for the emails. Absent from the
 * window's state while there is neither, and then no box asks.
 */
export interface INewsMail {
  /** The server’s switch: off, no card is shown and nobody is asked. */
  enabled: boolean;
  /** The account ticked the box, and FluidEQ may write to it. */
  on: boolean;
}

/** Where the box was ticked or unticked, kept with the answer. */
export const NEWS_MAIL_PLACES = ['reminder', 'week-start', 'account'] as const;
export type TNewsMailPlace = (typeof NEWS_MAIL_PLACES)[number];

export const isNewsMailPlace = (value: unknown): value is TNewsMailPlace =>
  (NEWS_MAIL_PLACES as readonly unknown[]).includes(value);

/** The server's answer (`plus_news_mail`), or undefined when there is nothing to show. */
export const parseNewsMail = (value: unknown): INewsMail | undefined => {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  const { enabled, on } = value as Record<string, unknown>;
  // One who said yes can always take it back, also while nobody is asked.
  return typeof enabled === 'boolean' &&
    typeof on === 'boolean' &&
    (enabled || on)
    ? { enabled, on }
    : undefined;
};
