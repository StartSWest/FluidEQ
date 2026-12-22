/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { REMINDER_DAYS } from 'common/plusTrial';
import { useAccount } from '../account/accountStore';
import {
  plusConfirming,
  plusShown,
  usePlusSubscription,
} from '../plus/plusSubscriptionStore';
import { usePlusTrial } from '../plus/plusTrialStore';
import { useWeekKept } from './weekStore';

/**
 * WHO SEES THE KEY, AND WHAT IT SAYS (Ivan, 2026-12-21: "que resalte bien
 * pero solo sale si no tienen plus"). Nobody with Plus ever does: not a
 * member, not an administrator, and not the free week, which is Plus, until
 * its last two days.
 *
 * Nothing before main has answered: a member must not see it for a moment at
 * every start. Nothing where Plus is not on sale, for a suspended account, or
 * while a payment is being confirmed: there is nothing to offer then.
 */
export type TDressKey =
  /** Without Plus. */
  | { says: 'dress' }
  /** The week's last days. */
  | { says: 'ending'; daysLeft: number }
  /** The week is over and the window it dressed is kept: ask again. */
  | { says: 'recover' };

export const useDressKey = (): TDressKey | undefined => {
  const plus = usePlusSubscription();
  const trial = usePlusTrial();
  const kept = useWeekKept();
  const account = useAccount();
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
    const daysLeft = plus.trial ? trial?.active?.daysLeft : undefined;
    return daysLeft !== undefined && daysLeft <= REMINDER_DAYS
      ? { says: 'ending', daysLeft }
      : undefined;
  }
  if (plus.plans.length === 0) {
    return undefined;
  }
  return account.status === 'signed-in' && kept
    ? { says: 'recover' }
    : { says: 'dress' };
};
