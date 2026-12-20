/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { noteIn, type TVersionNotes } from 'common/sceneVersionNote';
import MenuIcon from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import ReviewPeek from './ReviewPeek';
import '../styles/Review.scss';

interface IReviewSuggestionProps {
  suggestion: TVersionNotes;
}

/**
 * The reviewer's suggestion with the approval of a published scene, on its
 * row in the maker's lists (Your scenes, the account's page): a small tag in
 * the accent with a bulb, and the suggestion, in the maker's language, in a
 * panel floating over the list on a hover, a focus or a press. Never a quote
 * under the row, nor a line of its own: a row that grew when the review spoke
 * pushed the whole list down (Ivan, 2026-12-20, picking B: "no puede ser que
 * salga esa cosa ahí y empuje todo el UI para abajo"). The caller puts it
 * beside a line the row already has.
 */
export default function ReviewSuggestion({
  suggestion,
}: IReviewSuggestionProps) {
  const { t, locale } = useTranslation();
  return (
    <ReviewPeek
      buttonClassName="review-kind review-kind--suggestion"
      label={
        <>
          <MenuIcon name="idea" />
          {t('review.suggestion.short')}
        </>
      }
      panelLabel={t('review.suggestion.label')}
    >
      <p className="scene-review-mark__reason">
        {t('review.suggestion.label')}
      </p>
      <p className="scene-review-mark__note">{noteIn(suggestion, locale)}</p>
      <p className="scene-review-mark__next">{t('review.suggestion.aside')}</p>
    </ReviewPeek>
  );
}
