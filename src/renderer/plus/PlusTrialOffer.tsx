/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useState } from 'react';
import type { TranslationKey } from 'common/i18n';
import {
  DAY_MS,
  type ITrialState,
  type TTrialStartResult,
} from 'common/plusTrial';
import Glyph from '../community/Glyph';
import { useTranslation } from '../utils/I18nContext';
import { NewsMailBox } from './NewsMailCheck';
import PlusMark from './PlusMark';
import {
  setPlusNewsMail,
  startPlusTrial,
  usePlusTrial,
} from './plusTrialStore';
import { plusDate } from './plusWords';
import { useSaleFrom } from './saleFrom';
import WeekDial from './WeekDial';

/**
 * The week of Plus with no card where the Get Plus sheet offers it: the
 * offer that leads the sheet, and the moment it starts (the rest of the
 * week's pictures are in `PlusTrial.tsx`). Apart from those because the
 * sheet imports these, and those open the sheet.
 */

/** A start that did not happen, as the sheet says it. */
const START_FAILURE: Readonly<
  Record<Exclude<TTrialStartResult, 'started'>, TranslationKey>
> = {
  'terms-changed': 'subscription.error.termsChanged',
  'needs-email': 'subscription.error.needsEmail',
  'needs-update': 'subscription.error.needsUpdate',
  ineligible: 'subscription.trial.ineligible',
  unavailable: 'subscription.trial.unavailable',
  'signed-out': 'subscription.error.signedOut',
  failed: 'subscription.error.failed',
};

/** The day `days` from now, for "it ends on …" before it has started. */
const endIfStartedNow = (days: number, now: number): string =>
  new Date(now + days * DAY_MS).toISOString();

/**
 * The box ticked beside the start, kept once the week is theirs: a start that
 * failed leaves no yes behind. One that does not arrive is no loss either:
 * they are simply not written to, and the account panel asks the same.
 */
const keepMailYes = (locale: string) => {
  setPlusNewsMail(true, locale, 'week-start').catch(() => false);
};

/**
 * Starting the week from the sheet: the press, the wait, and either the
 * start or the reason it did not, in the sheet's own words.
 */
export const useStartTrial = () => {
  const { locale } = useTranslation();
  const from = useSaleFrom();
  const [starting, setStarting] = useState(false);
  const [failure, setFailure] = useState<TranslationKey>();
  const [startedNow, setStartedNow] = useState(false);
  const [wantsMail, setWantsMail] = useState(false);
  const start = () => {
    setStarting(true);
    setFailure(undefined);
    startPlusTrial(locale, from)
      .catch((): TTrialStartResult => 'failed')
      .then((result) => {
        setStarting(false);
        if (result === 'started') {
          setStartedNow(true);
          if (wantsMail) {
            keepMailYes(locale);
          }
        } else {
          setFailure(START_FAILURE[result]);
        }
        return undefined;
      })
      .catch(() => undefined);
  };
  return { starting, failure, startedNow, start, wantsMail, setWantsMail };
};

/**
 * The offer, leading the Get Plus sheet: the dial filling in, what the week
 * gives, the three plain promises, one loud button, and the plans one quiet
 * press away.
 */
export function PlusTrialOffer({
  days,
  starting,
  failure,
  wantsMail,
  onWantsMail,
  onStart,
  onPlans,
  onReadTerms,
}: {
  days: number;
  starting: boolean;
  failure: TranslationKey | undefined;
  /** "Email me what is new in Plus", asked beside the start. */
  wantsMail: boolean;
  onWantsMail: (wants: boolean) => void;
  onStart: () => void;
  onPlans: () => void;
  onReadTerms: () => void;
}) {
  const { t, locale } = useTranslation();
  // Read once as the offer opens: its date does not move under the reader.
  const [now] = useState(() => Date.now());
  const mail = usePlusTrial()?.mail;
  const ends = plusDate(endIfStartedNow(days, now), locale);
  return (
    <div className="plus-trial">
      <header className="plus-trial__head">
        <WeekDial days={days} lit={days} fill className="plus-trial__dial">
          <span className="plus-trial__count">{days}</span>
          <span className="plus-trial__count-word">
            {t('subscription.trial.dialFree')}
          </span>
        </WeekDial>
        <div className="plus-trial__words">
          <h3 className="plus-trial__title">
            {t('subscription.trial.title', { days })}
          </h3>
          <p className="plus-trial__lead">{t('subscription.trial.lead')}</p>
        </div>
      </header>
      <ul className="plus-trial__promises">
        <li>
          <Glyph name="card" />
          <span>
            <strong>{t('subscription.trial.noCard')}</strong>
            {t('subscription.trial.noCardDetail')}
          </span>
        </li>
        <li>
          <Glyph name="calendar" />
          <span>
            <strong>{t('subscription.trial.ends')}</strong>
            {t('subscription.trial.endsDetail', { date: ends })}
          </span>
        </li>
        <li>
          <Glyph name="check" />
          <span>
            <strong>{t('subscription.trial.kept')}</strong>
            {t('subscription.trial.keptDetail')}
          </span>
        </li>
      </ul>
      {mail && !mail.on && (
        <div className="plus-trial__mail">
          <NewsMailBox
            checked={wantsMail}
            disabled={starting}
            onChange={onWantsMail}
          >
            {t('plusNews.mailPlus')}
          </NewsMailBox>
          <p className="gallery-fine">{t('plusNews.mailHint')}</p>
        </div>
      )}
      {failure && (
        <p className="gallery-dialog__error" role="alert">
          {t(failure)}
        </p>
      )}
      <div className="plus-trial__actions">
        <button
          type="button"
          className={`button plus-trial__start${starting ? ' is-running' : ''}`}
          aria-busy={starting}
          disabled={starting}
          onClick={onStart}
        >
          <PlusMark />
          {starting
            ? t('subscription.trial.starting')
            : t('subscription.trial.start')}
        </button>
        <button
          type="button"
          className="button small subtle"
          disabled={starting}
          onClick={onPlans}
        >
          {t('subscription.trial.plans')}
        </button>
      </div>
      <div className="store-fine">
        <p className="gallery-fine">{t('subscription.trial.once')}</p>
        <button
          type="button"
          className="store-fine__terms"
          onClick={onReadTerms}
        >
          {t('terms.link')}
        </button>
      </div>
    </div>
  );
}

/** It started: said once, the dial full and its end date. */
export function PlusTrialStarted({
  trial,
  onExplore,
}: {
  trial: ITrialState;
  onExplore: () => void;
}) {
  const { t, locale } = useTranslation();
  const [now] = useState(() => Date.now());
  const date = plusDate(
    trial.active?.endsAt ?? endIfStartedNow(trial.days, now),
    locale,
  );
  return (
    <div className="plus-trial plus-trial--started" role="status">
      <WeekDial
        days={trial.days}
        lit={trial.days}
        fill
        className="plus-trial__dial plus-trial__dial--started"
      >
        <PlusMark className="plus-trial__dial-mark" />
      </WeekDial>
      <h3 className="plus-trial__title">
        {t('subscription.trial.startedTitle')}
      </h3>
      <p className="plus-trial__lead">
        {t('subscription.trial.startedBody', { date })}
      </p>
      <button type="button" className="button" onClick={onExplore}>
        {t('subscription.trial.explore')}
      </button>
    </div>
  );
}
