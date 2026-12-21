/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useState } from 'react';
import CompactFrame from '../components/CompactFrame';
import { DockedNotice } from '../components/NoticeDock';
import { useTranslation } from '../utils/I18nContext';
import { useNoticeTurn } from '../utils/noticeTurn';
import GetPlusDialog from './GetPlusDialog';
import PlusMark from './PlusMark';
import { TrialExitQuestion } from './PlusTrial';
import {
  plusConfirming,
  plusOnSale,
  usePlusSubscription,
} from './plusSubscriptionStore';
import {
  dismissPlusTrial,
  usePlusTrial,
  useTrialEndedCardUp,
} from './plusTrialStore';
import SaleFrom from './saleFrom';
import '../styles/Gallery.scss';
import '../styles/MemberNotice.scss';

/**
 * The free week has ended, said when FluidEQ opens, on whichever tab that is
 * (Ivan, 2026-12-21). The one-tap "What kept you from Plus?" was only on the
 * Scenes page, which somebody whose week ended has little reason to open, so
 * nearly nobody was ever asked.
 *
 * The same ending as that page's card (`PlusTrialEndedCard`) and never both
 * at once: put away or answered in either, it is in both. An answered one
 * does not come back at the next launch; the thanks stay for as long as this
 * one is up.
 *
 * The Get Plus sheet is this component's and not a `GetPlusButton`'s: every
 * notice leaves the screen for a dialog, and would take its own button's
 * sheet with it. It also outlives the ending, to say that Plus is on.
 */
export default function PlusTrialEndedNotice() {
  const { t } = useTranslation();
  const plus = usePlusSubscription();
  const trial = usePlusTrial();
  const cardUp = useTrialEndedCardUp();
  const [answeredHere, setAnsweredHere] = useState<string>();
  const [gettingPlus, setGettingPlus] = useState(false);

  // Nor while a payment is being confirmed: "What kept you from Plus?" is no
  // question for somebody who has just paid for it.
  const ended =
    plus && !plus.subscribed && !plus.suspended && !plusConfirming(plus)
      ? trial?.ended
      : undefined;
  const wants =
    ended !== undefined &&
    !cardUp &&
    (!ended.answered || answeredHere === ended.endsAt);
  const isShown = useNoticeTurn('trialEnded', wants);

  const putAway = () => {
    dismissPlusTrial('ended').catch(() => undefined);
  };

  return (
    <SaleFrom place="trial-ended-notice">
      {ended && isShown && (
        <DockedNotice>
          <CompactFrame
            className="trial-ended-notice"
            icon={<PlusMark />}
            title={t('subscription.trial.endedTitle')}
            titleId="trial-ended-notice-title"
            role="dialog"
            aria-modal="false"
            onClose={putAway}
            closeLabel={t('app.dismiss')}
            actions={
              <>
                <button
                  type="button"
                  className="button small subtle"
                  onClick={putAway}
                >
                  {t('subscription.trial.endedDismiss')}
                </button>
                {plusOnSale(plus) && (
                  <button
                    type="button"
                    className="button small"
                    onClick={() => setGettingPlus(true)}
                  >
                    {t('subscription.get')}
                  </button>
                )}
              </>
            }
          >
            <p className="trial-ended-notice__body">
              {t('subscription.trial.endedBody')}
            </p>
            <TrialExitQuestion
              answered={ended.answered}
              onAnswer={() => setAnsweredHere(ended.endsAt)}
            />
          </CompactFrame>
        </DockedNotice>
      )}
      {gettingPlus && <GetPlusDialog onClose={() => setGettingPlus(false)} />}
    </SaleFrom>
  );
}
