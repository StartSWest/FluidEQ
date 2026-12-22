/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useState, type ReactNode } from 'react';
import { DAY_MS, type TTrialSpent } from 'common/plusTrial';
import Glyph from '../community/Glyph';
import BuySceneDialog from '../plus/BuySceneDialog';
import { creditsText } from '../plus/credits';
import { addGalleryScene } from '../plus/galleryActions';
import GetPlusButton from '../plus/GetPlusButton';
import { useStartTrial } from '../plus/PlusTrialOffer';
import { usePlusTrial } from '../plus/plusTrialStore';
import { plusDate } from '../plus/plusWords';
import { noteStoreStep } from '../plus/saleFrom';
import StoreTermsDialog from '../plus/StoreTermsDialog';
import { requestAccountPanel } from '../account/accountPanel';
import { useAccount } from '../account/accountStore';
import BuyLookDialog from '../store/BuyLookDialog';
import { buyLook } from '../store/lookWear';
import { chooseGraphLook } from '../utils/graphStyle';
import { useTranslation } from '../utils/I18nContext';
import { PutOnOnceTheirs, type TDressSubject } from './dressSubject';
import { openDress } from './dressView';
import WEEK_SPENT from './weekSpent';

function Point({ children }: { children: ReactNode }) {
  return (
    <li>
      <Glyph name="check" />
      <span>{children}</span>
    </li>
  );
}

/** The free week, started here: what it is, said plainly, and one loud press. */
function WeekOffer({ days }: { days: number }) {
  const { t, locale } = useTranslation();
  const { starting, failure, startedNow, start } = useStartTrial();
  const [isReadingTerms, setIsReadingTerms] = useState(false);
  // Read once as the offer opens: its date does not move under the reader.
  const [ends] = useState(() =>
    new Date(Date.now() + days * DAY_MS).toISOString(),
  );
  const isBusy = starting || startedNow;
  return (
    <section className="dress-offer">
      <h4>{t('dress.offer.week', { count: days })}</h4>
      <ul>
        <Point>{t('dress.offer.all')}</Point>
        <Point>{t('dress.offer.noCard')}</Point>
        <Point>{t('dress.offer.ask', { date: plusDate(ends, locale) })}</Point>
      </ul>
      <button
        type="button"
        className={`button dress-loud${isBusy ? ' is-running' : ''}`}
        aria-busy={isBusy}
        disabled={isBusy}
        onClick={start}
      >
        {t('dress.offer.start')}
      </button>
      {failure && (
        <p className="gallery-dialog__error" role="alert">
          {t(failure)}
        </p>
      )}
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
    </section>
  );
}

/**
 * Plus, for somebody whose free week is over, which is said first, or for
 * whom there is none on offer.
 */
function PlusOffer({ spent }: { spent: TTrialSpent | undefined }) {
  const { t } = useTranslation();
  return (
    <section className="dress-offer">
      {spent ? (
        <>
          <h4>{t(WEEK_SPENT[spent].title)}</h4>
          <p>{t(WEEK_SPENT[spent].body)}</p>
          <p className="dress-offer__next">{t('dress.offer.plus')}</p>
        </>
      ) : (
        <h4>{t('dress.offer.plus')}</h4>
      )}
      <ul>
        <Point>{t('dress.offer.all')}</Point>
        <Point>{t('subscription.plan.cancelAnytime')}</Point>
      </ul>
      <GetPlusButton
        label={t('subscription.get')}
        className="button dress-loud"
      />
    </section>
  );
}

/** Keeping just this one, with credits, for good: the quiet way. */
function JustThisOne({ subject }: { subject: TDressSubject }) {
  const { t, locale } = useTranslation();
  const [isBuying, setIsBuying] = useState(false);
  const { look, scene, name } = subject;
  return (
    <>
      <button
        type="button"
        className="button small subtle coin-action dress-only"
        onClick={() => {
          noteStoreStep('buy', subject.store);
          setIsBuying(true);
        }}
      >
        <Glyph name="credit" />
        {t('dress.only', { credits: creditsText(t, locale, subject.price) })}
      </button>
      {isBuying && look && (
        <BuyLookDialog
          look={look}
          onBuy={() => buyLook(look)}
          onClose={() => setIsBuying(false)}
        />
      )}
      {isBuying && scene && (
        <BuySceneDialog
          scene={scene}
          name={name}
          onClose={(isBought) => {
            setIsBuying(false);
            if (isBought) {
              addGalleryScene(scene, name)
                .then((isHere) => {
                  if (isHere) {
                    chooseGraphLook(scene.lookId);
                    openDress({ step: 'week', item: subject.item });
                  }
                  return undefined;
                })
                .catch(() => undefined);
            }
          }}
        />
      )}
    </>
  );
}

/** One look or scene: what it changes, the one offer, and the quieter ways. */
export default function DressItem({ subject }: { subject: TDressSubject }) {
  const { t } = useTranslation();
  const trial = usePlusTrial();
  const isSignedIn = useAccount().status === 'signed-in';
  const [hasFailed, setHasFailed] = useState(false);
  // For the Store's anonymous daily counts, as a look's own page notes it.
  useEffect(() => {
    noteStoreStep('opened', subject.store);
  }, [subject.store]);
  let offer = <PlusOffer spent={trial?.spent} />;
  if (!isSignedIn) {
    offer = (
      <section className="dress-offer">
        <h4>{t('dress.signIn.title')}</h4>
        <p>{t('dress.signIn.body')}</p>
        <button
          type="button"
          className="button dress-loud"
          onClick={() => requestAccountPanel('signUp')}
        >
          {t('plus.signedOut.create')}
        </button>
      </section>
    );
  } else if (trial?.offerable || trial?.active) {
    offer = <WeekOffer days={trial.days} />;
  }
  return (
    <>
      <p className="dress-lead">{t(subject.what)}</p>
      {offer}
      {hasFailed && (
        <p className="gallery-dialog__error" role="alert">
          {t('lookStore.page.fetchFailed')}
        </p>
      )}
      {isSignedIn && !subject.shipped && <JustThisOne subject={subject} />}
      <button
        type="button"
        className="button small subtle dress-back"
        onClick={() => openDress({ step: 'shelf' })}
      >
        {t('dress.others')}
      </button>
      <PutOnOnceTheirs subject={subject} onFailure={setHasFailed} />
    </>
  );
}
