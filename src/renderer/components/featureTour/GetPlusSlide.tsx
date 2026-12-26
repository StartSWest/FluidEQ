/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { TRIAL_DAYS_DEFAULT } from '../../../common/plusTrial';
import { usePlusTrial } from '../../plus/plusTrialStore';
import Glyph from '../../community/Glyph';
import { FluidWallpapersMark } from '../../fluidWallpapers/FluidWallpapersPointers';
import BrandMark from '../../icons/BrandMark';
import GetPlusButton from '../../plus/GetPlusButton';
import SaleFrom from '../../plus/saleFrom';
import PlusMark from '../../plus/PlusMark';
import { useTranslation } from '../../utils/I18nContext';
import PlusWall from './PlusWall';
import type { ISlideActions } from './slides';
import '../../styles/Gallery.scss';

/** The two apps and the one pass between them, as the third point's mark. */
function TwoApps() {
  return (
    <div className="tour-getplus__apps" aria-hidden="true">
      <BrandMark className="tour-getplus__app" />
      <span className="tour-getplus__pass">
        <PlusMark />
      </span>
      <FluidWallpapersMark className="tour-getplus__app" />
    </div>
  );
}

/**
 * Get Plus, in the Scenes What's New of 2.7, beside the free week's page
 * (Ivan, 2026-12-15: "add 1 that is get plus to get amazing things"). It says
 * only what Plus is, as the terms put it: every scene in the Store, new ones
 * as they come, on the graph, the lights and the desktop; the Store's looks
 * joining it, each on its own date; and one Plus for FluidEQ and
 * FluidWallpapers. The Studio is not on it, because the Studio is free. No
 * price and no payment: the button is the Get Plus sheet's own, which leads
 * with the free week while it is on offer and signs a signed-out person in
 * first, and the note beside it says what credits are instead.
 *
 * The picture is the Store's own things on the pictures the app ships, by
 * turns (`PlusWall.tsx`), and the two apps by their own marks.
 */
export default function GetPlusSlide({ actions }: { actions: ISlideActions }) {
  const { t } = useTranslation();
  // The free week, said beside the button (2026-12-15: "make sure to mention
  // get plus free trial 7 days no card"), its length the server's once known.
  // A small grey note at the row's far end went unseen (2026-12-20: "lo que
  // te pedí de que se viera más"): it is a bold accent tag of its own right
  // after the buttons, and only the credits line stays a quiet note.
  const days = usePlusTrial()?.days ?? TRIAL_DAYS_DEFAULT;
  return (
    <div className="tour-slide tour-getplus">
      <header className="tour-lit__name">
        <span className="tour-slide__kicker">
          {t('tour.v27.getPlus.kicker')}
        </span>
        <h3 className="tour-slide__title">{t('tour.v27.getPlus.title')}</h3>
        <p className="tour-getplus__lead">{t('tour.v27.getPlus.lead')}</p>
      </header>
      <PlusWall />
      <ul className="tour-getplus__points">
        <li>
          <Glyph name="looks" className="tour-getplus__glyph" />
          <span className="tour-getplus__words">
            <strong>{t('tour.v27.getPlus.scenes')}</strong>
            <span>{t('tour.v27.getPlus.scenesLine')}</span>
          </span>
        </li>
        <li>
          <Glyph name="store" className="tour-getplus__glyph" />
          <span className="tour-getplus__words">
            <strong>{t('tour.v27.getPlus.looks')}</strong>
            <span>{t('tour.v27.getPlus.looksLine')}</span>
          </span>
        </li>
        <li>
          <TwoApps />
          <span className="tour-getplus__words">
            <strong>{t('tour.v27.getPlus.apps')}</strong>
            <span>{t('tour.v27.getPlus.appsLine')}</span>
          </span>
        </li>
      </ul>
      <div className="tour-getplus__actions">
        <SaleFrom place="whats-new">
          <GetPlusButton
            className="button small"
            label={t('subscription.get')}
          />
        </SaleFrom>
        <button
          type="button"
          className="button small subtle"
          onClick={() => actions.openTab('community')}
        >
          {t('tour.v27.store.open')}
        </button>
        <span className="tour-getplus__trial">
          <Glyph name="gift" className="tour-getplus__trial-glyph" />
          {t('tour.v27.getPlus.trial', { days })}
        </span>
        <span className="tour-getplus__note">
          {t('tour.v27.getPlus.credits')}
        </span>
      </div>
    </div>
  );
}
