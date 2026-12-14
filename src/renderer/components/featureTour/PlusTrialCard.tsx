/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import PlusMark from '../../plus/PlusMark';
import { usePlusTrial } from '../../plus/plusTrialStore';
import { useTranslation } from '../../utils/I18nContext';
import { requestFeatureTour } from './featureTourRequests';
import { usePlusTrialOffered } from './plusTrialOffer';

/**
 * One small card at the end of the sound's What's New that leads to the
 * Scenes What's New, where the week of Plus with no card has its own page
 * (Ivan, 2026-12-14; placement C3: the sound's half stays about sound, and
 * this card is the one way across). Nothing at all for whoever the week is
 * not offered to.
 */
export default function PlusTrialCard() {
  const { t } = useTranslation();
  const offered = usePlusTrialOffered();
  const days = usePlusTrial()?.days ?? 7;
  if (!offered) {
    return null;
  }
  return (
    <button
      type="button"
      className="tour-trial-card"
      onClick={() => requestFeatureTour('visuals')}
    >
      <PlusMark />
      <span className="tour-trial-card__words">
        <strong>{t('tour.v27.trialCard.title', { days })}</strong>
        <span>{t('tour.v27.trialCard.line', { days })}</span>
      </span>
      <span className="tour-trial-card__go">
        {t('tour.v27.trialCard.open')}
      </span>
    </button>
  );
}
