/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState } from 'react';
import type { TLibraryPlanId } from 'common/subscription';
import GetPlusDialog from './GetPlusDialog';
import PlusConfirming from './PlusConfirming';
import PlusMark from './PlusMark';
import { plusConfirming, usePlusSubscription } from './plusSubscriptionStore';
import { usePlusTrial } from './plusTrialStore';
import { noteStoreStep, useSaleFrom } from './saleFrom';
import { useTranslation } from '../utils/I18nContext';

interface IGetPlusButtonProps {
  /** What it says: Get Plus, or Get Plus again after it ended. */
  label: string;
  /** The app's own button classes, loud or quiet as the place recommends. */
  className: string;
  /** The plan the sheet starts on, for a press on one plan's price. */
  plan?: TLibraryPlanId;
  /** Told of the press, as the sheet opens: a look's page wears it once Plus has it. */
  onPress?: () => void;
  /**
   * What it says while the free week is on offer, where the week's own
   * words would not fit: a look card's key, beside its price and its chip.
   * Without it the key names the week.
   */
  trialLabel?: string;
}

/**
 * A way into the Get Plus sheet, wherever Scenes offers Plus - and, while a
 * checkout this account paid is being confirmed, the line that says so in
 * its place, so no place offers a second purchase.
 */
export default function GetPlusButton({
  label,
  className,
  plan,
  onPress,
  trialLabel,
}: IGetPlusButtonProps) {
  const { t } = useTranslation();
  const plus = usePlusSubscription();
  const trial = usePlusTrial();
  const from = useSaleFrom();
  const [open, setOpen] = useState(false);
  // The week with no card is what the sheet leads with while it is on offer,
  // so the way into it says so (`common/plusTrial.ts`).
  let said = label;
  if (trial?.offerable) {
    said = trialLabel ?? t('subscription.trial.button', { days: trial.days });
  }
  return (
    <>
      {plusConfirming(plus) ? (
        <PlusConfirming />
      ) : (
        <button
          type="button"
          className={`${className} plus-get`}
          onClick={() => {
            onPress?.();
            if (from?.item) {
              noteStoreStep('plus', from.item);
            }
            setOpen(true);
          }}
        >
          <PlusMark />
          {said}
        </button>
      )}
      {/* A sheet open when the paid return lands stays, and says the wait
          itself; it is not this button's to take away. */}
      {open && <GetPlusDialog plan={plan} onClose={() => setOpen(false)} />}
    </>
  );
}
