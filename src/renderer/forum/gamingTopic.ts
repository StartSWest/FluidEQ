/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { FORUM_GAMING_PRESETS_BOARD } from '../../common/forum/forumTypes';
import { cleanMadeFor } from '../../common/gamingShare/gamingShareCode';
import { NEW_TOPIC_DRAFT, writeDraft } from './forumDrafts';
import { OPEN_FORUM_COMPOSE_EVENT } from './presetTopic';

/**
 * A topic about one of the listener's Gaming profiles, started from its
 * Share menu (Ivan approved the mockup on 2026-12-03): the Gaming presets
 * board, locked while the profile is attached, the games it was made for and
 * the poster's two choices. The code is never kept in the draft: it is asked
 * of main again whenever a choice changes, because main is where the
 * profile's whole sound — the correction included — is.
 */
export const GAMING_BOARD = FORUM_GAMING_PRESETS_BOARD;

export interface ITopicGaming {
  /** The listener's own profile's id (`IYoursGamingProfile.id`). */
  profileId: string;
  name: string;
  madeFor: string[];
  /** Send the Room as the profile has it; off sends it switched off. */
  room: boolean;
  /** Send the poster's headphone correction; off by default. */
  headphone: boolean;
}

/** Main's own profile ids: a uuid, as `gameSound.ts` makes them. */
const PROFILE_ID = /^[a-f0-9-]{8,64}$/;

export const readTopicGaming = (value: unknown): ITopicGaming | undefined => {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  const { profileId, name, madeFor, room, headphone } = value as Record<
    string,
    unknown
  >;
  if (
    typeof profileId !== 'string' ||
    !PROFILE_ID.test(profileId) ||
    typeof name !== 'string' ||
    name.trim() === ''
  ) {
    return undefined;
  }
  return {
    profileId,
    name: name.trim().slice(0, 120),
    madeFor: Array.isArray(madeFor) ? cleanMadeFor(madeFor) : [],
    room: room !== false,
    headphone: headphone === true,
  };
};

/**
 * The new topic as the Share menu leaves it — the Gaming presets board, the
 * profile's name as the title, the post's prompts and the profile attached —
 * and the Forum asked for, over any topic being started, as presets do.
 */
export const startGamingTopic = (gaming: ITopicGaming, body: string): void => {
  writeDraft(
    NEW_TOPIC_DRAFT,
    JSON.stringify({ board: GAMING_BOARD, title: gaming.name, body, gaming }),
  );
  window.dispatchEvent(new Event(OPEN_FORUM_COMPOSE_EVENT));
};
