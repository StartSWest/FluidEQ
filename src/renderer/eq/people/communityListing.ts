/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { REPOSITORY_URL } from '../../../common/branding';
import type { IDspSettings, IEqSettings } from '../../../common/dsp/chain';
import type { IForumPerson } from '../../../common/forum/forumTypes';
import type { Translate } from '../../../common/i18n';
import { encodePresetShareCode } from '../../../common/presetShare/presetShareCode';
import { presetSound } from '../../../common/userPresetsFile';
import type { IDspCatalogEntry } from '../../dsp/dspPresetCatalog';
import {
  readUserDspPresets,
  rememberForumPost,
} from '../../dsp/userDspPresets';
import { PRESETS_BOARD, startPresetTopic } from '../../forum/presetTopic';
import { presetShareText } from '../ownPresets/share/presetShareText';
import { addPostedPreset, dropPostedPreset, peopleId } from './peoplePresets';

/**
 * One of the listener's presets in Community, or not (Ivan, 2026-11-30:
 * Community is the forum's Presets board, "free via github"): Show in
 * Community posts it there, Take out closes the post, Update writes the
 * preset's new sound into it. Never public without the listener's press.
 *
 * Posting goes under the listener's own GitHub sign-in, through the Forum's
 * own path. Signed out of GitHub, Show in Community opens the Forum on the
 * new topic with the preset attached — the Forum is where the sign-in is,
 * and the press that posts is theirs there. A preset that came from
 * somebody else's post is theirs to share: nothing here posts it again.
 *
 * Taken out, a post is closed, not deleted: shown again with the same
 * sound, it is reopened with its likes and comments; with a new sound, a
 * new post is made.
 */

export type TListOutcome =
  | 'listed'
  | 'unlisted'
  | 'updated'
  /** Signed out of GitHub: the Forum is open on the new topic. */
  | 'compose'
  | 'signed-out'
  | 'not-yours'
  | 'rate-limited'
  /** Community already lists a preset of this name (main's `presetNames.ts`). */
  | 'name-taken'
  | 'unconfigured'
  | 'offline';

const bridge = () => window.electron?.ipcRenderer;

const codeOf = (preset: IDspCatalogEntry): Promise<string> =>
  encodePresetShareCode(preset.name, preset.settings, preset.curve);

/** A post a member's preset is, as Community lists it before the file does. */
const listed = (
  post: number,
  title: string,
  author: string,
  preset: { name: string; settings: IDspSettings; curve?: IEqSettings },
) => ({
  id: peopleId(post),
  post,
  url: `${REPOSITORY_URL}/discussions/${post}`,
  name: preset.name,
  title,
  author,
  at: new Date().toISOString(),
  votes: 0,
  replies: 0,
  latest: [],
  featured: false,
  settings: preset.settings,
  ...(preset.curve ? { curve: preset.curve } : {}),
});

/**
 * A preset posted through the Forum's own new topic (its "Post on the
 * forum…" or Show in Community signed out): kept with its post, and listed
 * at once.
 */
export const keepPostedPreset = async ({
  presetId,
  code,
  post,
  title,
  author,
  preset,
}: {
  presetId: string;
  code: string;
  post: number;
  title: string;
  author: IForumPerson | null;
  preset: { name: string; settings: IDspSettings; curve?: IEqSettings };
}): Promise<void> => {
  await rememberForumPost(presetId, {
    post,
    own: true,
    sound: presetSound(code),
  });
  if (author) {
    addPostedPreset(listed(post, title, author.login, preset));
  }
};

/** A forum failure word, as this row says it. */
const outcomeOf = (failure: string): TListOutcome => {
  if (failure === 'signed_out') {
    return 'signed-out';
  }
  if (failure === 'forbidden') {
    return 'not-yours';
  }
  if (failure === 'rate_limited') {
    return 'rate-limited';
  }
  if (failure === 'name_taken') {
    return 'name-taken';
  }
  return failure === 'unconfigured' ? 'unconfigured' : 'offline';
};

