/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { REMINDER_DAYS, trialDaysLeft } from 'common/plusTrial';
import { useAccount } from '../account/accountStore';
import {
  plusConfirming,
  plusShown,
  usePlusSubscription,
} from '../plus/plusSubscriptionStore';
import { usePlusTrial } from '../plus/plusTrialStore';
import useWeekNow from './weekClock';
import { useWeekKept } from './weekStore';

/**
 * WHO SEES THE KEY, AND WHAT IT SAYS (Ivan, 2026-12-21: "que resalte bien
 * pero solo sale si no tienen plus"). Nobody with Plus ever does: not a
 * member, not an administrator. In the free week it stays, and stops calling:
 * it was gone until the last two days, and with it the only way back to what
 * there still was to try.
 *
 * Nothing before main has answered: a member must not see it for a moment at
 * every start. Nothing where Plus is not on sale, for a suspended account, or
 * while a payment is being confirmed: there is nothing to offer then.
 */
export type TDressKey =
  /** Without Plus. */
  | { says: 'dress' }
  /** The week runs: there, and quiet. */
  | { says: 'week'; daysLeft: number }
  /** The week's last days. */
  | { says: 'ending'; daysLeft: number }
  /** The week is over and the window it dressed is kept: ask again. */
  | { says: 'recover' };

export const useDressKey = (): TDressKey | undefined => {
  const plus = usePlusSubscription();
  const trial = usePlusTrial();
  const kept = useWeekKept();
  const account = useAccount();
  const endsAt = trial?.active?.endsAt;
  const now = useWeekNow(endsAt);
  if (
    !plus ||
    !plusShown(plus) ||
    plus.suspended ||
    plus.everyScene ||
    plusConfirming(plus)
  ) {
    return undefined;
  }
  if (plus.subscribed) {
    if (!plus.trial || endsAt === undefined) {
      return undefined;
    }
    const daysLeft = trialDaysLeft(endsAt, now);
    if (daysLeft === 0) {
      return undefined;
    }
    return { says: daysLeft > REMINDER_DAYS ? 'week' : 'ending', daysLeft };
  }
  if (plus.plans.length === 0) {
    return undefined;
  }
  return account.status === 'signed-in' && kept
    ? { says: 'recover' }
    : { says: 'dress' };
};
