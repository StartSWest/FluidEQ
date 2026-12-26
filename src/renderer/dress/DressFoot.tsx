/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useState, type ReactNode } from 'react';
import type { TranslationKey } from 'common/i18n';
import { SCENE_PRICE_CREDITS } from 'common/sceneStore';
import type { ISubscriptionState } from 'common/subscription';
import { requestAccountPanel } from '../account/accountPanel';
import Glyph from '../community/Glyph';
import BuySceneDialog from '../plus/BuySceneDialog';
import { creditsText } from '../plus/credits';
import { useStartTrial } from '../plus/PlusTrialOffer';
import { plusDate } from '../plus/plusWords';
import SaleFrom, { noteStoreStep } from '../plus/saleFrom';
import StoreTermsDialog from '../plus/StoreTermsDialog';
import { useGetPlusCheckout } from '../plus/useGetPlus';
import BuyLookDialog from '../store/BuyLookDialog';
import { openLookStore } from '../store/lookStoreState';
import { buyLook } from '../store/lookWear';
import { useTranslation } from '../utils/I18nContext';
import { readBeforeWeek } from './beforeWeek';
import type { IDressSubject } from './dressLooks';
import { askToPay, leaveDress, type IDressView } from './dressView';
import OnlyTheirLook from './OnlyTheirLook';
import PlusPay from './PlusPay';
import type { IDressNow } from './useDressCase';
import { keepUsualWindow } from './usualWindow';
import { wantWeekBack } from './weekStore';
import { closeDressHere } from './windowNow';

/** What a press of the button will not do to them, beside it and always in sight. */
function Safe({ children }: { children: ReactNode }) {
  return (
    <p className="dress-safe">
      <Glyph name="check" />
      <span>{children}</span>
    </p>
  );
}

/** Nobody signed in: the free account, which every way on here leads to. */
function Join() {
  const { t } = useTranslation();
  return (
    <>
      <Safe>{t('dress.free')}</Safe>
      <button
        type="button"
        className="button dress-loud"
        onClick={() => requestAccountPanel('signUp')}
      >
        {t('plus.signedOut.create')}
      </button>
      <button
        type="button"
        className="button small subtle"
        onClick={() => requestAccountPanel()}
      >
        {t('account.signIn')}
      </button>
    </>
  );
}

/** Keeping just the one on view, with credits, for good: the quiet way. */
function JustThisOne({
  subject,
  onBought,
}: {
  subject: IDressSubject;
  onBought: (subject: IDressSubject) => void;
}) {
  const { t, locale } = useTranslation();
  // The one the press was on: the arrows may go on while it is answered.
  const [buying, setBuying] = useState<IDressSubject>();
  const buyingLook = buying?.look;
  const { look, scene } = subject;
  const price = look ? look.price : SCENE_PRICE_CREDITS;
  const close = (isBought: boolean) => {
    setBuying(undefined);
    if (isBought && buying) {
      onBought(buying);
    }
  };
  if ((!look && !scene) || look?.owned) {
    return null;
  }
  return (
    <>
      <button
        type="button"
        className="button small subtle coin-action"
        onClick={() => {
          noteStoreStep('buy', subject.store);
          setBuying(subject);
        }}
      >
        <Glyph name="credit" />
        {t('dress.only', { credits: creditsText(t, locale, price) })}
      </button>
      {buyingLook && (
        <BuyLookDialog
          look={buyingLook}
          onBuy={() => buyLook(buyingLook)}
          onClose={close}
        />
      )}
      {buying?.scene && (
        <BuySceneDialog
          scene={buying.scene}
          name={buying.name}
          onClose={close}
        />
      )}
    </>
  );
}

interface IOnView {
  subject: IDressSubject | undefined;
  /** What goes on the window once it is theirs, or nothing after all. */
  onWanted: (subject: IDressSubject | undefined) => void;
}

/** The free week, started here: one loud press, and what it is said plainly. */
function Start({
  subject,
  onWanted,
  account,
}: IOnView & { account: string | undefined }) {
  const { t } = useTranslation();
  const { starting, failure, startedNow, start } = useStartTrial();
  const [isReadingTerms, setIsReadingTerms] = useState(false);
  const isBusy = starting || startedNow;
  useEffect(() => {
    if (failure) {
      onWanted(undefined);
    }
  }, [failure, onWanted]);
  return (
    <>
      <Safe>{t('dress.free')}</Safe>
      {failure && (
        <p className="gallery-dialog__error" role="alert">
          {t(failure)}
        </p>
      )}
      <button
        type="button"
        className={`button dress-loud${isBusy ? ' is-running' : ''}`}
        aria-busy={isBusy}
        disabled={isBusy}
        onClick={() => {
          onWanted(subject);
          if (account !== undefined) {
            keepUsualWindow(account).catch(() => false);
          }
          start();
        }}
      >
        {t('subscription.trial.start')}
      </button>
      {subject && <JustThisOne subject={subject} onBought={onWanted} />}
      <p className="dress-fine">
        {t('subscription.trial.once')}{' '}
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
    </>
  );
}

