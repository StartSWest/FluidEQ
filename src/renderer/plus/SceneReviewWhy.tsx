/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { noteIn } from 'common/sceneVersionNote';
import type { TSceneStanding } from 'common/sceneReviewStanding';
import MenuIcon from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import { REJECT_REASON_LABELS } from './rejectReasons';
import ReviewPeek from './ReviewPeek';

type TRefusal = Extract<TSceneStanding, { kind: 'rejected' }>;

interface ISceneReviewWhyProps {
  refusal: TRefusal;
}

/**
 * "See why" after the Studio's sentence that a version was not approved,
 * and the review's reason behind it: the admin's reason in full, the date and
 * what to do next. It stays until the scene is sent again, because the
 * refusal comes from the server's record (`sceneReviewStanding.ts`), not from
 * anything put away on this computer.
 *
 * It was a warning icon beside the version chip, whose words were only in its
 * hover; the sentence it now follows says what happened, and this is the
 * step after it (Ivan, 2026-11-25, design C).
 */
export default function SceneReviewWhy({ refusal }: ISceneReviewWhyProps) {
  const { t, locale } = useTranslation();
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(
    new Date(refusal.decidedAt),
  );
  return (
    <ReviewPeek
      label={t('studio.line.seeWhy')}
      panelLabel={t('review.mark.rejected')}
    >
      <p className="scene-review-mark__title">
        <MenuIcon name="alert" />
        {t('review.mark.rejectedOn', { date })}
      </p>
      <p className="scene-review-mark__reason">
        {t(REJECT_REASON_LABELS[refusal.reason])}
      </p>
      {refusal.reasonNotes && (
        <p className="scene-review-mark__note">
          {noteIn(refusal.reasonNotes, locale)}
        </p>
      )}
      <p className="scene-review-mark__next">{t('review.next')}</p>
    </ReviewPeek>
  );
}
