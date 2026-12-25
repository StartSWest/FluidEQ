/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { createPortal } from 'react-dom';
import type { ISubscriptionState } from 'common/subscription';
import type { ITrialState } from 'common/plusTrial';
import type { IWeekWindow } from '../../common/weekWindow';
import { lookPackName } from '../../common/lookPack';
import type { ILookListing } from '../../common/lookStore';
import DialogClose from '../components/DialogClose';
import { creditsText } from '../plus/credits';
import PlusShowcase from '../plus/PlusShowcase';
import { TrialExitQuestion } from '../plus/PlusTrial';
import {
  plusConfirming,
  plusOnSale,
  usePlusSubscription,
} from '../plus/plusSubscriptionStore';
import {
  dismissPlusTrial,
  usePlusTrial,
  useTrialEndedCardUp,
} from '../plus/plusTrialStore';
import SaleFrom from '../plus/saleFrom';
import { useGetPlusCheckout } from '../plus/useGetPlus';
import BuyLookDialog from '../store/BuyLookDialog';
import { useLookStore } from '../store/lookStoreState';
import { buyLook, useLookWear } from '../store/lookWear';
import { useTranslation } from '../utils/I18nContext';
import { useNoticeTurn } from '../utils/noticeTurn';
import useModalKeys from '../utils/useModalKeys';
import PlusPay from './PlusPay';
import { packsOfOutfit } from './wearOutfit';
import {
  askWeekOver,
  useWeekKept,
  useWeekKnown,
  useWeekOverAsked,
  wantWeekBack,
} from './weekStore';
import '../styles/FluidWallpapersPointers.scss';

/** Where the line stands as the question opens: more of theirs than of now. */
const LINE_AT = 42;

/** The two windows, one over the other, and the line between them. */
function TwoWindows({
  now,
  yours,
}: {
  now: IWeekWindow | undefined;
  yours: IWeekWindow;
}) {
  const { t } = useTranslation();
  const [at, setAt] = useState(LINE_AT);
  const shape: CSSProperties = {
    aspectRatio: `${yours.width} / ${yours.height}`,
  };
  if (!now) {
    return (
      <div className="week-over__windows" style={shape}>
        <img
          src={yours.picture}
          alt={t('dress.over.yours')}
          draggable={false}
        />
      </div>
    );
  }
  return (
    <div
      className="week-over__windows"
      style={{ ...shape, '--line-at': `${at}%` } as CSSProperties}
    >
      <img src={now.picture} alt={t('dress.over.now')} draggable={false} />
      <img
        className="week-over__yours"
        src={yours.picture}
        alt={t('dress.over.yours')}
        draggable={false}
      />
      <span className="week-over__tag" aria-hidden="true">
        {t('dress.over.now')}
      </span>
      <span className="week-over__tag week-over__tag--yours" aria-hidden="true">
        {t('dress.over.yours')}
      </span>
      <span className="week-over__line" aria-hidden="true">
        <svg className="week-over__arrows" viewBox="0 0 26 14">
          <path d="M7.5 1 1.5 7l6 6M18.5 1l6 6-6 6" />
        </svg>
      </span>
      <input
        type="range"
        min={0}
        max={100}
        step={0.5}
        value={at}
        aria-label={t('dress.over.compare')}
        onChange={(event) => setAt(Number(event.target.value))}
      />
    </div>
  );
}

/** The look just bought: put on as soon as its file is here, and said. */
function JustBought({ look }: { look: ILookListing }) {
  const { t, locale } = useTranslation();
  const wear = useLookWear(look);
  const hasFailed = wear.state === 'downloading' && wear.failure !== undefined;
  useEffect(() => {
    if (wear.state === 'ready') {
      wear.wearHere();
    } else if (
      wear.state === 'downloading' &&
      !wear.fetching &&
      wear.failure === undefined
    ) {
      wear.bring();
    }
  }, [wear]);
  return (
    <>
      <p className="week-over__lead" role="status">
        {lookPackName(look.names, locale)} · {t('lookStore.owned')}
      </p>
      {hasFailed && (
        <p className="gallery-dialog__error" role="alert">
          {t('lookStore.page.fetchFailed')}
        </p>
      )}
    </>
  );
}

