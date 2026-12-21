/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect } from 'react';
import { PlusTrialEnded } from './PlusTrial';
import { plusOnSale, usePlusSubscription } from './plusSubscriptionStore';
import { holdTrialEndedCard, usePlusTrial } from './plusTrialStore';
import SaleFrom from './saleFrom';

/**
 * The week with no card has ended, said once over the gallery
 * (`PlusTrialEnded`), as `PlusLapseCard` says a Plus that stopped. Nothing
 * while the account has Plus: subscribing is not an ending. Every other tab
 * is told by `PlusTrialEndedNotice`, which stands down while this is up.
 */
export default function PlusTrialEndedCard() {
  const plus = usePlusSubscription();
  const trial = usePlusTrial();
  const isUp =
    plus !== undefined && !plus.subscribed && trial?.ended !== undefined;
  useEffect(() => (isUp ? holdTrialEndedCard() : undefined), [isUp]);
  if (!plus || plus.subscribed || !trial?.ended) {
    return null;
  }
  const { ended } = trial;
  return (
    <SaleFrom place="trial-ended">
      <PlusTrialEnded
        trial={{ ...trial, ended }}
        canSubscribe={plusOnSale(plus)}
      />
    </SaleFrom>
  );
}
