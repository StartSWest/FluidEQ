/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { PlusTrialEnded } from './PlusTrial';
import { plusOnSale, usePlusSubscription } from './plusSubscriptionStore';
import { usePlusTrial } from './plusTrialStore';

/**
 * The week with no card has ended, said once over the gallery
 * (`PlusTrialEnded`), as `PlusLapseCard` says a Plus that stopped. Nothing
 * while the account has Plus: subscribing is not an ending.
 */
export default function PlusTrialEndedCard() {
  const plus = usePlusSubscription();
  const trial = usePlusTrial();
  if (!plus || plus.subscribed || !trial?.ended) {
    return null;
  }
  const { ended } = trial;
  return (
    <PlusTrialEnded
      trial={{ ...trial, ended }}
      canSubscribe={plusOnSale(plus)}
    />
  );
}