/** Keeping only the look they wore most of the window in, with credits. */
function OnlyTheirLook() {
  const { t, locale } = useTranslation();
  const kept = useWeekKept();
  const { listing } = useLookStore();
  // The look the press was on, held: the listing is asked again while the
  // purchase is answered, and the first one not theirs is then another.
  const [buying, setBuying] = useState<ILookListing>();
  const [bought, setBought] = useState<ILookListing>();
  const worn = kept ? packsOfOutfit(kept.outfit.worn) : [];
  const look = worn
    .map((id) => listing.find((each) => each.id === id))
    .find((each) => each !== undefined && each.onSale && !each.owned);
  if (bought) {
    return <JustBought look={bought} />;
  }
  return (
    <>
      {look && !look.isDefault && (
        <button
          type="button"
          className="button small subtle coin-action"
          onClick={() => setBuying(look)}
        >
          {t('dress.over.only', {
            name: lookPackName(look.names, locale),
            credits: creditsText(t, locale, look.price),
          })}
        </button>
      )}
      {buying && (
        <BuyLookDialog
          look={buying}
          onBuy={() => buyLook(buying)}
          onClose={(isBought) => {
            setBuying(undefined);
            if (isBought) {
              setBought(buying);
            }
          }}
        />
      )}
    </>
  );
}

interface IWeekOverProps {
  plus: ISubscriptionState;
  trial: ITrialState;
  onClose: () => void;
}

