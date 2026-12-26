/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  DAY_MS,
  ENDED_SHOWN_FOR_MS,
  emptyTrialMemory,
  trialView,
  type ITrialFacts,
  type TTrialOfferState,
} from '../../../common/plusTrial';

/**
 * An account whose free week is over is known as one for good, not only while
 * its notice may show: the offers of Plus say so (Ivan, 2026-12-21, an
 * account whose week had ended a while ago and that was told nothing of it).
 */

const NOW = Date.parse('2026-12-21T12:00:00.000Z');
const facts = (
  state: TTrialOfferState,
  endedAgo: number | undefined,
  more: Partial<ITrialFacts> = {},
): ITrialFacts => ({
  signedIn: true,
  offer: {
    enabled: true,
    days: 7,
    state,
    ...(endedAgo === undefined
      ? {}
      : {
          startedAt: new Date(NOW - endedAgo - 7 * DAY_MS).toISOString(),
          endsAt: new Date(NOW - endedAgo).toISOString(),
        }),
    termsVersion: 16,
  },
  termsVersion: 20,
  member: false,
  memberIsTrial: false,
  memory: emptyTrialMemory(),
  now: NOW,
  ...more,
});

it('says the week is spent long after its notice stops', () => {
  const view = trialView(facts('ended', ENDED_SHOWN_FOR_MS + DAY_MS));
  expect(view.spent).toBe('ended');
  expect(view.ended).toBeUndefined();
});

it('says it once the notice was put away, and while it shows', () => {
  const endsAt = new Date(NOW - DAY_MS).toISOString();
  const away = trialView(
    facts('ended', DAY_MS, { memory: { endedDismissed: endsAt } }),
  );
  expect(away.spent).toBe('ended');
  expect(away.ended).toBeUndefined();
  const shown = trialView(facts('ended', DAY_MS));
  expect(shown.spent).toBe('ended');
  expect(shown.ended).toEqual({ endsAt, answered: false });
});

it('says an account refused the week has had Plus before, with no date', () => {
  const view = trialView(facts('ineligible', undefined));
  expect(view.spent).toBe('had');
  expect(view.ended).toBeUndefined();
  expect(
    trialView(facts('ineligible', undefined, { member: true })).spent,
  ).toBeUndefined();
});

it('control: not of a week to come, one running, or an account with Plus', () => {
  expect(trialView(facts('eligible', undefined)).spent).toBeUndefined();
  expect(
    trialView(facts('active', -DAY_MS, { member: true, memberIsTrial: true }))
      .spent,
  ).toBeUndefined();
  expect(
    trialView(facts('ended', 30 * DAY_MS, { member: true })).spent,
  ).toBeUndefined();
  // Nobody has said: signed out, no answer yet, or the week not on offer.
  expect(
    trialView(facts('ineligible', undefined, { signedIn: false })).spent,
  ).toBeUndefined();
  expect(
    trialView(facts('eligible', undefined, { offer: undefined })).spent,
  ).toBeUndefined();
  expect(trialView(facts('unavailable', undefined)).spent).toBeUndefined();
});