/** Neither the Store nor the week has answered: the button keeps its place. */
function Asking() {
  const { t } = useTranslation();
  return (
    <>
      <Safe>{t('dress.free')}</Safe>
      <button type="button" className="button dress-loud" disabled>
        {t('dress.asking')}
      </button>
    </>
  );
}

function Offline() {
  const { t } = useTranslation();
  return (
    <>
      <button
        type="button"
        className="button dress-loud"
        onClick={openLookStore}
      >
        {t('notice.tryAgain')}
      </button>
      <Safe>{t('dress.free')}</Safe>
    </>
  );
}

function Pay({
  plus,
  label,
  onPay,
}: {
  plus: ISubscriptionState;
  label: string;
  onPay?: () => void;
}) {
  const checkout = useGetPlusCheckout(plus);
  return (
    <PlusPay plus={plus} checkout={checkout} label={label} onPay={onPay} />
  );
}

/** The week runs: when it ends by itself, and a quiet way to stay. */
function InWeek({ endsAt }: { endsAt: string }) {
  const { t, locale } = useTranslation();
  return (
    <>
      <Safe>
        {t('subscription.trial.lineEnds', { date: plusDate(endsAt, locale) })}
      </Safe>
      <button
        type="button"
        className="button small subtle"
        onClick={() => askToPay(true)}
      >
        {t('dress.ending.keep')}
      </button>
    </>
  );
}

/** Its last days, or whenever they ask to stay: the plans, and what comes if not. */
function Keep({
  plus,
  endsAt,
  account,
  isEarly,
}: {
  plus: ISubscriptionState;
  endsAt: string;
  account: string | undefined;
  isEarly: boolean;
}) {
  const { t, locale } = useTranslation();
  // Their usual window is promised only where it was kept: a week started on
  // another computer, or before FluidEQ kept it, has none to give back here.
  const isUsualKept =
    account !== undefined && readBeforeWeek(account) !== undefined;
  return (
    <SaleFrom place="dress-ending">
      <Pay plus={plus} label={t('dress.ending.keep')} />
      {isEarly ? (
        <button
          type="button"
          className="button small subtle"
          onClick={() => askToPay(false)}
        >
          {t('dress.others')}
        </button>
      ) : (
        <Safe>
          {t(isUsualKept ? 'dress.ending.body' : 'subscription.trial.during', {
            date: plusDate(endsAt, locale),
          })}
        </Safe>
      )}
    </SaleFrom>
  );
}

/** It has ended: whether to go on, all of it or their look alone, or neither. */
function GoOn({ plus }: { plus: ISubscriptionState }) {
  const { t } = useTranslation();
  return (
    <SaleFrom place="trial-ended-notice">
      <Pay plus={plus} label={t('dress.over.yes')} onPay={wantWeekBack} />
      <div className="dress-ways">
        <OnlyTheirLook />
        <button
          type="button"
          className="button small subtle"
          onClick={leaveDress}
        >
          {t('dress.over.no')}
        </button>
      </div>
    </SaleFrom>
  );
}

const PAY_LABEL: Partial<Record<IDressNow['dressCase'], TranslationKey>> = {
  kept: 'dress.over.yes',
  left: 'dress.over.again',
};

/**
 * THE PANEL'S FOOT: the one thing to do next, for whoever is looking, always
 * in sight under what scrolls. What it will not cost stands beside it (Ivan,
 * 2026-12-26: "que diga no se te cobra nada al terminar").
 */
export default function DressFoot({
  now,
  view,
  subject,
  onWanted,
}: IOnView & { now: IDressNow; view: IDressView }) {
  const { t } = useTranslation();
  const { dressCase, plus, trial, account } = now;
  const endsAt = trial?.active?.endsAt;
  switch (dressCase) {
    case 'signed-out':
      return <Join />;
    case 'asking':
      return <Asking />;
    case 'offline':
      return <Offline />;
    case 'free':
      return (
        <SaleFrom place="dress" item={subject?.store}>
          <Start subject={subject} onWanted={onWanted} account={account} />
        </SaleFrom>
      );
    case 'theirs':
      return (
        <button
          type="button"
          className="button dress-loud"
          onClick={closeDressHere}
        >
          {t('dress.done')}
        </button>
      );
    case 'week':
    case 'last-days': {
      if (!plus || endsAt === undefined) {
        return null;
      }
      const isEarly = dressCase === 'week';
      return isEarly && !view.isPaying ? (
        <InWeek endsAt={endsAt} />
      ) : (
        <Keep plus={plus} endsAt={endsAt} account={account} isEarly={isEarly} />
      );
    }
    case 'over':
      return plus && !view.isLeaving ? <GoOn plus={plus} /> : null;
    default:
      return plus ? (
        <SaleFrom place="dress" item={subject?.store}>
          <Pay
            plus={plus}
            label={t(PAY_LABEL[dressCase] ?? 'subscription.get')}
            onPay={dressCase === 'kept' ? wantWeekBack : undefined}
          />
          {subject && <JustThisOne subject={subject} onBought={onWanted} />}
        </SaleFrom>
      ) : null;
  }
}
