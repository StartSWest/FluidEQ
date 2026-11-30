/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useState } from 'react';
import { REVIEWS_MAX } from '../../../../common/presetShare/presetRatings';
import { requestAccountPanel } from '../../../account/accountPanel';
import MenuIcon from '../../../icons/MenuIcon';
import { useTranslation } from '../../../utils/I18nContext';
import { PresetRatingSummary, PresetReviewRow } from './PresetRatingParts';
import PresetStars from './PresetStars';
import RatePresetDialog from './RatePresetDialog';
import ReportPresetDialog from './ReportPresetDialog';
import usePresetRating from './usePresetRating';

/** Reviews shown before "All reviews": the notes pane is narrow. */
const REVIEWS_AT_FIRST = 2;

interface IPresetRatingPanelProps {
  sharedId: string;
  name: string;
}

type TOpen =
  { kind: 'rate' } | { kind: 'report'; review: number | null } | undefined;

/**
 * In a preset's notes, for one that came by a short link or that the
 * listener shared under one: what people made of it (Ivan, 2026-11-29,
 * mockup claude.ai/artifact/4f6BbqVrNv8ZeC2BByL99F).
 *
 * The average and how many gave each star; the listener's own rating with
 * Rate or Change beside it — or, on a preset of their own, a line saying so;
 * the newest reviews with Report on each; and Report preset at the foot,
 * quiet. Signed out, Rate and Report open the sign-in instead of a dialog,
 * because both are kept under an account. A preset no longer shared says so
 * in one line, and an unanswered request offers Try again.
 */
const PresetRatingPanel = ({ sharedId, name }: IPresetRatingPanelProps) => {
  const { t, locale } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [open, setOpen] = useState<TOpen>();
  const { rating, reload, signedIn } = usePresetRating(
    sharedId,
    expanded ? REVIEWS_MAX : REVIEWS_AT_FIRST,
  );
  const numbers = new Intl.NumberFormat(locale);

  const ask = (next: Exclude<TOpen, undefined>) => {
    if (!signedIn) {
      requestAccountPanel('home');
      return;
    }
    setOpen(next);
  };
  const closed = (changed: boolean) => {
    setOpen(undefined);
    if (changed) {
      reload();
    }
  };

  // No ratings on the server yet (0128 not deployed): nothing to show, and
  // nothing gone wrong worth a line in every shared preset's notes.
  if (rating.state === 'unavailable') {
    return null;
  }
  if (rating.state === 'gone') {
    return (
      <section className="preset-rating" aria-label={t('presetRating.title')}>
        <p className="preset-rating__line">{t('presetRating.gone')}</p>
      </section>
    );
  }
  if (rating.state === 'offline') {
    return (
      <section className="preset-rating" aria-label={t('presetRating.title')}>
        <p className="preset-rating__line">
          {t('presetRating.offline')}
          <button type="button" className="button small plain" onClick={reload}>
            {t('presetRating.retry')}
          </button>
        </p>
      </section>
    );
  }
  if (rating.state === 'loading') {
    // The summary's own height, held while it is asked for, so nothing under
    // it moves when the answer lands.
    return (
      <section
        className="preset-rating"
        aria-label={t('presetRating.title')}
        aria-busy="true"
      >
        <span
          className="preset-rating__summary is-loading"
          aria-hidden="true"
        />
      </section>
    );
  }

  const { rating: shown } = rating;
  const { mine } = shown;
  const more = shown.reviewCount > shown.reviews.length;
  return (
    <section className="preset-rating" aria-label={t('presetRating.title')}>
      <span className="preset-rating__eyebrow">{t('presetRating.title')}</span>
      {shown.count === 0 ? (
        <p className="preset-rating__line">
          <strong>{t('presetRating.none')}</strong>
          <span>
            {t(shown.own ? 'presetRating.ownHint' : 'presetRating.noneHint')}
          </span>
        </p>
      ) : (
        <PresetRatingSummary rating={shown} />
      )}

      {shown.own ? (
        shown.count > 0 && (
          <p className="preset-rating__line">
            <span>{t('presetRating.ownHint')}</span>
          </p>
        )
      ) : (
        <div className="preset-rating__mine">
          <span className="preset-rating__mine-label">
            {t('presetRating.yours')}
          </span>
          <PresetStars
            value={mine?.stars ?? 0}
            label={
              mine
                ? t('presetRating.outOfFive', { value: String(mine.stars) })
                : t('presetRating.notRated')
            }
            className="is-mine"
          />
          <button
            type="button"
            className="button small subtle"
            onClick={() => ask({ kind: 'rate' })}
          >
            {t(mine ? 'presetRating.change' : 'presetRating.rate')}
          </button>
          {mine?.hidden && (
            <span className="preset-rating__hidden">
              {t('presetRating.hidden')}
            </span>
          )}
        </div>
      )}

      {shown.reviews.length > 0 && (
        <ul className="preset-rating__reviews">
          {shown.reviews.map((review) => (
            <PresetReviewRow
              key={review.id}
              review={review}
              onReport={
                review.mine
                  ? undefined
                  : () => ask({ kind: 'report', review: review.id })
              }
            />
          ))}
        </ul>
      )}

      <div className="preset-rating__foot">
        {(more || expanded) && (
          <button
            type="button"
            className="button small subtle"
            onClick={() => setExpanded((now) => !now)}
          >
            {expanded
              ? t('presetRating.fewerReviews')
              : t('presetRating.allReviews', {
                  count: numbers.format(shown.reviewCount),
                })}
          </button>
        )}
        {!shown.own &&
          (shown.reported ? (
            <span className="preset-rating__reported">
              {t('presetRating.reportedPreset')}
            </span>
          ) : (
            <button
              type="button"
              className="button small plain preset-rating__report"
              onClick={() => ask({ kind: 'report', review: null })}
            >
              <MenuIcon name="flag" />
              {t('presetRating.reportPreset')}
            </button>
          ))}
      </div>

      {open?.kind === 'rate' && (
        <RatePresetDialog
          sharedId={sharedId}
          name={name}
          mine={mine}
          onClose={closed}
        />
      )}
      {open?.kind === 'report' && (
        <ReportPresetDialog
          sharedId={sharedId}
          name={name}
          review={open.review}
          onClose={closed}
        />
      )}
    </section>
  );
};

export default PresetRatingPanel;
