/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TranslateVars, TranslationKey } from 'common/i18n';
import type { TSceneStanding } from 'common/sceneReviewStanding';
import type { IProjectPublished } from 'main/memberScenes/publishedRecords';

/**
 * What the gallery said about the open project (`useStudioBaseline`):
 * still being asked, could not be asked (signed out, offline, a scene
 * opened to look inside), nothing published, or the version people have.
 */
export type TGalleryAnswer =
  | { state: 'asking' }
  | { state: 'unknown' }
  | { state: 'none' }
  | { state: 'live'; version: number };

/**
 * What the bar's Publish says about the bench (Ivan, 2026-11-25: "Should be
 * Publish ... so Publish is the main stage"): `changes`, the bench has
 * changes people do not have, and Publish is loud with a light running round
 * it; `ready`, nothing of it is in the gallery yet, and Publish is loud and
 * still; `quiet` otherwise - what people have is what is here, or the review
 * has the newest version, or its answer has to be read first.
 */
export type TPublishCall = 'quiet' | 'ready' | 'changes';

/**
 * What the bar's Publish says, from the line and the project's chat: the
 * line's call only while the chat is at rest (`studioChatAtRest`), and quiet
 * while the gallery is still being asked or while the AI is working, was
 * stopped, or failed (Ivan, 2026-11-25: "only when there are new changes not
 * in the gallery AND the chat is fully done"). A scene never published waits
 * for the chat the same way: whatever the gallery has, a version the AI is
 * still changing is not the one to recommend. Quiet is never off; Publish
 * still publishes when pressed.
 */
export const benchPublishCall = (
  line: IVersionLine | 'asking' | undefined,
  chatAtRest: boolean,
): TPublishCall =>
  typeof line === 'object' && chatAtRest ? line.publish : 'quiet';

/** The mark in front of the sentence: never the colour alone. */
export type TVersionLineMark =
  | 'live'
  | 'changed'
  | 'off'
  | 'review'
  | 'refused'
  | 'sending'
  | 'failed'
  | 'none';

/**
 * This computer's own publication of the open scene, while the server has no
 * word on it: on its way, or turned back before it arrived (Ivan, 2026-12-20,
 * design A of the publish-failure mockup). A tester's 3.0 sent nothing and
 * said nothing, and once the notice went away the line still said "only on
 * this computer", as if Publish had never been pressed. `reason` is the
 * sentence the failure said, already in the member's language.
 */
export type TPublishAttempt =
  | { kind: 'sending'; version: number }
  | { kind: 'failed'; version: number; reason: string };

export interface IVersionLine {
  key: TranslationKey;
  vars: TranslateVars;
  mark: TVersionLineMark;
  /** The review refused the newest version: its reason is one press away. */
  seeWhy: boolean;
  /**
   * The version people have was approved with a suggestion for the next
   * one: the suggestion is one press away, as a refusal's reason is.
   */
  seeSuggestion: boolean;
  /** How loudly the bar's Publish asks to be pressed (`TPublishCall`). */
  publish: TPublishCall;
  /** The last publication did not arrive: sending again is one press away. */
  tryAgain: boolean;
}

interface IVersionLineInput {
  /** The project file's own number. */
  version: number;
  gallery: TGalleryAnswer;
  /** What was last published from this folder on this computer. */
  record: IProjectPublished | undefined;
  /** The review's word on the newest version sent. */
  standing: TSceneStanding | undefined;
  /** A scene opened to look inside: never this member's to publish. */
  inspecting: boolean;
  /** This computer's publication of it, on its way or turned back. */
  attempt?: TPublishAttempt;
}

const line = (
  key: TranslationKey,
  vars: TranslateVars,
  mark: TVersionLineMark,
  extra: Partial<
    Pick<IVersionLine, 'seeWhy' | 'seeSuggestion' | 'publish' | 'tryAgain'>
  > = {},
): IVersionLine => ({
  key,
  vars,
  mark,
  seeWhy: extra.seeWhy ?? false,
  seeSuggestion: extra.seeSuggestion ?? false,
  publish: extra.publish ?? 'quiet',
  tryAgain: extra.tryAgain ?? false,
});