function WeekOverWindow({
  plus,
  trial,
  onClose,
  yours,
  now,
}: IWeekOverProps & {
  yours: IWeekWindow | undefined;
  now: IWeekWindow | undefined;
}) {
  const { t } = useTranslation();
  const titleId = useId();
  const surfaceRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const checkout = useGetPlusCheckout(plus);
  const isAnswered = trial.ended?.answered ?? true;
  const leave = useCallback(() => {
    if (isAnswered || isLeaving || checkout.done) {
      onClose();
    } else {
      setIsLeaving(true);
    }
  }, [isAnswered, isLeaving, checkout.done, onClose]);
  useModalKeys(surfaceRef, closeRef, { busy: false, onCancel: leave });

  let title = t(yours ? 'dress.over.title' : 'subscription.trial.endedTitle');
  let body = (
    <>
      <p className="week-over__lead">
        {t(yours ? 'dress.over.body' : 'subscription.trial.endedBody')}
      </p>
      {plusOnSale(plus) || checkout.waiting ? (
        <PlusPay
          plus={plus}
          checkout={checkout}
          label={t(yours ? 'dress.over.yes' : 'subscription.get')}
          onPay={wantWeekBack}
        />
      ) : null}
      <div className="week-over__ways">
        <OnlyTheirLook />
        <button type="button" className="button small subtle" onClick={leave}>
          {t('dress.over.no')}
        </button>
      </div>
    </>
  );
  if (checkout.done) {
    title = t('subscription.sheet.done.title');
    body = (
      <>
        <p className="week-over__lead" role="status">
          {t(yours ? 'dress.over.back' : 'subscription.sheet.done.body')}
        </p>
        <div className="week-over__ways">
          <button type="button" className="button" onClick={onClose}>
            {t('dress.done')}
          </button>
        </div>
      </>
    );
  } else if (isLeaving) {
    title = t(yours ? 'dress.over.kept' : 'subscription.trial.endedTitle');
    body = (
      <>
        <TrialExitQuestion answered={false} />
        <div className="week-over__ways">
          <button
            type="button"
            className="button small subtle"
            onClick={() => setIsLeaving(false)}
          >
            {t('dress.over.again')}
          </button>
          <button type="button" className="button small" onClick={onClose}>
            {t('dress.done')}
          </button>
        </div>
      </>
    );
  }
  return createPortal(
    <div className="gallery-dialog-backdrop" role="presentation">
      <div
        ref={surfaceRef}
        className={`week-over${yours ? '' : ' week-over--shelf'}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        {yours ? (
          <TwoWindows now={now} yours={yours} />
        ) : (
          <div className="week-over__showcase">
            <PlusShowcase />
          </div>
        )}
        <div className="week-over__side">
          <h2 id={titleId}>{title}</h2>
          {body}
        </div>
        <DialogClose
          ref={closeRef}
          className="week-over__close"
          label={t('support.close')}
          onClose={leave}
        />
      </div>
    </div>,
    document.body,
  );
}

/**
 * Waits for the picture of the window as it is, which has to be taken before
 * the question is drawn over it. A component of its own: a dialog takes the
 * keyboard as it mounts, and one mounted before there was anything to draw
 * left Tab and Enter with the window behind it.
 */
function WeekOverDialog({ plus, trial, onClose }: IWeekOverProps) {
  const kept = useWeekKept();
  // The window they dressed and the one they have, held as it opened: once
  // the answer is yes the kept one is let go while this still says so.
  const [yours] = useState(kept?.picture);
  const [now, setNow] = useState<IWeekWindow>();
  const [isReady, setIsReady] = useState(yours === undefined);
  useEffect(() => {
    if (yours === undefined) {
      return undefined;
    }
    let isLive = true;
    (window.electron?.ipcRenderer?.weekWindowNow?.() ?? Promise.resolve(false))
      .catch(() => false as const)
      .then((picture) => {
        if (isLive) {
          setNow(picture || undefined);
          setIsReady(true);
        }
        return undefined;
      })
      .catch(() => undefined);
    return () => {
      isLive = false;
    };
  }, [yours]);
  return isReady ? (
    <WeekOverWindow
      plus={plus}
      trial={trial}
      onClose={onClose}
      yours={yours}
      now={now}
    />
  ) : null;
}

/**
 * THE FREE WEEK HAS ENDED: THE APP SAYS SO AND ASKS (Ivan, 2026-12-21: "que
 * no sea que se quite el look y ya no hagamos nada. Que le pregunto al
 * usuario si quiere continuar y suscribirse"). The looks are gone from the
 * window by now, so the question stands beside the window they dressed.
 *
 * On whichever tab FluidEQ opens on, once a week that ended, in its turn
 * after the notices that carry something to do, and again whenever "Get my
 * window back" is pressed (`DressKey`). It is the same ending as the Scenes
 * page's card (`PlusTrialEndedCard`) and never both at once: answered or put
 * away in either, it is in both. One already answered does not come back by
 * itself.
 */
export default function WeekOver() {
  const plus = usePlusSubscription();
  const trial = usePlusTrial();
  const isCardUp = useTrialEndedCardUp();
  const isAsked = useWeekOverAsked();
  // Its window's picture first: the question opens with it or without it.
  const isWeekKnown = useWeekKnown();
  const [isUp, setIsUp] = useState(false);
  // The week put away here: main says so a moment later, and until it has the
  // ending still reads as due, which opened the question again at once.
  const [putAway, setPutAway] = useState<string>();
  // Nor while a payment is being confirmed: this is no question for somebody
  // who has just paid.
  const canAsk =
    plus !== undefined &&
    trial !== undefined &&
    !plus.subscribed &&
    !plus.suspended &&
    !plusConfirming(plus);
  const isDue =
    canAsk &&
    isWeekKnown &&
    trial.ended !== undefined &&
    trial.ended.endsAt !== putAway &&
    !trial.ended.answered &&
    !isCardUp;
  const mayShow = useNoticeTurn('trialEnded', isDue && !isUp);
  // Latched: the dialog is itself a modal, which its own turn waits for.
  useEffect(() => {
    if (mayShow || (isAsked && canAsk)) {
      setIsUp(true);
    }
  }, [mayShow, isAsked, canAsk]);
  // The card may arrive with this, and only then say it is up.
  if (!isUp || !plus || !trial || (isCardUp && !isAsked)) {
    return null;
  }
  return (
    <SaleFrom place="trial-ended-notice">
      <WeekOverDialog
        plus={plus}
        trial={trial}
        onClose={() => {
          setIsUp(false);
          setPutAway(trial.ended?.endsAt);
          askWeekOver(false);
          dismissPlusTrial('ended').catch(() => undefined);
        }}
      />
    </SaleFrom>
  );
}
