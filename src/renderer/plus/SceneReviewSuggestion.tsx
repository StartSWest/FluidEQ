/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { noteIn } from 'common/sceneVersionNote';
import type { TSceneStanding } from 'common/sceneReviewStanding';
import MenuIcon from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import ReviewPeek from './ReviewPeek';

type TApproval = Extract<TSceneStanding, { kind: 'approved' }>;

interface ISceneReviewSuggestionProps {
  approval: TApproval;
}

/**
 * "See the suggestion" after the Studio's sentence that a version is in the
 * gallery, when the reviewer approved it with a suggestion (the server's
 * `approval_notes`): the date, the suggestion in the maker's language, and
 * that the scene is in the gallery as it is. Worded and coloured as an idea,
 * never as a problem: nothing about the scene has to change. It stands until
 * the maker sends a next version, as a refusal's reason does.
 */
export default function SceneReviewSuggestion({
  approval,
}: ISceneReviewSuggestionProps) {
  const { t, locale } = useTranslation();
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(
    new Date(approval.decidedAt),
  );
  return (
    <ReviewPeek
      label={t('studio.line.seeSuggestion')}
      panelLabel={t('review.suggestion.label')}
    >
      <p className="scene-review-mark__title is-approved">
        <MenuIcon name="check" />
        {t('review.suggestion.approvedOn', { date })}
      </p>
      <p className="scene-review-mark__reason">
        {t('review.suggestion.label')}
      </p>
      <p className="scene-review-mark__note">
        {noteIn(approval.suggestion, locale)}
      </p>
      <p className="scene-review-mark__next">{t('review.suggestion.aside')}</p>
    </ReviewPeek>
  );
}
