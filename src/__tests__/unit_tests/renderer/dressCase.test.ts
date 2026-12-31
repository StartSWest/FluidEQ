/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ITrialState } from 'common/plusTrial';
import type { ISubscriptionState } from 'common/subscription';
import {
  dressCaseOf,
  type IDressFacts,
  type TDressCase,
} from 'renderer/dress/dressCase';

/**
 * Whom "Dress your FluidEQ" speaks to: every case of the free week, each its
 * own and never two (Ivan, 2026-12-26: "revisa todos los casos cuando estan en
 * el trial, cuando se les acaba el trial, etc").
 */

const PLUS: ISubscriptionState = {
  signedIn: true,
  plans: [],
  subscribed: false,
  manageable: false,
};
const TRIAL: ITrialState = { signedIn: true, offerable: false, days: 7 };
const running: ITrialState = {
  ...TRIAL,
  active: { endsAt: 'x', daysLeft: 0, reminder: false },
};
const inWeek: ISubscriptionState = {
  ...PLUS,
  subscribed: true,
  trial: { endsAt: 'x' },
};
const ended = { endsAt: 'x', answered: false };

const facts = (more: Partial<IDressFacts>): IDressFacts => ({
  isSignedIn: true,
  isStoreKnown: true,
  hasStoreFailed: false,
  trial: TRIAL,
  plus: PLUS,
  daysLeft: 0,
  isWindowKept: false,
  ...more,
});

it.each<[string, TDressCase, Partial<IDressFacts>]>([
  ['nobody signed in', 'signed-out', { isSignedIn: false, plus: undefined }],
  ['nothing answered yet', 'asking', { trial: undefined, plus: undefined }],
  ['the Store not answered yet', 'asking', { isStoreKnown: false }],
  ['the Store out of reach', 'offline', { hasStoreFailed: true }],
  [
    'nothing in reach',
    'offline',
    { hasStoreFailed: true, trial: undefined, plus: undefined },
  ],
  ['a week to start', 'free', { trial: { ...TRIAL, offerable: true } }],
  ['the week running', 'week', { trial: running, plus: inWeek, daysLeft: 3 }],
  [
    'its last two days',
    'last-days',
    { trial: running, plus: inWeek, daysLeft: 2 },
  ],
  ['its last day', 'last-days', { trial: running, plus: inWeek, daysLeft: 1 }],
  [
    'the week just over',
    'over',
    { trial: { ...TRIAL, spent: 'ended', ended }, isWindowKept: true },
  ],
  [
    'the week long over, its window kept',
    'kept',
    { trial: { ...TRIAL, spent: 'ended' }, isWindowKept: true },
  ],
  [
    'Plus had, and left',
    'left',
    {
      trial: { ...TRIAL, spent: 'had' },
      plus: { ...PLUS, manageable: true },
    },
  ],
  ['no week for them', 'spent', { trial: { ...TRIAL, spent: 'had' } }],
  ['no week on offer', 'plus', {}],
  ['Plus of their own', 'theirs', { plus: { ...PLUS, subscribed: true } }],
])('%s is "%s"', (_who, expected, more) => {
  expect(dressCaseOf(facts(more))).toBe(expected);
});

it('does not wait for the Store to say that the week runs, or is over', () => {
  const unanswered = { isStoreKnown: false };
  expect(
    dressCaseOf(
      facts({ ...unanswered, trial: running, plus: inWeek, daysLeft: 5 }),
    ),
  ).toBe('week');
  expect(
    dressCaseOf(facts({ ...unanswered, trial: { ...TRIAL, ended } })),
  ).toBe('over');
});
