/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { SCENE_PRICE_CREDITS } from 'common/sceneStore';
import { sceneItem } from 'common/storeSteps';
import type {
  ILibraryPlan,
  ISubscriptionState,
  TLibraryPlanId,
} from 'common/subscription';
import type { IGalleryScene } from 'common/plusGallery';
import DialogFrame from '../components/DialogFrame';
import Glyph from '../community/Glyph';
import { useTranslation } from '../utils/I18nContext';
import useModalKeys from '../utils/useModalKeys';
import { creditsText } from './credits';
import { openPlusPlace } from './plusNavigation';
import { requestPlusTab } from './plusTabRequest';
import PlusShowcase from './PlusShowcase';
import PlusConfirming from './PlusConfirming';
import PlusMark from './PlusMark';
import { holdPlusSheet, usePlusSubscription } from './plusSubscriptionStore';
import {
  planName,
  planNote,
  planPriceText,
  planSaving,
  plusDate,
} from './plusWords';
import BuySceneDialog from './BuySceneDialog';
import { addGalleryScene } from './galleryActions';
import { noteStoreStep } from './saleFrom';
import StoreTermsDialog from './StoreTermsDialog';
import {
  useGetPlusCheckout,
  useManagePlus,
  type IGetPlusCheckout,
} from './useGetPlus';
import {
  PlusTrialOffer,
  PlusTrialStarted,
  useStartTrial,
} from './PlusTrialOffer';
import { usePlusTrial } from './plusTrialStore';
import '../styles/Gallery.scss';

/** Plus beside credits, in two columns: the question this sheet must answer. */
function PlusOrCredits() {
  const { t, locale } = useTranslation();
  return (
    <section className="plus-compare" aria-labelledby="plus-compare-title">
      <h3 id="plus-compare-title" className="plus-compare__title">
        {t('subscription.ways.title')}
      </h3>
      <div className="plus-compare__columns">
        <div className="plus-compare__way">
          <span className="plus-compare__name">
            <Glyph name="credit" />
            {t('store.credits.title')}
          </span>
          <span>
            {t('subscription.ways.credits.each', {
              credits: creditsText(t, locale, SCENE_PRICE_CREDITS),
            })}
          </span>
          <span>{t('subscription.ways.credits.keep')}</span>
        </div>
        <div className="plus-compare__way plus-compare__way--plus">
          <span className="plus-compare__name">
            <PlusMark />
            {t('subscription.name')}
          </span>
          <span>{t('subscription.ways.plus.every')}</span>
          <span>{t('subscription.ways.plus.while')}</span>
        </div>
      </div>
    </section>
  );
}

interface IPlanRowsProps {
  plans: readonly ILibraryPlan[];
  selected: TLibraryPlanId | undefined;
  onSelect: (plan: TLibraryPlanId) => void;
  disabled: boolean;
  labelledBy: string;
}

/**
 * The plans on sale, side by side as cards (Ivan, 2026-12-16, "B
 * escaparate"): the name and the year's saving, the price large, what it
 * comes to, and a tick on the one chosen. Still a radio group, one press each.
 */
function PlanRows({
  plans,
  selected,
  onSelect,
  disabled,
  labelledBy,
}: IPlanRowsProps) {
  const { t, locale } = useTranslation();
  return (
    <div className="plus-plans" role="radiogroup" aria-labelledby={labelledBy}>
      {plans.map((plan) => {
        const id = `plus-plan-${plan.id}`;
        const saving = planSaving(t, plans, plan);
        const chosen = selected === plan.id;
        return (
          <label
            key={plan.id}
            className={`plus-plan${chosen ? ' is-chosen' : ''}`}
            htmlFor={id}
          >
            <input
              id={id}
              className="plus-plan__input"
              type="radio"
              name="plus-plan"
              value={plan.id}
              checked={chosen}
              disabled={disabled}
              onChange={() => onSelect(plan.id)}
            />
            <span className="plus-plan__top">
              <span className="plus-plan__name">{planName(t, plan.id)}</span>
              {saving && <span className="plus-plan__save">{saving}</span>}
            </span>
            <span className="plus-plan__price">
              {planPriceText(t, plan, locale)}
            </span>
            <span className="plus-plan__note">{planNote(t, plan, locale)}</span>
            <span className="plus-plan__tick" aria-hidden="true">
              <Glyph name="check" />
            </span>
          </label>
        );
      })}
    </div>
  );
}

