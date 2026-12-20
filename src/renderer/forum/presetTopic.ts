/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  FORUM_PRESETS_BOARD,
  isCommunityBoard,
} from '../../common/forum/forumTypes';
import {
  SHARED_PRESET_PAGE,
  isSharedPresetId,
} from '../../common/presetShare/sharedPresetLink';
import { USER_DSP_PRESET_PREFIX } from '../../common/userPresetsFile';
import { NEW_TOPIC_DRAFT, writeDraft } from './forumDrafts';

/**
 * A topic about one of the listener's presets, started from the preset's
 * Share (Ivan, 2026-11-20: "a share button so they share it on the
 * community … let's create one for presets").
 *
 * The board is the repository's own "Presets" category, created by hand on
 * GitHub like Tips & tricks. Until it exists a preset goes to Show and tell,
 * which is the board GitHub made for showing what somebody built.
 */
export const PRESETS_BOARD = FORUM_PRESETS_BOARD;
const STAND_IN_BOARD = 'show-and-tell';

/** Asked of the window: the Forum's page, on the new topic (`App.tsx`). */
export const OPEN_FORUM_COMPOSE_EVENT = 'fluideq:open-forum-compose';

/**
 * Asked of the window: the Forum's page, on one topic (`App.tsx`): a
 * community preset's Like signed out, its Review, its post.
 */
export const OPEN_FORUM_TOPIC_EVENT = 'fluideq:open-forum-topic';

/** The Forum, opened on topic `number`. */
export const openForumTopic = (number: number): void => {
  window.dispatchEvent(
    new CustomEvent<number>(OPEN_FORUM_TOPIC_EVENT, { detail: number }),
  );
};

/** The topic an OPEN_FORUM_TOPIC_EVENT names, if it names one. */
export const forumTopicOf = (event: Event): number | undefined => {
  const { detail } = event as CustomEvent<unknown>;
  return typeof detail === 'number' && Number.isInteger(detail) && detail > 0
    ? detail
    : undefined;
};

/**
 * The preset a topic carries, as its share code (`presetShareCode.ts`), and
 * its short link when the sharer's account made one (`sharedPresetLink.ts`).
 */
export interface ITopicPreset {
  name: string;
  code: string;
  link?: string;
  /**
   * The listener's preset it is, so the post it becomes is kept with it:
   * posting a preset is showing it in Community (`communityListing.ts`).
   */
  presetId?: string;
}

const CODE = /^FQP\d{1,3}\.[A-Za-z0-9_-]{8,4000}$/;

/** Only a link FluidEQ's server made: its page on fluideq.com, by id. */
const isOwnShortLink = (value: unknown): value is string =>
  typeof value === 'string' &&
  value.startsWith(SHARED_PRESET_PAGE) &&
  isSharedPresetId(value.slice(SHARED_PRESET_PAGE.length));

export const readTopicPreset = (value: unknown): ITopicPreset | undefined => {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  const { name, code, link, presetId } = value as Record<string, unknown>;
  if (
    typeof name !== 'string' ||
    name.trim() === '' ||
    typeof code !== 'string' ||
    !CODE.test(code)
  ) {
    return undefined;
  }
  return {
    name: name.trim(),
    code,
    ...(isOwnShortLink(link) ? { link } : {}),
    ...(typeof presetId === 'string' &&
    presetId.startsWith(USER_DSP_PRESET_PREFIX) &&
    presetId.length <= 100
      ? { presetId }
      : {}),
  };
};

/**
 * Where a topic picked for `picked` goes, among the boards this reader can
 * start one in: a Community board (Presets, Gaming presets), or the
 * stand-in while it does not exist yet on GitHub.
 * Anything else as `NewTopicForm` always chose it.
 */
export const boardForTopic = (
  picked: string | undefined,
  canStartIn: readonly string[],
): string | undefined => {
  if (
    picked !== undefined &&
    isCommunityBoard(picked) &&
    !canStartIn.includes(picked) &&
    canStartIn.includes(STAND_IN_BOARD)
  ) {
    return STAND_IN_BOARD;
  }
  return picked;
};

/**
 * The new topic as Share leaves it — the Presets board, the preset's name as
 * the title, the post's prompts and the preset attached — and the Forum
 * asked for. Written over any topic being started: a press on Share is a
 * choice to start this one, and `NewTopicForm` reads it again when it is
 * already open.
 */
export const startPresetTopic = (preset: ITopicPreset, body: string): void => {
  writeDraft(
    NEW_TOPIC_DRAFT,
    JSON.stringify({
      board: PRESETS_BOARD,
      title: preset.name,
      body,
      preset,
    }),
  );
  window.dispatchEvent(new Event(OPEN_FORUM_COMPOSE_EVENT));
};
