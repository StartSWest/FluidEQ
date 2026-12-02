/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useId, useState } from 'react';
import type { TranslationKey } from 'common/i18n';
import {
  TRIAL_EXIT_REASONS,
  type ITrialState,
  type TTrialExitReason,
} from 'common/plusTrial';
import Glyph from '../community/Glyph';
import { useTranslation } from '../utils/I18nContext';
import GetPlusButton from './GetPlusButton';
import { dismissPlusTrial, reportPlusTrialExit } from './plusTrialStore';
import { plusDate } from './plusWords';
import WeekDial from './WeekDial';

/**
 * The week of Plus with no card (`common/plusTrial.ts`), in FluidEQ's Scenes:
 * the member's line while it runs (with its reminder in the last two days),
 * and its end. The offer and its start are in `PlusTrialOffer.tsx`. Its one picture is the week itself (`WeekDial`). Everything
 * around it says plainly what happens: no card, nothing charged, it simply
 * ends, and scenes bought with credits stay.
 */

/**
 * The member's line while the week runs, in the gallery's head: the days
 * left on the dial, its end, and Keep Plus. In its last two days the line
 * says what happens either way, until it is put away.
 */
export function PlusTrialLine({
  active,
  days,
}: {
  active: NonNullable<ITrialState['active']>;
  days: number;
}) {
  const { t, locale } = useTranslation();
  const date = plusDate(active.endsAt, locale);
  const { reminder } = active;
  let heading = t('subscription.trial.lastDay');
  if (reminder) {
    heading = t('subscription.trial.reminderTitle', { date });
  } else if (active.daysLeft > 1) {
    heading = t('subscription.trial.daysLeft', { count: active.daysLeft });
  }
  return (
    <section
      className={`plus-line plus-trial-line${reminder ? ' is-ending' : ''}`}
    >
      <WeekDial
        days={days}
        lit={active.daysLeft}
        className="plus-trial-line__dial"
      />
      <p className="plus-line__words">
        <strong>{heading}</strong>
        <span>
          {reminder
            ? t('subscription.trial.reminderBody')
            : t('subscription.trial.lineEnds', { date })}
        </span>
      </p>
      <GetPlusButton
        label={t('subscription.trial.keep')}
        className={`button small${reminder ? '' : ' subtle'}`}
      />
      {reminder && (
        <button
          type="button"
          className="button small subtle"
          onClick={() => {
            dismissPlusTrial('reminder').catch(() => undefined);
          }}
        >
          {t('subscription.trial.reminderDismiss')}
        </button>
      )}
    </section>
  );
}

const EXIT_REASON: Readonly<Record<TTrialExitReason, TranslationKey>> = {
  price: 'subscription.trial.reasonPrice',
  'not-enough': 'subscription.trial.reasonNotEnough',
  'free-is-enough': 'subscription.trial.reasonFreeIsEnough',
  'no-time': 'subscription.trial.reasonNoTime',
  problems: 'subscription.trial.reasonProblems',
  payment: 'subscription.trial.reasonPayment',
  other: 'subscription.trial.reasonOther',
};

/** "What kept you from Plus?": optional, one tap, asked once. */
function TrialExitQuestion({ answered }: { answered: boolean }) {
  const { t } = useTranslation();
  const titleId = useId();
  const [sending, setSending] = useState<TTrialExitReason>();
  const [thanked, setThanked] = useState(answered);
  if (thanked) {
    return (
      <p className="plus-trial-exit__thanks" role="status">
        <Glyph name="check" />
        {t('subscription.trial.exitThanks')}
      </p>
    );
  }
  return (
    <div className="plus-trial-exit" role="group" aria-labelledby={titleId}>
      <p id={titleId} className="plus-trial-exit__title">
        {t('subscription.trial.exitTitle')}
        <span>{t('subscription.trial.exitHint')}</span>
      </p>
      <div className="plus-trial-exit__reasons">
        {TRIAL_EXIT_REASONS.map((reason) => (
          <button
            key={reason}
            type="button"
            className="gallery-chip"
            disabled={sending !== undefined}
            aria-busy={sending === reason || undefined}
            onClick={() => {
              setSending(reason);
              reportPlusTrialExit(reason)
                .catch(() => false)
                .then((kept) => {
                  setSending(undefined);
                  if (kept) {
                    setThanked(true);
                  }
                  return undefined;
                })
                .catch(() => undefined);
            }}
          >
            {t(EXIT_REASON[reason])}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * The end: once, respectfully. Nothing was charged, scenes bought with
 * credits stay, the one-tap question, and Plus. Put away, it does not come
 * back for this trial.
 */
export function PlusTrialEnded({
  trial,
  canSubscribe,
}: {
  trial: ITrialState & { ended: NonNullable<ITrialState['ended']> };
  canSubscribe: boolean;
}) {
  const { t } = useTranslation();
  const titleId = useId();
  return (
    <section className="plus-trial-ended" aria-labelledby={titleId}>
      <div className="plus-trial-ended__head">
        <WeekDial
          days={trial.days}
          lit={0}
          className="plus-trial-ended__dial"
        />
        <div className="plus-trial-ended__words">
          <h3 id={titleId} className="plus-trial-ended__title">
            {t('subscription.trial.endedTitle')}
          </h3>
          <p className="plus-trial-ended__body">
            {t('subscription.trial.endedBody')}
          </p>
        </div>
      </div>
      <TrialExitQuestion answered={trial.ended.answered} />
      <div className="plus-trial-ended__actions">
        {canSubscribe && (
          <GetPlusButton
            label={t('subscription.get')}
            className="button small"
          />
        )}
        <button
          type="button"
          className="button small subtle"
          onClick={() => {
            dismissPlusTrial('ended').catch(() => undefined);
          }}
        >
          {t('subscription.trial.endedDismiss')}
        </button>
      </div>
    </section>
  );
}
