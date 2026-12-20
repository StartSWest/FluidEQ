/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { renderHook } from '@testing-library/react';
import { useGetPlusOffered } from 'renderer/components/featureTour/getPlusOffer';
import { usePlusSubscription } from 'renderer/plus/plusSubscriptionStore';

jest.mock('renderer/plus/plusSubscriptionStore', () => ({
  usePlusSubscription: jest.fn(),
}));

type TPlus = ReturnType<typeof usePlusSubscription>;

const answer = jest.mocked(usePlusSubscription);

const plus = (over: Partial<NonNullable<TPlus>>): TPlus => ({
  signedIn: true,
  plans: [],
  subscribed: false,
  manageable: false,
  ...over,
});

const offered = () => renderHook(() => useGetPlusOffered()).result.current;

afterEach(() => answer.mockReset());

describe("What's New's Get Plus page", () => {
  it('is shown to an account without Plus, and to someone not signed in', () => {
    answer.mockReturnValue(plus({}));
    expect(offered()).toBe(true);
    answer.mockReturnValue(plus({ signedIn: false }));
    expect(offered()).toBe(true);
  });

  it('is never shown to a member, nor to a suspended account', () => {
    answer.mockReturnValue(plus({ subscribed: true, manageable: true }));
    expect(offered()).toBe(false);
    answer.mockReturnValue(plus({ suspended: true }));
    expect(offered()).toBe(false);
  });

  it('is not shown before main has answered', () => {
    answer.mockReturnValue(undefined);
    expect(offered()).toBe(false);
  });

  // Plus got from the page's own button must not pull the page away from
  // the person who pressed it, nor shift the slides after it.
  it('keeps the first answer while the panel stays open', () => {
    answer.mockReturnValue(plus({}));
    const { result, rerender } = renderHook(() => useGetPlusOffered());
    answer.mockReturnValue(plus({ subscribed: true }));
    rerender();
    expect(result.current).toBe(true);
  });

  it('decides on the first answer that arrives, not on the empty one before it', () => {
    answer.mockReturnValue(undefined);
    const { result, rerender } = renderHook(() => useGetPlusOffered());
    answer.mockReturnValue(plus({}));
    rerender();
    expect(result.current).toBe(true);
  });
});
