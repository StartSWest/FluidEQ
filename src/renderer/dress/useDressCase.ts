/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { trialDaysLeft, type ITrialState } from 'common/plusTrial';
import type { ISubscriptionState } from 'common/subscription';
import { useAccount } from '../account/accountStore';
import { usePlusSubscription } from '../plus/plusSubscriptionStore';
import { usePlusTrial } from '../plus/plusTrialStore';
import { dressCaseOf, type TDressCase } from './dressCase';
import type { IDressLooks } from './dressLooks';
import useWeekNow from './weekClock';
import type { IWeekKept } from './weekOutfit';
import { useWeekKept } from './weekStore';

export interface IDressNow {
  dressCase: TDressCase;
  trial: ITrialState | undefined;
  plus: ISubscriptionState | undefined;
  /** The account signed in, as the server names it. */
  account: string | undefined;
  /** The window they dressed in their week, while it is kept. */
  kept: IWeekKept | undefined;
  daysLeft: number;
  now: number;
}

/** Whom the panel speaks to now, with what it needs to say it. */
export default function useDressCase(
  looks: Pick<IDressLooks, 'isKnown' | 'hasFailed'>,
): IDressNow {
  const { status, identity } = useAccount();
  const plus = usePlusSubscription();
  const trial = usePlusTrial();
  const kept = useWeekKept();
  const endsAt = trial?.active?.endsAt;
  const now = useWeekNow(endsAt);
  const daysLeft = endsAt === undefined ? 0 : trialDaysLeft(endsAt, now);
  const isSignedIn = status === 'signed-in';
  return {
    dressCase: dressCaseOf({
      isSignedIn,
      isStoreKnown: looks.isKnown,
      hasStoreFailed: looks.hasFailed,
      trial,
      plus,
      daysLeft,
      isWindowKept: kept !== undefined,
    }),
    trial,
    plus,
    account: isSignedIn ? identity?.id : undefined,
    kept,
    daysLeft,
    now,
  };
}
