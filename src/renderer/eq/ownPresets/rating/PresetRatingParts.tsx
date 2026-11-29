/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  RATINGS_FOR_AVERAGE,
  type IPresetRating,
  type IPresetReview,
} from '../../../../common/presetShare/presetRatings';
import { absoluteTime, relativeTime } from '../../../forum/forumTime';
import MenuIcon from '../../../icons/MenuIcon';
import { useTranslation } from '../../../utils/I18nContext';
import PresetStars from './PresetStars';

const STARS_DOWN = [5, 4, 3, 2, 1] as const;

/** "128 ratings", "1 rating": the two forms are two keys (no plural rules). */
export const useRatingCount = () => {
  const { t, locale } = useTranslation();
  const numbers = new Intl.NumberFormat(locale);
  return (count: number) =>
    count === 1
      ? t('presetRating.count.one')
      : t('presetRating.count', { count: numbers.format(count) });
};

interface IPresetRatingSummaryProps {
  rating: IPresetRating;
}

/**
 * The rating at a glance: the average large with its stars and count, and
 * beside it how many gave each star. Under three ratings there is no average
 * to give (the server sends none): "New" and the count stand in its place, so
 * one early star neither sinks nor lifts a preset.
 */
export const PresetRatingSummary = ({ rating }: IPresetRatingSummaryProps) => {
  const { t, locale } = useTranslation();
  const countText = useRatingCount();
  const numbers = new Intl.NumberFormat(locale);
  const decimals = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const most = Math.max(...rating.stars, 1);
  const { average } = rating;
  // Under three ratings there is nothing to spread out: one line, "New" and
  // the count, rather than a frame around them.
  if (average === null || rating.count < RATINGS_FOR_AVERAGE) {
    return (
      <p className="preset-rating__fresh">
        <strong className="preset-rating__new">{t('presetRating.new')}</strong>
        <span>{countText(rating.count)}</span>
      </p>
    );
  }
  return (
    <div className="preset-rating__summary">
      <div className="preset-rating__score">
        <strong className="preset-rating__average">
          {decimals.format(average)}
        </strong>
        <PresetStars
          value={average}
          label={t('presetRating.outOfFive', {
            value: decimals.format(average),
          })}
        />
        <small className="preset-rating__count">
          {countText(rating.count)}
        </small>
      </div>
      <ul className="preset-rating__spread">
        {STARS_DOWN.map((stars) => {
          const count = rating.stars[stars - 1];
          return (
            <li
              key={stars}
              aria-label={t('presetRating.spreadRow', {
                stars: numbers.format(stars),
                count: numbers.format(count),
              })}
            >
              <span aria-hidden="true">{numbers.format(stars)}</span>
              <span className="preset-rating__bar" aria-hidden="true">
                <span style={{ width: `${(count / most) * 100}%` }} />
              </span>
              <span aria-hidden="true">{numbers.format(count)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

interface IPresetReviewRowProps {
  review: IPresetReview;
  /** Absent: the row offers no Report (the listener's own, or a glance). */
  onReport?: () => void;
}

/** One review: its stars, who wrote it and when, its words, and Report. */
export const PresetReviewRow = ({
  review,
  onReport,
}: IPresetReviewRowProps) => {
  const { t, locale } = useTranslation();
  return (
    <li className="preset-review">
      <div className="preset-review__head">
        <PresetStars
          value={review.stars}
          label={t('presetRating.outOfFive', { value: String(review.stars) })}
          className="is-small"
        />
        <b className="preset-review__name">
          {review.mine
            ? t('presetRating.you')
            : (review.name ?? t('presetRating.member'))}
        </b>
        <time
          className="preset-review__time"
          dateTime={review.at}
          title={absoluteTime(review.at, locale)}
        >
          {relativeTime(review.at, locale)}
        </time>
        {onReport &&
          (review.reported ? (
            <span className="preset-review__reported">
              {t('presetRating.reported')}
            </span>
          ) : (
            <button
              type="button"
              className="button small plain preset-review__report"
              onClick={onReport}
            >
              <MenuIcon name="flag" />
              {t('presetRating.report')}
            </button>
          ))}
      </div>
      <p className="preset-review__words">{review.words}</p>
    </li>
  );
};
