/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { PRODUCT_NAME } from '../../../common/branding';
import OutOfSightRows from '../../components/OutOfSightRows';
import MenuIcon from '../../icons/MenuIcon';
import { useTranslation } from '../../utils/I18nContext';
import '../../styles/AwayFigure.scss';

const nothing = () => undefined;
const CHOICES = { video: 'ask', karaoke: 'keep' } as const;
/** What the question names in the picture: a window with a video in it. */
const MEGABYTES = 480;
/** The bars of the music that goes on, each on its own beat. */
const BARS = [0, 1, 2, 3, 4] as const;

/**
 * FluidEQ out of sight: its window going down to the taskbar, where the music
 * goes on, and the question a video asks (`main/awayCard.ts`, whose
 * card is a page of main's own and is drawn again here); beside it the panel
 * where the answer is kept, by its own rows. Nothing of the reader's is read.
 */
export default function AwayDrawing() {
  const { t } = useTranslation();
  const words = { product: PRODUCT_NAME, mb: MEGABYTES };
  return (
    <div className="away-figure">
      <div className="away-figure__desktop">
        <svg
          className="away-figure__window"
          viewBox="0 0 300 180"
          aria-hidden="true"
        >
          <rect x="1" y="1" width="298" height="178" rx="9" />
          <path className="away-figure__bar" d="M1 25h298" />
          <path
            className="away-figure__curve"
            d="M16 112c26 0 34-46 62-46s30 58 62 58 34-74 66-74 36 40 78 40"
          />
          <path
            className="away-figure__faders"
            d="M40 148v20M76 144v24M112 152v16M148 146v22M184 142v26M220 150v18M256 145v23"
          />
        </svg>
        <div className="away-card">
          <svg
            className="away-card__close"
            viewBox="0 0 14 14"
            aria-hidden="true"
          >
            <path d="M3 3l8 8M11 3l-8 8" />
          </svg>
          <span className="away-card__badge">
            <MenuIcon name="video" />
          </span>
          <div className="away-card__words">
            <span className="away-card__what">
              {t('outOfSight.card.what', { ...words, name: t('tabs.media') })}
            </span>
            <b className="away-card__title">
              {t('outOfSight.card.video.title')}
            </b>
            <span className="away-card__detail">
              {t('outOfSight.card.video.detail', words)}
            </span>
            <span className="away-card__keys">
              <span className="button small">{t('outOfSight.keep')}</span>
              <span className="button small subtle">
                {t('outOfSight.card.free', words)}
              </span>
            </span>
          </div>
        </div>
        <div className="away-figure__taskbar">
          <span className="away-figure__app" />
          <span className="away-figure__app" />
          <span className="away-figure__task">
            <span className="away-figure__bars">
              {BARS.map((bar) => (
                <i key={bar} />
              ))}
            </span>
            {PRODUCT_NAME}
          </span>
          <span className="away-figure__app" />
        </div>
      </div>
      <div className="away-figure__panel">
        <h4>
          <MenuIcon name="away" />
          {t('outOfSight.title', { product: PRODUCT_NAME })}
        </h4>
        <OutOfSightRows choices={CHOICES} onChoose={nothing} />
      </div>
    </div>
  );
}