/**
 * Keeping just the scene a card's Get was pressed on, with a credit, under
 * Plus: the extra, which stays even without Plus. The credit's own dialog,
 * and the scene in the looks the moment it is bought, as `SceneGet` does.
 */
function KeepOne({ scene, name }: { scene: IGalleryScene; name: string }) {
  const { t, locale } = useTranslation();
  const [buying, setBuying] = useState(false);
  return (
    <div className="plus-sheet__keep">
      <span>{t('subscription.sheet.keepOne', { name })}</span>
      <button
        type="button"
        className="button small subtle coin-action store-get"
        onClick={() => {
          noteStoreStep('buy', sceneItem(scene));
          setBuying(true);
        }}
      >
        <Glyph name="credit" />
        {t('store.get', {
          credits: creditsText(t, locale, SCENE_PRICE_CREDITS),
        })}
      </button>
      {buying && (
        <BuySceneDialog
          scene={scene}
          name={name}
          onClose={(bought) => {
            setBuying(false);
            if (bought) {
              addGalleryScene(scene, name).catch(() => undefined);
            }
          }}
        />
      )}
    </div>
  );
}

/** What the checkout stands on until main has answered. */
const NOTHING_ON_SALE: ISubscriptionState = {
  signedIn: true,
  plans: [],
  subscribed: false,
  manageable: false,
};

interface IGetPlusDialogProps {
  /** The plan to start on, when the press that opened it named one. */
  plan?: TLibraryPlanId;
  /**
   * The scene a card's Get was pressed on: kept for good with a credit is
   * offered under Plus, as the extra it is.
   */
  keep?: { scene: IGalleryScene; name: string };
  onClose: () => void;
}

/**
 * Get Plus: the plans, what Plus is against credits, what happens when it
 * ends, and the way to Stripe's page. Paying records an agreement to the
 * terms shown here (main sends this build's revision with the checkout), so
 * they are one press away beside the button.
 *
 * Stripe's page opens in the browser and the sheet stays, waiting on the
 * account itself: the moment main says it has Plus, the sheet says so. Back
 * from a paid checkout before that, it says the payment is being confirmed
 * and offers no way to pay again.
 *
 * Once Plus is on, or the free week has started, there is nothing left to
 * get or to put off: the sheet is called Plus, and "Not now" goes.
 */
export default function GetPlusDialog({
  plan,
  keep,
  onClose,
}: IGetPlusDialogProps) {
  const { t } = useTranslation();
  const ids = useId();
  const surfaceRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const plus = usePlusSubscription();
  const [readingTerms, setReadingTerms] = useState(false);
  const close = useCallback(() => onClose(), [onClose]);
  const checkout = useGetPlusCheckout(plus ?? NOTHING_ON_SALE, plan);
  const startTrial = useStartTrial();
  const isOver = checkout.done || startTrial.startedNow;
  useModalKeys(surfaceRef, closeRef, { busy: false, onCancel: close });
  useEffect(() => holdPlusSheet(), []);

  if (!plus) {
    return null;
  }
  return createPortal(
    <div
      className="gallery-dialog-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          close();
        }
      }}
    >
      <DialogFrame
        ref={surfaceRef}
        className="plus-sheet"
        icon={<PlusMark />}
        eyebrow={t('subscription.sheet.eyebrow')}
        title={t(isOver ? 'subscription.name' : 'subscription.get')}
        titleId={`${ids}-title`}
        description={t('subscription.sheet.description')}
        rail={<PlusShowcase />}
        closeLabel={t('support.close')}
        onClose={close}
        footer={
          !isOver && (
            <div className="dialog-frame__actions">
              <button
                ref={closeRef}
                type="button"
                className="button small subtle"
                onClick={close}
              >
                {t('subscription.sheet.notNow')}
              </button>
            </div>
          )
        }
      >
        <GetPlusBody
          checkout={checkout}
          startTrial={startTrial}
          keep={keep}
          plansId={`${ids}-plans`}
          onReadTerms={() => setReadingTerms(true)}
          onDone={() => {
            // From wherever Plus was got: the account panel and a notice
            // stand over any tab.
            close();
            openPlusPlace('visualizers');
            requestPlusTab();
          }}
        />
        {readingTerms && (
          <StoreTermsDialog onClose={() => setReadingTerms(false)} />
        )}
      </DialogFrame>
    </div>,
    document.body,
  );
}

interface IGetPlusBodyProps {
  checkout: IGetPlusCheckout;
  startTrial: ReturnType<typeof useStartTrial>;
  keep: IGetPlusDialogProps['keep'];
  plansId: string;
  onReadTerms: () => void;
  onDone: () => void;
}

