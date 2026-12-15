/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useRef } from 'react';
import { usePlusSubscription } from '../../plus/plusSubscriptionStore';

/** The id of the Scenes What's New page that says what Plus brings. */
export const GET_PLUS_SLIDE = 'get-plus-27';

/**
 * Whether What's New shows what Plus brings (Ivan, 2026-12-15: "add 1 that
 * is get plus to get amazing things"): to everybody who could get it, signed
 * in or not, and never to a member, nor to a suspended account, which cannot
 * buy.
 *
 * Decided once, on the first answer main gives, for as long as the panel is
 * open, as the free week's page is (`plusTrialOffer.ts`): Plus got from the
 * page must not pull the page out from under the person on it, nor shift
 * the slides after it.
 */
export const useGetPlusOffered = (): boolean => {
  const plus = usePlusSubscription();
  const decided = useRef<boolean | undefined>(undefined);
  if (decided.current === undefined && plus !== undefined) {
    decided.current = !plus.subscribed && plus.suspended !== true;
  }
  return decided.current ?? false;
};
