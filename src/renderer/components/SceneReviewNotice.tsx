/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { noteIn } from 'common/sceneVersionNote';
import type { CSSProperties, ReactNode } from 'react';
import { resolveSceneName } from 'common/scenePacks';
import type { TSceneReviewNotice } from 'common/sceneReviewNotice';
import MenuIcon, { type MenuIconName } from '../icons/MenuIcon';
import { openGalleryPage, openPlusPlace } from '../plus/plusNavigation';
import { requestPlusTab } from '../plus/plusTabRequest';
import { REJECT_REASON_LABELS } from '../plus/rejectReasons';
import { markSceneReviewSeen, useSceneReview } from '../plus/sceneReviewStore';
import { useTranslation } from '../utils/I18nContext';
import { useNoticeTurn } from '../utils/noticeTurn';
import CompactFrame from './CompactFrame';
import SceneNoticePicture from './SceneNoticePicture';
import { DockedNotice } from './NoticeDock';
import '../styles/SceneReviewNotice.scss';

/** A scene let through, one sent back. */
const MARKS: Record<TSceneReviewNotice['kind'], MenuIconName> = {
  approved: 'check',
  rejected: 'alert',
};

/**
 * News about scenes under review, in the corner: a maker told that theirs
 * was approved or not and why.
 *
 * Mounted at the app root beside the terms notice, because the news can land
 * on any tab and the person it is for need never open the Plus tab to hear
 * it. Beside the work, never in front of it: nothing here must be answered
 * before anything else can happen, so it takes no focus and blocks nothing.
 * The way to the thing it is about wears the loud style; putting it away is
 * the quiet one, and either marks it told.
 *
 * Each notice carries its scene's own colours down its edge, so a maker knows
 * which scene it is before reading a word.
 *
 * Whether it shows is decided in the main process (`common/sceneReviewNotice`).
 */
export default function SceneReviewNotice() {
  const { t, locale } = useTranslation();
  const { notice } = useSceneReview();
  // After the terms notice, and after everything that notice steps aside for
  // (`noticeTurn.ts`).
  const isShown = useNoticeTurn('sceneReview', Boolean(notice));

  if (!notice || !isShown) {
    return null;
  }

  const putAway = () => {
    markSceneReviewSeen(notice.keys).catch(() => undefined);
  };

  const go = (open: () => void) => {
    putAway();
    open();
    requestPlusTab();
  };

  const { swatch } = notice;
  const edge = {
    '--scene-review-edge': `linear-gradient(180deg, ${swatch.join(', ')})`,
  } as CSSProperties;

  let title: string;
  let body: ReactNode = null;
  let action: { label: string; run: () => void };
  const quiet = t('review.notice.gotIt');

  if (notice.kind === 'approved') {
    const name = resolveSceneName(notice, locale);
    title = notice.update
      ? t('review.notice.approvedUpdate', {
          name,
          version: String(notice.version),
        })
      : t('review.notice.approved', { name });
    body = (
      <>
        <p className="scene-review-notice__line">
          {t(
            notice.update
              ? 'review.notice.approvedUpdateBody'
              : 'review.notice.approvedBody',
          )}
        </p>
        {/* The reviewer's idea for a next version, in this app's language:
            named as a suggestion and in the accent, so a published scene's
            maker never reads it as something wrong. */}
        {notice.suggestion && (
          <>
            <span className="scene-review-notice__suggestion">
              <MenuIcon name="idea" />
              {t('review.suggestion.label')}
            </span>
            <p className="scene-review-notice__quote">
              {noteIn(notice.suggestion, locale)}
            </p>
          </>
        )}
      </>
    );
    action = {
      label: t('review.notice.openMine'),
      run: () => go(() => openGalleryPage({ kind: 'mine' })),
    };
  } else {
    const name = resolveSceneName(notice, locale);
    title = notice.liveVersion
      ? t('review.notice.rejectedUpdate', {
          name,
          version: String(notice.version),
        })
      : t('review.notice.rejected', { name });
    body = (
      <>
        <span className="scene-review-notice__reason">
          {t(REJECT_REASON_LABELS[notice.reason])}
        </span>
        {/* The admin's line in this app's language (server 0111). */}
        {notice.reasonNotes && (
          <p className="scene-review-notice__quote">
            {noteIn(notice.reasonNotes, locale)}
          </p>
        )}
        {notice.liveVersion && (
          <p className="scene-review-notice__line">
            {t('review.notice.keepsLive', {
              version: String(notice.liveVersion),
            })}
          </p>
        )}
        {/* A block chosen with the refusal replaces "fix it and send it
            again" for as long as it runs (premium 0105). */}
        {notice.block ? (
          <p className="scene-review-notice__line">
            {t(
              notice.block.scope === 'scene'
                ? 'review.notice.blockScene'
                : 'review.notice.blockAccount',
              { count: String(notice.block.days) },
            )}
          </p>
        ) : (
          <p className="scene-review-notice__line">{t('review.next')}</p>
        )}
      </>
    );
    action = {
      label: t('review.notice.openStudio'),
      run: () => go(() => openPlusPlace('studio')),
    };
  }

  return (
    <DockedNotice>
      <CompactFrame
        className="scene-review-notice"
        tone={notice.kind === 'rejected' ? 'warn' : 'accent'}
        icon={
          <SceneNoticePicture
            notice={notice}
            mark={<MenuIcon name={MARKS[notice.kind]} />}
          />
        }
        title={title}
        titleId="scene-review-notice-title"
        role="dialog"
        aria-modal="false"
        style={edge}
        onClose={putAway}
        closeLabel={t('app.dismiss')}
        actions={
          <>
            <button
              type="button"
              className="button small subtle"
              onClick={putAway}
            >
              {quiet}
            </button>
            <button type="button" className="button small" onClick={action.run}>
              {action.label}
            </button>
          </>
        }
      >
        {body}
      </CompactFrame>
    </DockedNotice>
  );
}
