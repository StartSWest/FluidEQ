/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect } from 'react';
import type { ISubscriptionState } from 'common/subscription';
import Glyph from '../community/Glyph';
import { requestAccountPanel } from '../account/accountPanel';
import { useAccount } from '../account/accountStore';
import { usePlusSubscription } from '../plus/plusSubscriptionStore';
import { usePlusTrial } from '../plus/plusTrialStore';
import { plusDate } from '../plus/plusWords';
import SaleFrom from '../plus/saleFrom';
import { useGetPlusCheckout } from '../plus/useGetPlus';
import { openLookStore, useLookStore } from '../store/lookStoreState';
import { useTranslation } from '../utils/I18nContext';
import { readBeforeWeek } from './beforeWeek';
import DressItem from './DressItem';
import DressShelves from './DressShelves';
import { ShippedTile } from './DressTiles';
import PlusPay from './PlusPay';
import { useDressSubject } from './dressSubject';
import {
  closeDress,
  openDress,
  useDressView,
  type TDressView,
} from './dressView';
import SHIPPED_LOOKS, { type IShippedLook } from './shippedLooks';
import WEEK_SPENT from './weekSpent';
import { useWeekKept } from './weekStore';
import '../styles/FluidWallpapersPointers.scss';

/**
 * Without an account there is no Store to ask: the windows that come with the
 * app, large, so what is missed is seen before a word is read, and the free
 * account always in reach under them (`shippedLooks.ts`).
 */
function SignedOut() {
  const { t } = useTranslation();
  const isWindow = (look: IShippedLook) => look.kind === 'theme';
  return (
    <>
      <p className="dress-lead">{t('dress.signIn.body')}</p>
      <div className="dress-shelf dress-shelf--theme">
        <div className="dress-shelf__tiles">
          {SHIPPED_LOOKS.filter(isWindow).map((look) => (
            <ShippedTile key={look.id} look={look} />
          ))}
        </div>
      </div>
      <div className="dress-shelf dress-shelf--shipped">
        <div className="dress-shelf__tiles">
          {SHIPPED_LOOKS.filter((look) => !isWindow(look)).map((look) => (
            <ShippedTile key={look.id} look={look} />
          ))}
        </div>
      </div>
    </>
  );
}

/** The free account, at the panel's foot while nobody is signed in. */
function Join() {
  const { t } = useTranslation();
  return (
    <div className="dress-join">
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
    </div>
  );
}

function Shelves() {
  const { t } = useTranslation();
  const trial = usePlusTrial();
  const isSignedIn = useAccount().status === 'signed-in';
  const { known, listing } = useLookStore();
  // Asked again as the shelves open, as the Store's own do.
  useEffect(() => {
    openLookStore();
  }, []);
  if (!isSignedIn) {
    return <SignedOut />;
  }
  return (
    <>
      {trial?.spent && (
        <p className="dress-spent">{t(WEEK_SPENT[trial.spent].title)}</p>
      )}
      <p className="dress-lead">
        {trial?.offerable
          ? t('dress.lead.week', { count: trial.days })
          : t('dress.lead')}
      </p>
      {listing.length > 0 && <DressShelves themesLast={false} />}
      {listing.length === 0 && known && (
        <p className="store-status">{t('lookStore.failed')}</p>
      )}
      {listing.length === 0 && !known && (
        <div className="dress-waiting" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      )}
    </>
  );
}

/** The week's last two days: the window that goes, and the way to keep it. */
function Ending({ plus }: { plus: ISubscriptionState }) {
  const { t, locale } = useTranslation();
  const kept = useWeekKept();
  const trial = usePlusTrial();
  const checkout = useGetPlusCheckout(plus);
  const id = useAccount().identity?.id;
  // Their usual window is promised only where it was kept: a week started on
  // another computer, or before FluidEQ kept it, has none to give back here.
  const isUsualKept = id !== undefined && readBeforeWeek(id) !== undefined;
  if (checkout.done || (plus.subscribed && plus.trial === undefined)) {
    return (
      <p className="dress-lead" role="status">
        {t('subscription.sheet.done.body')}
      </p>
    );
  }
  if (!trial?.active) {
    return null;
  }
  return (
    <>
      {kept && (
        <img
          className="dress-window"
          src={kept.picture.picture}
          width={kept.picture.width}
          height={kept.picture.height}
          alt={t('dress.over.yours')}
          draggable={false}
        />
      )}
      <p className="dress-lead">
        {t(isUsualKept ? 'dress.ending.body' : 'subscription.trial.during', {
          date: plusDate(trial.active.endsAt, locale),
        })}
      </p>
      <PlusPay plus={plus} checkout={checkout} label={t('dress.ending.keep')} />
    </>
  );
}

