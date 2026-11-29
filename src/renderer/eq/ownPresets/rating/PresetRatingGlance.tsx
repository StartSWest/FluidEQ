/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useTranslation } from '../../../utils/I18nContext';
import { PresetReviewRow, useRatingCount } from './PresetRatingParts';
import PresetStars from './PresetStars';
import usePresetRating from './usePresetRating';

/** Reviews a link's question shows: enough to judge by, short of a page. */
const GLANCE_REVIEWS = 2;

interface IPresetRatingGlanceProps {
  sharedId: string;
}

/**
 * Under a link's preset, before it is added: its stars and count in one
 * line, and its two newest reviews. Nothing to press — it is rated once it
 * has been heard, from its notes in Yours. A preset nobody has rated, or an
 * answer that did not come, shows nothing at all: the question is about
 * adding the preset, and the preset is there either way.
 */
const PresetRatingGlance = ({ sharedId }: IPresetRatingGlanceProps) => {
  const { t, locale } = useTranslation();
  const countText = useRatingCount();
  const { rating } = usePresetRating(sharedId, GLANCE_REVIEWS);
  if (rating.state !== 'ready' || rating.rating.count === 0) {
    return null;
  }
  const { average, count, reviews } = rating.rating;
  const decimals = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  return (
    <div className="preset-rating-glance">
      <p className="preset-rating-glance__line">
        {average === null ? (
          <strong className="preset-rating__new">
            {t('presetRating.new')}
          </strong>
        ) : (
          <>
            <PresetStars
              value={average}
              label={t('presetRating.outOfFive', {
                value: decimals.format(average),
              })}
            />
            <strong>{decimals.format(average)}</strong>
          </>
        )}
        <span>{countText(count)}</span>
      </p>
      {reviews.length > 0 && (
        <ul className="preset-rating__reviews">
          {reviews.map((review) => (
            <PresetReviewRow key={review.id} review={review} />
          ))}
        </ul>
      )}
    </div>
  );
};

export default PresetRatingGlance;
