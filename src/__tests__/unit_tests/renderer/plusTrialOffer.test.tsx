/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { renderHook } from '@testing-library/react';
import { usePlusTrialOffered } from 'renderer/components/featureTour/plusTrialOffer';
import { usePlusTrial } from 'renderer/plus/plusTrialStore';

jest.mock('renderer/plus/plusTrialStore', () => ({
  usePlusTrial: jest.fn(),
}));

type TTrial = ReturnType<typeof usePlusTrial>;

const answer = jest.mocked(usePlusTrial);

const trial = (over: Partial<NonNullable<TTrial>>): TTrial => ({
  signedIn: true,
  offerable: false,
  days: 7,
  ...over,
});

const WEEK_END = '2026-12-21T12:00:00.000Z';
const RUNNING = { endsAt: WEEK_END, daysLeft: 7, reminder: false };

afterEach(() => answer.mockReset());

describe("What's New's free week of Plus", () => {
  it('is offered to an account the server would give the week to', () => {
    answer.mockReturnValue(trial({ offerable: true }));
    expect(renderHook(() => usePlusTrialOffered()).result.current).toBe(true);
  });

  it('is offered to someone not signed in, whose sheet asks them to sign in', () => {
    answer.mockReturnValue(trial({ signedIn: false }));
    expect(renderHook(() => usePlusTrialOffered()).result.current).toBe(true);
  });

  it('is never offered to a member or to an account that had its week', () => {
    answer.mockReturnValue(trial({ active: RUNNING }));
    expect(renderHook(() => usePlusTrialOffered()).result.current).toBe(false);
    answer.mockReturnValue(
      trial({ ended: { endsAt: WEEK_END, answered: false } }),
    );
    expect(renderHook(() => usePlusTrialOffered()).result.current).toBe(false);
  });

  it('is not offered before main has answered', () => {
    answer.mockReturnValue(undefined);
    expect(renderHook(() => usePlusTrialOffered()).result.current).toBe(false);
  });

  // A week started from the page makes the account no longer offerable: the
  // page must stay under the person who pressed its button.
  it('keeps the first answer while the panel stays open', () => {
    answer.mockReturnValue(trial({ offerable: true }));
    const { result, rerender } = renderHook(() => usePlusTrialOffered());
    answer.mockReturnValue(trial({ active: RUNNING }));
    rerender();
    expect(result.current).toBe(true);
  });

  it('decides on the first answer that arrives, not on the empty one before it', () => {
    answer.mockReturnValue(undefined);
    const { result, rerender } = renderHook(() => usePlusTrialOffered());
    answer.mockReturnValue(trial({ offerable: true }));
    rerender();
    expect(result.current).toBe(true);
  });
});