/** The panel's body for where it is open. */
function Body({ view }: { view: TDressView }) {
  const plus = usePlusSubscription();
  const subject = useDressSubject('item' in view ? view.item : undefined);
  const { t } = useTranslation();
  if (view.step === 'ending') {
    return plus ? (
      <SaleFrom place="dress-ending">
        <Ending plus={plus} />
      </SaleFrom>
    ) : null;
  }
  if (view.step === 'item' && subject) {
    return (
      <SaleFrom place="dress" item={subject.store}>
        <DressItem key={subject.store} subject={subject} />
      </SaleFrom>
    );
  }
  if (view.step === 'week') {
    return (
      <>
        <WeekLead name={subject?.name} />
        <h3 className="dress-heading">{t('dress.more.title')}</h3>
        <SaleFrom place="dress">
          <DressShelves themesLast />
        </SaleFrom>
      </>
    );
  }
  return (
    <SaleFrom place="dress">
      <Shelves />
    </SaleFrom>
  );
}

function WeekLead({ name }: { name: string | undefined }) {
  const { t, locale } = useTranslation();
  const trial = usePlusTrial();
  return (
    <p className="dress-lead">
      {name && `${t('dress.wearing', { name })} `}
      {trial?.active &&
        t('subscription.trial.startedBody', {
          date: plusDate(trial.active.endsAt, locale),
        })}
    </p>
  );
}

const useTitle = (view: TDressView): string => {
  const { t } = useTranslation();
  const trial = usePlusTrial();
  const subject = useDressSubject(view.step === 'item' ? view.item : undefined);
  switch (view.step) {
    case 'item':
      return subject?.name ?? t('dress.title');
    case 'week':
      return trial?.active
        ? t('subscription.trial.startedTitle')
        : t('dress.title');
    case 'ending':
      if (!trial?.active) {
        return t('dress.title');
      }
      return trial.active.daysLeft > 1
        ? t('dress.ending.title', { count: trial.active.daysLeft })
        : t('dress.ending.today');
    default:
      return t('dress.title');
  }
};

/**
 * The view as it stands now. The last days are over once the week is: left
 * open through its end, the panel said Plus was theirs while the looks were
 * going, so it is the shelves again, which say the week has ended. Paid for,
 * it stays, and says so.
 */
const useStandingView = (view: TDressView): TDressView => {
  const plus = usePlusSubscription();
  const trial = usePlusTrial();
  const isOver =
    view.step === 'ending' &&
    trial !== undefined &&
    trial.active === undefined &&
    plus?.subscribed !== true;
  return isOver ? { step: 'shelf' } : view;
};

/** The title and the way out, in the panel's own head beside its fold key. */
export function DressHead({ view: asked }: { view: TDressView }) {
  const { t } = useTranslation();
  const view = useStandingView(asked);
  const title = useTitle(view);
  return (
    <div className="dress-head">
      {view.step === 'item' && (
        <button
          type="button"
          className="dress-head__key"
          aria-label={t('dress.others')}
          title={t('dress.others')}
          onClick={() => openDress({ step: 'shelf' })}
        >
          <Glyph name="chevron-left" />
        </button>
      )}
      <h3 className="dress-head__title" title={title}>
        {title}
      </h3>
      <button
        type="button"
        className="dress-head__key"
        aria-label={t('support.close')}
        title={t('support.close')}
        onClick={closeDress}
      >
        <Glyph name="close" />
      </button>
    </div>
  );
}

function OpenPanel({
  view: asked,
  isShown,
}: {
  view: TDressView;
  isShown: boolean;
}) {
  const { t } = useTranslation();
  const view = useStandingView(asked);
  const isSignedIn = useAccount().status === 'signed-in';
  return (
    <section
      // Each step opens at its top, not where the last one was scrolled to.
      key={view.step === 'item' ? JSON.stringify(view.item) : view.step}
      className="dress-panel"
      aria-label={t('dress.title')}
      inert={!isShown}
    >
      <div className="dress-panel__scroll">
        <Body view={view} />
      </div>
      {view.step === 'shelf' && !isSignedIn && <Join />}
    </section>
  );
}

/**
 * "Dress your FluidEQ", in the sound panel (`dressView.ts`): over the panel's
 * own content, which stays mounted and awake under it.
 */
export default function DressPanel({ isShown }: { isShown: boolean }) {
  const view = useDressView();
  return view ? <OpenPanel view={view} isShown={isShown} /> : null;
}
