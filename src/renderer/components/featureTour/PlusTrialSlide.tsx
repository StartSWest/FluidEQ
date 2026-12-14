/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import aurora from '../../../../assets/tour/scene-aurora.jpg';
import bloom from '../../../../assets/tour/scene-bloom.jpg';
import neonCity from '../../../../assets/tour/scene-neon-city.jpg';
import reefLight from '../../../../assets/plus/reef-light.jpg';
import GetPlusButton from '../../plus/GetPlusButton';
import { usePlusTrial } from '../../plus/plusTrialStore';
import { useTranslation } from '../../utils/I18nContext';
import type { ISlideActions } from './slides';

/** Four scenes of the gallery, as stills: nothing on the page plays. */
const SCENES = [neonCity, aurora, bloom, reefLight] as const;

/** The days the server gives when it has not said yet (`common/plusTrial.ts`). */
const WEEK = 7;

/**
 * A day of the week bar: the last day, when the person decides, in the warm
 * tone; the day before it, when the reminder comes (`REMINDER_BEFORE_MS`),
 * marked; the rest open.
 */
const dayClass = (day: number, days: number): string | undefined => {
  if (day === days - 1) {
    return 'is-last';
  }
  return day === days - 2 ? 'is-told' : undefined;
};

/**
 * The week of Plus with no card, first in the Scenes What's New of 2.7
 * (Ivan, 2026-12-14; placement C3 of the mockups: its own page in the
 * Scenes part, and one card at the end of the sound's). It says only what the week
 * is: every scene, nothing to enter, nothing charged, a reminder before it
 * ends, and an end by itself. Looks in the Store join Plus only on their own
 * dates, so the page promises none of them.
 *
 * Its button is the Get Plus sheet's own, which leads with the week, signs a
 * signed-out person in first and says when an account has had its week.
 */
export default function PlusTrialSlide({
  actions,
}: {
  actions: ISlideActions;
}) {
  const { t } = useTranslation();
  const days = usePlusTrial()?.days ?? WEEK;
  return (
    <div className="tour-slide tour-trial">
      <header className="tour-lit__name">
        <span className="tour-slide__kicker">{t('tour.v27.trial.kicker')}</span>
        <h3 className="tour-slide__title">
          {t('tour.v27.trial.title', { days })}
        </h3>
        <p className="tour-trial__lead">{t('tour.v27.trial.lead')}</p>
      </header>
      <div className="tour-trial__scenes" aria-hidden="true">
        {SCENES.map((scene) => (
          <img key={scene} src={scene} alt="" draggable={false} />
        ))}
      </div>
      <div className="tour-trial__week">
        <div className="tour-trial__days" aria-hidden="true">
          {Array.from({ length: days }, (_, day) => (
            <span key={day} className={dayClass(day, days)} />
          ))}
        </div>
        <ol className="tour-trial__steps">
          <li>
            <strong>{t('tour.v27.trial.firstDay')}</strong>
            <span>{t('tour.v27.trial.firstDayLine')}</span>
          </li>
          <li>
            <strong>{t('tour.v27.trial.beforeEnd')}</strong>
            <span>{t('tour.v27.trial.beforeEndLine')}</span>
          </li>
          <li>
            <strong>{t('tour.v27.trial.lastDay', { days })}</strong>
            <span>{t('tour.v27.trial.lastDayLine')}</span>
          </li>
        </ol>
      </div>
      <div className="tour-trial__actions">
        <GetPlusButton
          className="button small"
          label={t('subscription.trial.button', { days })}
        />
        <button
          type="button"
          className="button small subtle"
          onClick={() => actions.openTab('community')}
        >
          {t('tour.v27.trial.scenes')}
        </button>
        <span className="tour-trial__note">{t('tour.v27.trial.note')}</span>
      </div>
    </div>
  );
}
