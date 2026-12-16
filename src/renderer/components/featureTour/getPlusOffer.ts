/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useRef } from 'react';
import { usePlusSubscription } from '../../plus/plusSubscriptionStore';

/** The id of the What's New page that says what Plus brings. */
export const GET_PLUS_SLIDE = 'get-plus-27';

/** The id of the What's New page that walks the Plus tab itself. */
export const PLUS_TAB_SLIDE = 'store-27';

/**
 * Whether What's New shows what Plus brings (Ivan, 2026-12-15: "add 1 that
 * is get plus to get amazing things"): to everybody who could get it, signed
 * in or not, and never to a member, nor to a suspended account, which cannot
 * buy. Whoever is not shown it is shown the Plus tab's page in its place, so
 * each person meets one page of Plus, first (2026-12-16: "you have two get
 * plus and plus what are they for?").
 *
 * Decided once, on the first answer main gives, for as long as the panel is
 * open: Plus got from the page must not swap the page out from under the
 * person on it, nor shift the slides after it.
 */
export const useGetPlusOffered = (): boolean => {
  const plus = usePlusSubscription();
  const decided = useRef<boolean | undefined>(undefined);
  if (decided.current === undefined && plus !== undefined) {
    decided.current = !plus.subscribed && plus.suspended !== true;
  }
  return decided.current ?? false;
};
