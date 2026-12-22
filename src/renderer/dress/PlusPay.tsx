/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useId, useState } from 'react';
import type { ISubscriptionState } from 'common/subscription';
import PlanRows from '../plus/PlanRows';
import PlusConfirming from '../plus/PlusConfirming';
import PlusMark from '../plus/PlusMark';
import StoreTermsDialog from '../plus/StoreTermsDialog';
import { useManagePlus, type IGetPlusCheckout } from '../plus/useGetPlus';
import { useTranslation } from '../utils/I18nContext';

/**
 * Plus paid for where the window is: the plans, the one loud button, and the
 * terms it is paid under a press away, as the Get Plus sheet has them
 * (`useGetPlusCheckout`). Stripe's page opens in the browser and this waits
 * on the account itself, never on a clock.
 */
export default function PlusPay({
  plus,
  checkout,
  label,
  onPay,
}: {
  plus: ISubscriptionState;
  checkout: IGetPlusCheckout;
  /** What the button says: the window, not the price. */
  label: string;
  /** Told of the press, before Stripe's page is asked for. */
  onPay?: () => void;
}) {
  const { t } = useTranslation();
  const plansId = useId();
  const manage = useManagePlus();
  const [isReadingTerms, setIsReadingTerms] = useState(false);
  if (checkout.confirming) {
    return <PlusConfirming />;
  }
  return (
    <div className="dress-pay">
      <span id={plansId} className="dress-pay__label">
        {t('subscription.sheet.choose')}
      </span>
      <PlanRows
        plans={plus.plans}
        selected={checkout.selected}
        onSelect={checkout.select}
        disabled={checkout.opening}
        labelledBy={plansId}
      />
      {checkout.waiting && (
        <p className="store-status" role="status">
          <span className="store-status__spinner" aria-hidden="true" />
          {t('subscription.sheet.waiting')}
        </p>
      )}
      <button
        type="button"
        className={`button dress-loud${checkout.waiting ? ' subtle' : ''}${
          checkout.opening ? ' is-running' : ''
        }`}
        aria-busy={checkout.opening}
        disabled={checkout.opening || checkout.selected === undefined}
        onClick={() => {
          onPay?.();
          checkout.pay();
        }}
      >
        <PlusMark />
        {checkout.waiting ? t('subscription.sheet.again') : label}
      </button>
      {checkout.failure && (
        <p className="gallery-dialog__error" role="alert">
          {t(checkout.failure)}
        </p>
      )}
      {checkout.alreadySubscribed && (
        <button
          type="button"
          className={`button small subtle${manage.busy ? ' is-running' : ''}`}
          aria-busy={manage.busy}
          onClick={manage.manage}
        >
          {t('subscription.manage')}
        </button>
      )}
      {manage.said && (
        <p className="gallery-fine" role="status">
          {t(manage.said)}
        </p>
      )}
      <p className="dress-fine">
        {t('subscription.sheet.renews')} {t('subscription.sheet.fine')}{' '}
        <button
          type="button"
          className="store-fine__terms"
          onClick={() => setIsReadingTerms(true)}
        >
          {t('terms.link')}
        </button>
      </p>
      {isReadingTerms && (
        <StoreTermsDialog onClose={() => setIsReadingTerms(false)} />
      )}
    </div>
  );
}
