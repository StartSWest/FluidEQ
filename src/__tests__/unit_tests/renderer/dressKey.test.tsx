/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { cleanup, renderHook } from '@testing-library/react';
import type { ITrialState } from 'common/plusTrial';
import type { ISubscriptionState } from 'common/subscription';
import { useDressKey } from 'renderer/dress/useDressKey';

/** Who sees "Dress your FluidEQ" (Ivan: "solo sale si no tienen plus"). */

const mock: {
  plus?: ISubscriptionState;
  trial?: ITrialState;
  kept?: object;
} = {};
jest.mock('renderer/plus/plusSubscriptionStore', () => ({
  ...jest.requireActual('renderer/plus/plusSubscriptionStore'),
  usePlusSubscription: () => mock.plus,
}));
jest.mock('renderer/plus/plusTrialStore', () => ({
  usePlusTrial: () => mock.trial,
}));
jest.mock('renderer/dress/weekStore', () => ({
  useWeekKept: () => mock.kept,
}));
jest.mock('renderer/account/accountStore', () => ({
  useAccount: () => ({ status: 'signed-in' }),
}));

const FREE: ISubscriptionState = {
  signedIn: true,
  plans: [
    { id: 'monthly', interval: 'month', priceCents: 799, currency: 'USD' },
  ],
  subscribed: false,
  manageable: false,
};
const week = (daysLeft: number): ITrialState => ({
  signedIn: true,
  offerable: false,
  days: 7,
  // Main's own count, as old as its last answer: the key goes by the clock.
  active: {
    endsAt: new Date(Date.now() + daysLeft * 86_400_000 - 60_000).toISOString(),
    daysLeft: 7,
    reminder: false,
  },
});
const said = (
  plus: ISubscriptionState | undefined,
  trial?: ITrialState,
  kept?: object,
) => {
  Object.assign(mock, { plus, trial, kept });
  return renderHook(() => useDressKey()).result.current;
};

afterEach(cleanup);

describe('who sees the key', () => {
  it('shows it to somebody without Plus', () => {
    expect(said(FREE)).toEqual({ says: 'dress' });
  });

  it('waits for the answer, so a member never sees it for a moment', () => {
    expect(said(undefined)).toBeUndefined();
  });

  it.each([
    ['a member', { subscribed: true }],
    ['an administrator', { everyScene: true as const, plans: [] }],
    ['a suspended account', { suspended: true as const }],
    ['a payment being confirmed', { confirming: true as const }],
    ['Plus not being on sale', { plans: [] }],
  ])('hides it for %s', (_who, more) => {
    expect(said({ ...FREE, ...more })).toBeUndefined();
  });

  it('keeps it all through the free week, quiet until its last two days', () => {
    const plus = { ...FREE, subscribed: true, trial: { endsAt: 'x' } };
    expect(said(plus, week(7))).toEqual({ says: 'week', daysLeft: 7 });
    expect(said(plus, week(3))).toEqual({ says: 'week', daysLeft: 3 });
    expect(said(plus, week(2))).toEqual({ says: 'ending', daysLeft: 2 });
    expect(said(plus, week(1))).toEqual({ says: 'ending', daysLeft: 1 });
  });

  it('offers the window back once a week that dressed it is over', () => {
    expect(said(FREE, undefined, {})).toEqual({ says: 'recover' });
  });
});
