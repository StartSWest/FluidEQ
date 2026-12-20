/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TranslateVars, TranslationKey } from 'common/i18n';
import type { TScenePublishPhase } from 'common/scenePreviewMedia';

/**
 * What the publish dialog's button says: what it will do, or what is under
 * way and holds it (`StudioPublishDialog.tsx`), one thing at a time in the
 * order they finish — the send itself, the chat's line, the take, the grid.
 */
export interface IPublishButtonFacts {
  agreed: boolean;
  update: boolean;
  running: boolean;
  phase?: TScenePublishPhase;
  /** Lines the chat is writing in every language, while it is. */
  translating?: number;
  writing: boolean;
  /** The preview clip being recorded for the press. */
  recording: boolean;
  /** A graph scene's grid check, still running (`usePublishGridCheck.ts`). */
  checkingGrid: boolean;
}

export const publishButtonLabel = (
  facts: IPublishButtonFacts,
  t: (key: TranslationKey, vars?: TranslateVars) => string,
): string => {
  if (facts.running) {
    return facts.phase === 'preparing' || facts.phase === 'uploading'
      ? t('studio.publish.videoUploading')
      : t('studio.publish.runningReview');
  }
  if (facts.translating !== undefined) {
    return t('studio.publish.noteTranslating', { count: facts.translating });
  }
  if (facts.writing) {
    return t('studio.publish.writingButton');
  }
  if (facts.recording) {
    return t('studio.publish.recordingButton');
  }
  if (facts.checkingGrid) {
    return t('studio.publish.gridButton');
  }
  // A member's publication waits for the admin before anybody sees it
  // (server migration 0037), and the dialog says so before the press rather
  // than after it: the button sends it for review, and the first point says
  // what that means.
  if (!facts.agreed) {
    return t('studio.publish.agreeReview');
  }
  return facts.update
    ? t('studio.publish.goReviewUpdate')
    : t('studio.publish.goReview');
};
