/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect } from 'react';
import { AUTHOR_NAME } from 'common/branding';
import { getSupportMethods, SUPPORT_CONFIG } from 'common/support';
import makerPortrait from '../../../../assets/support/maker.jpg';
import MenuIcon from '../../icons/MenuIcon';
import ShareFluidEq from '../../support/ShareFluidEq';
import { markSupportNoteShown } from '../../support/useSupportNoteSchedule';
import { useTranslation } from '../../utils/I18nContext';
import SponsorLink from '../SponsorLink';
import '../../styles/Support.scss';
import '../../styles/SupportNote.scss';

/**
 * The last page of What's New, for whoever reads to the end (Ivan,
 * 2026-12-08: "if users really interested on reading all, last page is that
 * support thing"): the maker's note in the tour's own page, his photo where
 * the other pages have their picture. Reaching it counts as this week's
 * showing of the note, so the note does not follow it the same day.
 */
export default function SupportSlide() {
  const { t } = useTranslation();
  const hasCoffee = getSupportMethods().includes('coffee');
  useEffect(() => {
    markSupportNoteShown();
  }, []);

  return (
    <div className="tour-slide tour-slide--feature">
      <div className="tour-slide__text">
        <span className="tour-slide__kicker">{t('supportNote.eyebrow')}</span>
        <h3 className="tour-slide__title">{t('supportNote.tour.title')}</h3>
        <p className="tour-slide__lead">{t('supportNote.why')}</p>
        <p className="tour-slide__lead">{t('supportNote.pitch')}</p>
        <p className="support-note__sign">
          <img src={makerPortrait} alt="" width={30} height={30} />
          <span>{AUTHOR_NAME}</span>
        </p>
        <div className="tour-slide__how dialog-frame__group support-slide__ways">
          {hasCoffee && (
            <a
              className="button small support-dialog__action"
              href={SUPPORT_CONFIG.coffeeUrl}
              target="_blank"
              rel="noreferrer noopener"
            >
              <MenuIcon name="support" />
              {t('supportNote.support')}
            </a>
          )}
          <SponsorLink />
          <ShareFluidEq />
        </div>
      </div>

      <figure className="tour-slide__art support-slide__portrait">
        <img
          src={makerPortrait}
          alt={t('supportNote.portrait', { author: AUTHOR_NAME })}
        />
      </figure>
    </div>
  );
}