/** The sheet's body as the checkout stands: choosing, waiting, or done. */
function GetPlusBody({
  checkout,
  startTrial,
  keep,
  plansId,
  onReadTerms,
  onDone,
}: IGetPlusBodyProps) {
  const { t, locale } = useTranslation();
  const plus = usePlusSubscription();
  const trial = usePlusTrial();
  const manage = useManagePlus();
  // The offer leads while it stands; "See the plans" sets it aside for the
  // life of this sheet.
  const [plansAsked, setPlansAsked] = useState(false);
  if (!plus) {
    return null;
  }
  if (checkout.done) {
    return (
      <div className="plus-sheet__done" role="status">
        <PlusMark className="plus-sheet__done-mark" />
        <h3 className="plus-sheet__heading">
          {t('subscription.sheet.done.title')}
        </h3>
        <p>{t('subscription.sheet.done.body')}</p>
        <button type="button" className="button" onClick={onDone}>
          {t('subscription.sheet.done.see')}
        </button>
      </div>
    );
  }
  if (trial && startTrial.startedNow) {
    return <PlusTrialStarted trial={trial} onExplore={onDone} />;
  }
  if (trial?.offerable && !plansAsked) {
    return (
      <>
        <PlusTrialOffer
          days={trial.days}
          starting={startTrial.starting}
          failure={startTrial.failure}
          onStart={startTrial.start}
          onPlans={() => setPlansAsked(true)}
          onReadTerms={onReadTerms}
        />
        {keep && <KeepOne scene={keep.scene} name={keep.name} />}
      </>
    );
  }
  const chosen = plus.plans.find((each) => each.id === checkout.selected);
  return (
    <>
      <h3 className="plus-sheet__heading">{t('subscription.sheet.heading')}</h3>
      <p className="plus-sheet__lead">
        {plus.trial
          ? t('subscription.trial.during', {
              date: plusDate(plus.trial.endsAt, locale),
            })
          : t('subscription.sheet.lead')}
      </p>
      {plus.plans.length === 0 ? (
        <p className="store-status">
          {t(
            plus.suspended
              ? 'subscription.error.banned'
              : 'subscription.error.notOnSale',
          )}
        </p>
      ) : (
        <>
          <span id={plansId} className="gallery-dialog__label">
            {t('subscription.sheet.choose')}
          </span>
          <PlanRows
            plans={plus.plans}
            selected={checkout.selected}
            onSelect={checkout.select}
            disabled={checkout.opening || checkout.confirming}
            labelledBy={plansId}
          />
        </>
      )}
      <PlusOrCredits />
      <ul className="plus-sheet__facts">
        <li>
          <Glyph name="refresh" />
          {t('subscription.sheet.renews')}
        </li>
        <li>
          <Glyph name="alert" />
          {t('subscription.sheet.ends')}
        </li>
        <li>
          <PlusMark />
          {t('subscription.sheet.both')}
        </li>
      </ul>
      {chosen && checkout.confirming && (
        // Paid, and the server has not said so yet: nothing here starts
        // another checkout, not even Stripe's page "again".
        <div className="store-pay">
          <PlusConfirming />
        </div>
      )}
      {chosen && !checkout.confirming && (
        <div className="store-pay">
          {checkout.waiting && (
            <p className="store-status" role="status">
              <span className="store-status__spinner" aria-hidden="true" />
              {t('subscription.sheet.waiting')}
            </p>
          )}
          {/* Loud while paying is the recommendation; quiet once Stripe's
              page is open, where it only opens that page again. */}
          <button
            type="button"
            className={`button store-pay__button plus-pay${
              checkout.waiting ? ' subtle' : ''
            }${checkout.opening ? ' is-running' : ''}`}
            aria-busy={checkout.opening}
            disabled={checkout.opening}
            onClick={checkout.pay}
          >
            <PlusMark />
            {checkout.waiting
              ? t('subscription.sheet.again')
              : t('subscription.sheet.pay', {
                  price: planPriceText(t, chosen, locale),
                })}
          </button>
        </div>
      )}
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
      {keep && <KeepOne scene={keep.scene} name={keep.name} />}
      <div className="store-fine">
        <p className="gallery-fine">{t('subscription.sheet.fine')}</p>
        <button
          type="button"
          className="store-fine__terms"
          onClick={onReadTerms}
        >
          {t('terms.link')}
        </button>
      </div>
    </>
  );
}
