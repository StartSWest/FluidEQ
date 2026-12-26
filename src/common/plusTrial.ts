/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A week of Plus, free, with no card (Ivan, 2026-12-02: "do we have the free
 * trial here too? in the app ui? start 7 day free trial; like the
 * fluidwallpapers app"). FluidWallpapers' own rules carried to FluidEQ; the
 * server takes a start from either app and gives each account one week
 * across both.
 *
 * The trial is a Stripe subscription in `trialing` that the server makes
 * with no payment method and that cancels itself at its end: the play rule
 * already counts it as Plus. Nothing is charged unless the person
 * subscribes. This file holds the types and the pure rules, so the window
 * may import it; the requests stay in main (`main/account/trialService.ts`).
 *
 * The rules, and where each lives:
 * - **Offered at intent only, never at sign-in** (`trialOfferable`): on Get
 *   Plus, and on a scene Plus would play. Nothing opens it on its own at a
 *   sign-in or a start-up. FluidWallpapers also waits for a first scene on
 *   the desktop; FluidEQ's two moments are already ones a scene was wanted
 *   at, so there is no such wait here.
 * - **Once per account**: the server's (`state`: `eligible` only before it).
 * - **Not before this build carries the terms that describe it**: the
 *   server names the Plus terms revision a start needs (`termsVersion`, 16);
 *   a build below it shows nothing.
 * - **No nagging**: nothing opens the offer by itself. FluidWallpapers lets a
 *   locked scene open it once a day; here the Get Plus button itself says
 *   "Try Plus free", wherever it stands, and the offer opens on its press.
 * - **A gentle reminder** (`trialView().reminder`) once, in the last two days.
 * - **A respectful end** (`trialView().ended`): once, with Plus and the
 *   one-tap "what kept you from Plus?".
 * - **After it, only news** (`trialView().news`, `plusNews.ts`): one card in
 *   the corner when looks joined Plus since they last had word of it, a
 *   fortnight apart at the least, and none ever again once they say so.
 */

import {
  plusNewsSince,
  type INewsMail,
  type IPlusNewsMemory,
} from './plusNews';

/** What `library_trial_offer` says of the account. */
export type TTrialOfferState =
  'unavailable' | 'sign-in' | 'eligible' | 'active' | 'ended' | 'ineligible';

const OFFER_STATES: readonly TTrialOfferState[] = [
  'unavailable',
  'sign-in',
  'eligible',
  'active',
  'ended',
  'ineligible',
];

/** The server's offer, as read. */
export interface ITrialOffer {
  /** The admin's switch. */
  enabled: boolean;
  days: number;
  state: TTrialOfferState;
  /** ISO instants, for a trial started (active or ended). */
  startedAt?: string;
  endsAt?: string;
  /** The Plus terms revision a start needs (16). */
  termsVersion: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const instant = (value: unknown): string | undefined =>
  typeof value === 'string' && Number.isFinite(Date.parse(value))
    ? new Date(Date.parse(value)).toISOString()
    : undefined;

/**
 * `library_trial_offer`'s answer, or undefined when it does not read. An
 * active or ended trial without its dates does not read: a countdown is
 * never guessed.
 */
export const parseTrialOffer = (value: unknown): ITrialOffer | undefined => {
  if (
    !isRecord(value) ||
    typeof value.enabled !== 'boolean' ||
    typeof value.days !== 'number' ||
    !Number.isInteger(value.days) ||
    value.days < 1 ||
    value.days > 31 ||
    typeof value.termsVersion !== 'number' ||
    !Number.isInteger(value.termsVersion) ||
    !OFFER_STATES.includes(value.state as TTrialOfferState)
  ) {
    return undefined;
  }
  const state = value.state as TTrialOfferState;
  const startedAt = instant(value.startedAt);
  const endsAt = instant(value.endsAt);
  if ((state === 'active' || state === 'ended') && (!startedAt || !endsAt)) {
    return undefined;
  }
  return {
    enabled: value.enabled,
    days: value.days,
    state,
    ...(startedAt ? { startedAt } : {}),
    ...(endsAt ? { endsAt } : {}),
    termsVersion: value.termsVersion,
  };
};

/**
 * The trial's length until the server has said its own (`library_trial_days`,
 * 7 since premium 0141): the welcome says it before anyone has signed in.
 */
export const TRIAL_DAYS_DEFAULT = 7;

export const HOUR_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * HOUR_MS;

/** The reminder shows in the trial's last two days (its days 6 and 7). */
export const REMINDER_DAYS = 2;
export const REMINDER_BEFORE_MS = REMINDER_DAYS * DAY_MS;
/** "Your trial ended" is shown for this long after the end, if not put away. */
export const ENDED_SHOWN_FOR_MS = 14 * DAY_MS;

/**
 * Whole days left, as people count them: 7 just after it starts, 1 in its
 * last day. Zero once over.
 */
export const trialDaysLeft = (endsAt: string, now: number): number => {
  const left = Date.parse(endsAt) - now;
  return left > 0 ? Math.ceil(left / DAY_MS) : 0;
};

/** What this computer remembers of the account's trial (`trialRecord.ts`). */
export interface ITrialMemory extends IPlusNewsMemory {
  /** The trial (its end, ISO) whose reminder was put away. */
  reminderDismissed?: string;
  /** The trial (its end, ISO) whose "ended" was put away. */
  endedDismissed?: string;
  /** The trial (its end, ISO) whose "why not Plus" was answered here. */
  exitAnswered?: string;
  /**
   * That answer, while the server has not yet kept it: sent again the next
   * time the trial is read, so a tap made offline is not lost.
   */
  exitPending?: TTrialExitReason;
}

export const emptyTrialMemory = (): ITrialMemory => ({});

/**
 * Why there is no free week for the account: its own `ended`, or it is
 * refused one because this person had the week or Plus before (`had`: a member
 * who left, the week taken under another account). The server gives the
 * second no dates, so nothing is said of when.
 */
export type TTrialSpent = 'ended' | 'had';

/** What the window is told of the trial. */
export interface ITrialState {
  signedIn: boolean;
  /**
   * The offer may be shown now, when the person shows intent: the server
   * says eligible, this build carries the terms it needs, and the account
   * has no Plus.
   */
  offerable: boolean;
  /** Days the trial lasts (the server's), for the offer's words. */
  days: number;
  /** The trial running now. */
  active?: {
    endsAt: string;
    daysLeft: number;
    /** Its last two days, and the reminder not put away. */
    reminder: boolean;
  };
  /**
   * The trial is over (not by subscribing), and its end not put away.
   * `answered`: the one-tap "what kept you from Plus?" was answered here.
   */
  ended?: { endsAt: string; answered: boolean };
  /**
   * The account has had its free week and has no Plus now, however long ago
   * and whether or not its ending was put away: what an offer of Plus says.
   * `ended` is the notice, and stops; without this, an account whose week
   * ended a month ago read as one that never had it (Ivan, 2026-12-21: "it
   * should say that your trial ended").
   */
  spent?: TTrialSpent;
  /**
   * A reminder of Plus may be shown, of what joined it after `since` (ISO):
   * the window has the looks, and shows one only when some did.
   */
  news?: { since: string };
  /** The reminders' switch and the account's word on their emails. */
  mail?: INewsMail;
}

export interface ITrialFacts {
  signedIn: boolean;
  offer: ITrialOffer | undefined;
  /** This build's Plus terms revision (`PLUS_TERMS_VERSION`). */
  termsVersion: number;
  /** The account has Plus now (the play rule: a trial counts). */
  member: boolean;
  /** The account's Plus is the trial. */
  memberIsTrial: boolean;
  memory: ITrialMemory;
  /** The server's word on the reminders, once it has said it. */
  mail?: INewsMail;
  now: number;
}

/** The offer may show at an intent: see `ITrialState.offerable`. */
export const trialOfferable = (facts: ITrialFacts): boolean => {
  const { offer } = facts;
  return (
    facts.signedIn &&
    offer !== undefined &&
    offer.enabled &&
    offer.state === 'eligible' &&
    facts.termsVersion >= offer.termsVersion &&
    !facts.member
  );
};

/** Everything the window is told, from the facts. */
export const trialView = (facts: ITrialFacts): ITrialState => {
  const { offer, memory, now } = facts;
  const days = offer?.days ?? TRIAL_DAYS_DEFAULT;
  const base: ITrialState = {
    signedIn: facts.signedIn,
    offerable: trialOfferable(facts),
    days,
    ...(facts.signedIn && facts.mail ? { mail: facts.mail } : {}),
  };
  if (facts.signedIn && offer?.state === 'ineligible' && !facts.member) {
    return { ...base, spent: 'had' };
  }
  if (!facts.signedIn || !offer?.endsAt) {
    return base;
  }
  const { endsAt } = offer;
  const end = Date.parse(endsAt);
  if (offer.state === 'active' && end > now && facts.memberIsTrial) {
    return {
      ...base,
      active: {
        endsAt,
        daysLeft: trialDaysLeft(endsAt, now),
        reminder:
          end - now <= REMINDER_BEFORE_MS &&
          memory.reminderDismissed !== endsAt,
      },
    };
  }
  // Over, unless the account has Plus now: it subscribed, which is not an
  // ending.
  if (
    facts.member ||
    !(offer.state === 'ended' || (offer.state === 'active' && end <= now))
  ) {
    return base;
  }
  // The notice is said once: not when put away, nor long past.
  if (memory.endedDismissed !== endsAt && now - end < ENDED_SHOWN_FOR_MS) {
    return {
      ...base,
      spent: 'ended',
      ended: { endsAt, answered: memory.exitAnswered === endsAt },
    };
  }
  // Only while the server says the reminders are on: one switch for them all.
  const since = facts.mail?.enabled
    ? plusNewsSince(endsAt, memory, now)
    : undefined;
  return { ...base, spent: 'ended', ...(since ? { news: { since } } : {}) };
};

/**
 * Why a trial ended without Plus: the server's own reasons
 * (`report_trial_exit`), in the order the card lists them.
 */
export const TRIAL_EXIT_REASONS = [
  'price',
  'not-enough',
  'free-is-enough',
  'no-time',
  'problems',
  'payment',
  'other',
] as const;
export type TTrialExitReason = (typeof TRIAL_EXIT_REASONS)[number];

export const isTrialExitReason = (value: unknown): value is TTrialExitReason =>
  (TRIAL_EXIT_REASONS as readonly unknown[]).includes(value);

/**
 * Starting the trial: `started`; `terms-changed` when the window showed
 * terms other than this build's (they are shown again); `needs-email` for
 * an unconfirmed address; `needs-update` when the server asks for newer
 * terms than this build carries; `ineligible` (it had its trial, or Plus);
 * `unavailable` (switched off, or the plan not on sale); `signed-out`;
 * `failed` else.
 */
export type TTrialStartResult =
  | 'started'
  | 'terms-changed'
  | 'needs-email'
  | 'needs-update'
  | 'ineligible'
  | 'unavailable'
  | 'signed-out'
  | 'failed';

/**
 * What the window may put away: the reminder of the week's last days, its
 * end, a card of what is new in Plus (once it has been on screen), or every
 * such card for good.
 */
const TRIAL_DISMISSALS = ['reminder', 'ended', 'news', 'news-off'] as const;
export type TTrialDismissal = (typeof TRIAL_DISMISSALS)[number];

export const isTrialDismissal = (value: unknown): value is TTrialDismissal =>
  (TRIAL_DISMISSALS as readonly unknown[]).includes(value);

/** The trial's channels between main and the main window (`main/ipc/plusTrial.ts`). */
export const PLUS_TRIAL_CHANNELS = {
  state: 'plus-trial-state',
  start: 'plus-trial-start',
  dismiss: 'plus-trial-dismiss',
  reportExit: 'plus-trial-report-exit',
  newsMail: 'plus-trial-news-mail',
  changed: 'plus-trial-changed',
} as const;