/** Shows one of the listener's presets in Community: posted, or reopened. */
export const showInCommunity = async (
  preset: IDspCatalogEntry,
  t: Translate,
): Promise<TListOutcome> => {
  const forum = bridge();
  const kept = preset.forumPost;
  if (kept && !kept.own) {
    return 'not-yours';
  }
  if (!forum?.forumState || !forum.forumCreateTopic) {
    return 'offline';
  }
  const code = await codeOf(preset);
  const sound = presetSound(code);
  const auth = await forum.forumState();
  if (auth.status !== 'signed-in') {
    startPresetTopic(
      { name: preset.name, code, presetId: preset.id },
      t('presetShare.forum.template'),
    );
    return 'compose';
  }
  // Taken out with this very sound: the same post again, likes and all.
  if (kept?.out && kept.sound === sound && forum.forumSetPresetClosed) {
    const reopened = await forum.forumSetPresetClosed(kept.post, false);
    if (reopened.ok) {
      await rememberForumPost(preset.id, { post: kept.post, own: true, sound });
      return 'listed';
    }
    // Gone from the forum since, or no longer the listener's: a new post.
    if (reopened.failure !== 'not_found' && reopened.failure !== 'forbidden') {
      return outcomeOf(reopened.failure);
    }
  }
  const title = preset.name;
  const body = presetShareText(
    {
      name: preset.name,
      settings: preset.settings,
      ...(preset.curve ? { curve: preset.curve } : {}),
      code,
    },
    'markdown',
    t,
  );
  const created = await forum.forumCreateTopic({
    board: PRESETS_BOARD,
    title,
    body,
  });
  if (!created.ok) {
    return outcomeOf(created.failure);
  }
  await rememberForumPost(preset.id, { post: created.value, own: true, sound });
  addPostedPreset(listed(created.value, title, auth.viewer.login, preset));
  return 'listed';
};

/** Takes one of the listener's presets out of Community: its post closed. */
export const takeOutOfCommunity = async (
  preset: IDspCatalogEntry,
): Promise<TListOutcome> => {
  const kept = preset.forumPost;
  const close = bridge()?.forumSetPresetClosed;
  if (!kept?.own) {
    return 'not-yours';
  }
  if (!close) {
    return 'offline';
  }
  const answer = await close(kept.post, true);
  if (!answer.ok && answer.failure !== 'not_found') {
    return outcomeOf(answer.failure);
  }
  // A post already gone from the forum is out of Community as surely.
  await rememberForumPost(
    preset.id,
    answer.ok ? { ...kept, out: true } : undefined,
  );
  dropPostedPreset(kept.post);
  return 'unlisted';
};

/**
 * A post deleted from the forum (`deleteOwnPreset`): out of Community on
 * this window at once, and forgotten by every preset of the listener's that
 * went out as it, so Show in Community makes a new post rather than trying
 * to reopen one that is gone.
 */
export const forgetPresetPost = (post: number): void => {
  dropPostedPreset(post);
  readUserDspPresets()
    .filter((preset) => preset.forumPost?.post === post)
    .forEach((preset) => {
      rememberForumPost(preset.id, undefined).catch(() => undefined);
    });
};

/** Writes the preset's sound now into its post, the post's words kept. */
export const updateInCommunity = async (
  preset: IDspCatalogEntry,
): Promise<TListOutcome> => {
  const kept = preset.forumPost;
  const update = bridge()?.forumSetPresetCode;
  if (!kept?.own) {
    return 'not-yours';
  }
  if (!update) {
    return 'offline';
  }
  const code = await codeOf(preset);
  const answer = await update(kept.post, code);
  if (!answer.ok) {
    return outcomeOf(answer.failure);
  }
  await rememberForumPost(preset.id, { ...kept, sound: presetSound(code) });
  return 'updated';
};

/** Whether a preset's post still carries its sound, once that is known. */
export const soundChanged = async (
  preset: IDspCatalogEntry,
): Promise<boolean> => {
  const sound = preset.forumPost?.sound;
  return sound !== undefined && sound !== presetSound(await codeOf(preset));
};
