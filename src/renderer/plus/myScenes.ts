/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TranslationKey } from 'common/i18n';
import type { IPublishedScene } from 'common/plusGallery';
import type { ISceneSubmission } from 'common/plusReview';
import { sentAfter } from 'common/sceneReviewStanding';
import type { TVersionNotes } from 'common/sceneVersionNote';
import { premiumLookId } from 'common/scenePacks';
import type { TMineOutcome } from 'main/ipc/plusPublishing';
import type { TMySubmissionsOutcome } from 'main/ipc/plusReview';

/**
 * The scenes this account published and what it sent for review, read once
 * for the gallery's Your scenes page and the Account panel alike, so the two
 * say the same thing about the same scene.
 */

type TMineFailure = Extract<
  TMineOutcome | TMySubmissionsOutcome,
  { ok: false }
>['reason'];

const MINE_ERRORS: Record<TMineFailure, TranslationKey> = {
  offline: 'plus.gallery.error.offline',
  'signed-out': 'plus.gallery.error.signedOut',
  server: 'plus.gallery.error.server',
  forbidden: 'plus.gallery.error.forbidden',
};

export type TMine =
  | { state: 'loading' }
  | {
      state: 'ready';
      scenes: IPublishedScene[];
      /** What was sent for review, waiting or answered (fluideq-premium 0037). */
      sent: ISceneSubmission[];
    }
  | { state: 'failed'; key: TranslationKey };

/** The id a publication is taken down by: FluidEQ's own carry its look's. */
export const publicationId = (scene: IPublishedScene) =>
  scene.official ? premiumLookId(scene.sceneId) : scene.sceneId;

/**
 * The id a submission is withdrawn by, in the same namespace as
 * `publicationId`: one of FluidEQ's own waits under the reserved creator
 * (server 0165), and its plain scene id named the sender's own folder, so
 * the withdrawal removed nothing while the server still answered ok.
 */
export const submissionId = (submission: ISceneSubmission) =>
  submission.official ? premiumLookId(submission.sceneId) : submission.sceneId;

/**
 * A failed review read is not an empty review queue. Otherwise an account
 * with only a pending scene was told it had never sent anything.
 */
export const loadMyScenes = async (): Promise<TMine> => {
  const api = window.electron?.ipcRenderer;
  try {
    const [outcome, sent] = await Promise.all([
      api?.myPublishedScenes?.(),
      api?.mySceneSubmissions?.(),
    ]);
    if (!outcome || !sent) {
      return { state: 'failed', key: 'plus.gallery.error.offline' };
    }
    if (!outcome.ok) {
      return { state: 'failed', key: MINE_ERRORS[outcome.reason] };
    }
    return sent.ok
      ? { state: 'ready', scenes: outcome.scenes, sent: sent.submissions }
      : { state: 'failed', key: MINE_ERRORS[sent.reason] };
  } catch {
    return { state: 'failed', key: 'plus.gallery.error.offline' };
  }
};

/**
 * What was sent and is not in the gallery at all, waiting or not approved: a
 * scene already published says how its newest version fared on its own row.
 *
 * Matched by the namespaced id, so a member scene and one of FluidEQ's own
 * that share a scene id never stand for each other. A waiting update of
 * FluidEQ's own listed apart had a Withdraw whose server call also takes the
 * published scene down (0165's `unpublish_official_scene`).
 */
export const sentOnly = (
  scenes: readonly IPublishedScene[],
  sent: readonly ISceneSubmission[],
): ISceneSubmission[] => {
  const live = new Set(scenes.map(publicationId));
  return sent.filter(
    (entry) => entry.state !== 'approved' && !live.has(submissionId(entry)),
  );
};

/** The submission for this very publication, member's or FluidEQ's own. */
export const isSubmissionOf = (
  scene: IPublishedScene,
  submission: ISceneSubmission,
) => submissionId(submission) === publicationId(scene);

/**
 * The reviewer's suggestion with the approval of the very version members
 * have, when they left one and nothing newer of the scene has been sent
 * since: the same rule as the Studio's word on it (`sceneStandings`), from
 * the list this page already has, so the suggestion arrives with its row.
 */
export const suggestionFor = (
  scene: IPublishedScene,
  sent: readonly ISceneSubmission[],
): TVersionNotes | undefined => {
  const newest = sent
    .filter((entry) => isSubmissionOf(scene, entry))
    .reduce<ISceneSubmission | undefined>(
      (held, entry) => (!held || sentAfter(held, entry) ? entry : held),
      undefined,
    );
  return newest?.state === 'approved' && newest.version === scene.version
    ? newest.approvalNotes
    : undefined;
};