/**
 * The one sentence beside the project in the Studio's bar: what people have
 * in the gallery and what is on the bench, in words (Ivan, 2026-11-25: "I
 * don't know whether the thing is new or is changes"). It replaced a "v21"
 * chip that meant the gallery's version, a "Looks v21 ✓" chip that meant the
 * member's own copy, and "Updated from your last save", which was about the
 * stage and read as something new arriving.
 *
 * `'asking'` while the gallery is still being asked: the bar keeps the line's
 * room meanwhile, and saying "not published" before the answer is exactly the
 * claim the old chip made about published scenes while offline.
 */
export const studioVersionLine = ({
  version,
  gallery,
  record,
  standing,
  inspecting,
  attempt,
}: IVersionLineInput): IVersionLine | 'asking' => {
  if (inspecting) {
    return line('studio.line.inspect', { version }, 'none');
  }
  // THE LAST PRESS COMES FIRST. A publication on its way is what is
  // happening, whatever the gallery said before it; one turned back is the
  // newest thing about this scene, and stays said until the next send or
  // another scene, so it is never only a notice that goes away. Neither
  // waits for the gallery to be asked: both are this computer's own news.
  if (attempt?.kind === 'sending') {
    return line('studio.line.sending', { version: attempt.version }, 'sending');
  }
  if (attempt?.kind === 'failed') {
    return line(
      'studio.line.failed',
      { version: attempt.version, reason: attempt.reason },
      'failed',
      { publish: 'ready', tryAgain: true },
    );
  }
  if (gallery.state === 'asking') {
    return 'asking';
  }
  if (gallery.state === 'unknown') {
    return line('studio.line.unknown', {}, 'off');
  }
  const live = gallery.state === 'live' ? gallery.version : undefined;
  // The review speaks only of a version newer than the one people have: an
  // older word is about a version the gallery has already moved past. An
  // approval is never "waiting": its version is the one people have, or
  // will have as soon as the gallery's answer catches up.
  if (
    standing &&
    standing.kind !== 'approved' &&
    (live === undefined || standing.version > live)
  ) {
    if (standing.kind === 'rejected') {
      return live === undefined
        ? line(
            'studio.line.firstRejected',
            { version: standing.version },
            'refused',
            { seeWhy: true },
          )
        : line(
            'studio.line.rejected',
            { version: standing.version, live },
            'refused',
            { seeWhy: true },
          );
    }
    return live === undefined
      ? line('studio.line.firstReview', { version: standing.version }, 'review')
      : line(
          'studio.line.review',
          { version: standing.version, live },
          'review',
        );
  }
  if (live === undefined) {
    return line('studio.line.unpublished', {}, 'off', { publish: 'ready' });
  }
  // The reviewer's suggestion with the very version people have; one with an
  // older version is about a scene the gallery has moved past.
  const seeSuggestion =
    standing?.kind === 'approved' && standing.version === live;
  if (record?.version === live) {
    return record.unchanged
      ? line('studio.line.same', { version: live }, 'live', { seeSuggestion })
      : line('studio.line.changed', { version: live }, 'changed', {
          publish: 'changes',
          seeSuggestion,
        });
  }
  // No record here of the version people have: it went out from another
  // computer, or from this one before the records were kept, or it is one of
  // FluidEQ's own scenes, published by the account that publishes those.
  // Which, nothing here can say, and the folder cannot be compared with it;
  // the sentence says only that (it said "from another computer" of scenes
  // published from this very one).
  if (record === undefined || record.version < live) {
    return line('studio.line.elsewhere', { version: live }, 'live', {
      seeSuggestion,
    });
  }
  // A newer version went out from here and the review has not said anything
  // about it yet: what people have is all that is known.
  return line('studio.line.inGallery', { version: live }, 'live', {
    seeSuggestion,
  });
};
