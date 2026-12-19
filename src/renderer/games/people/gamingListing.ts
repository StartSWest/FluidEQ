/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { REPOSITORY_URL } from '../../../common/branding';
import type { IForumPerson } from '../../../common/forum/forumTypes';
import type {
  IGamingForumPost,
  IYoursGamingProfile,
} from '../../../common/gaming';
import { readGamingShareCode } from '../../../common/gamingShare/gamingShareCode';
import type { Translate } from '../../../common/i18n';
import { presetSound } from '../../../common/userPresetsFile';
import type { TListOutcome } from '../../eq/people/communityListing';
import { GAMING_BOARD, startGamingTopic } from '../../forum/gamingTopic';
import { readGamingProfiles } from '../../utils/gamingApi';
import {
  gamingProfileCode,
  markGamingProfile,
  type IGamingShareChoices,
} from '../../utils/gamingShareApi';
import { sayGamingProfilesChanged } from '../useGamingData';
import {
  addPostedGamingProfile,
  dropPostedGamingProfile,
  readGamingPeopleRecords,
} from './gamingPeople';
import gamingShareText from './gamingShareText';

/**
 * One of the listener's Gaming profiles in Community, or not, as presets are
 * (`communityListing.ts`): Show in Community posts it on the Gaming presets
 * board, Take out closes the post, Update writes the profile's new sound into
 * it. Never public without the listener's press, and always under their own
 * GitHub sign-in; signed out, the Forum opens on the new topic with the
 * profile attached, since the Forum is where the sign-in is.
 *
 * A profile taken from somebody's post (`people`) is theirs to share: none
 * of this posts it again.
 */

const bridge = () => window.electron?.ipcRenderer;

/** What a post of `profile` sends, as it last went out or as Share starts. */
export const choicesOf = (
  profile: IYoursGamingProfile,
  usedBy: readonly string[],
): IGamingShareChoices => {
  const kept = profile.forumPost;
  return {
    room: kept?.room !== false,
    headphone: kept?.headphone === true,
    madeFor: kept?.madeFor ?? (usedBy.length > 0 ? usedBy : [profile.from]),
  };
};

const postOf = (
  post: number,
  code: string,
  choices: IGamingShareChoices,
): IGamingForumPost => ({
  post,
  own: true,
  sound: presetSound(code),
  ...(choices.room ? {} : { room: false }),
  ...(choices.headphone ? { headphone: true } : {}),
  madeFor: [...choices.madeFor],
});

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

/** Whether the listener may post this one: theirs, not somebody's taken. */
export const canListGamingProfile = (profile: IYoursGamingProfile): boolean =>
  !profile.people && (!profile.forumPost || profile.forumPost.own);

export const isGamingProfileListed = (profile: IYoursGamingProfile): boolean =>
  profile.forumPost?.own === true && profile.forumPost.out !== true;

/** Listed at once, before the hourly file learns of it. */
const listNow = async (
  post: number,
  title: string,
  author: string,
  code: string,
): Promise<void> => {
  const [read] = await readGamingPeopleRecords([
    {
      post,
      url: `${REPOSITORY_URL}/discussions/${post}`,
      title,
      author,
      at: new Date().toISOString(),
      votes: 0,
      replies: 0,
      latest: [],
      featured: false,
      code,
    },
  ]);
  if (read) {
    addPostedGamingProfile(read);
  }
};

/**
 * A profile posted through the Forum's own new topic (Post on the forum…, or
 * Show in Community signed out): kept with its post, and listed at once.
 */
export const keepPostedGamingProfile = async ({
  profileId,
  code,
  choices,
  post,
  title,
  author,
}: {
  profileId: string;
  code: string;
  choices: IGamingShareChoices;
  post: number;
  title: string;
  author: IForumPerson | null;
}): Promise<void> => {
  await markGamingProfile(profileId, {
    forumPost: postOf(post, code, choices),
  });
  sayGamingProfilesChanged();
  if (author) {
    await listNow(post, title, author.login, code);
  }
};

/** Shows one of the listener's profiles in Community: posted, or reopened. */
export const showGamingInCommunity = async (
  profile: IYoursGamingProfile,
  choices: IGamingShareChoices,
  t: Translate,
): Promise<TListOutcome> => {
  const forum = bridge();
  const kept = profile.forumPost;
  if (!canListGamingProfile(profile)) {
    return 'not-yours';
  }
  if (!forum?.forumState || !forum.forumCreateTopic) {
    return 'offline';
  }
  const code = await gamingProfileCode(profile.id, choices);
  const auth = await forum.forumState();
  if (auth.status !== 'signed-in') {
    startGamingTopic(
      {
        profileId: profile.id,
        name: profile.name,
        madeFor: [...choices.madeFor],
        room: choices.room,
        headphone: choices.headphone,
      },
      t('gamingShare.forum.template'),
    );
    return 'compose';
  }
  // Taken out with this very sound: the same post again, likes and all.
  if (
    kept?.out &&
    kept.sound === presetSound(code) &&
    forum.forumSetPresetClosed
  ) {
    const reopened = await forum.forumSetPresetClosed(kept.post, false);
    if (reopened.ok) {
      await markGamingProfile(profile.id, {
        forumPost: { ...kept, out: undefined },
      });
      sayGamingProfilesChanged();
      return 'listed';
    }
    if (reopened.failure !== 'not_found' && reopened.failure !== 'forbidden') {
      return outcomeOf(reopened.failure);
    }
  }
  const read = await readGamingShareCode(code);
  if (!read.ok) {
    return 'offline';
  }
  const created = await forum.forumCreateTopic({
    board: GAMING_BOARD,
    title: profile.name,
    body: gamingShareText(read.profile, code, t),
  });
  if (!created.ok) {
    return outcomeOf(created.failure);
  }
  await markGamingProfile(profile.id, {
    forumPost: postOf(created.value, code, choices),
  });
  sayGamingProfilesChanged();
  await listNow(created.value, profile.name, auth.viewer.login, code);
  return 'listed';
};

/** Takes one of the listener's profiles out of Community: its post closed. */
export const takeGamingOutOfCommunity = async (
  profile: IYoursGamingProfile,
): Promise<TListOutcome> => {
  const kept = profile.forumPost;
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
  // A post already gone from the forum is out of Community as surely, and
  // forgotten, so Show makes a new one rather than reopen what is gone.
  await markGamingProfile(profile.id, {
    forumPost: answer.ok ? { ...kept, out: true } : null,
  });
  sayGamingProfilesChanged();
  dropPostedGamingProfile(kept.post);
  return 'unlisted';
};

/**
 * A post deleted from the forum (`deleteOwnPreset`), as presets forget theirs
 * (`forgetPresetPost`): out of the Lab's Community on this window at once —
 * the window keeps the feed it fetched for its life, so the card stayed after
 * the post was gone (Ivan, 2026-12-08: "after deleted it from the forums
 * still showing there") — and forgotten by the profile that went out as it,
 * so Show in Community makes a new post rather than reopen one that is gone.
 */
export const forgetGamingPost = async (post: number): Promise<void> => {
  dropPostedGamingProfile(post);
  const posted = (await readGamingProfiles()).filter(
    (profile) => profile.forumPost?.post === post,
  );
  await Promise.all(
    posted.map((profile) => markGamingProfile(profile.id, { forumPost: null })),
  );
  if (posted.length > 0) {
    sayGamingProfilesChanged();
  }
};

/** Writes the profile's sound now into its post, with the choices it went with. */
export const updateGamingInCommunity = async (
  profile: IYoursGamingProfile,
  usedBy: readonly string[],
): Promise<TListOutcome> => {
  const kept = profile.forumPost;
  const update = bridge()?.forumSetPresetCode;
  if (!kept?.own) {
    return 'not-yours';
  }
  if (!update) {
    return 'offline';
  }
  const choices = choicesOf(profile, usedBy);
  const code = await gamingProfileCode(profile.id, choices);
  const answer = await update(kept.post, code);
  if (!answer.ok) {
    return outcomeOf(answer.failure);
  }
  await markGamingProfile(profile.id, {
    forumPost: { ...kept, sound: presetSound(code) },
  });
  sayGamingProfilesChanged();
  return 'updated';
};

/** Whether a profile no longer sounds as its post does, under its choices. */
export const gamingSoundChanged = async (
  profile: IYoursGamingProfile,
  usedBy: readonly string[],
): Promise<boolean> => {
  const sound = profile.forumPost?.sound;
  if (sound === undefined || !isGamingProfileListed(profile)) {
    return false;
  }
  const code = await gamingProfileCode(profile.id, choicesOf(profile, usedBy));
  return sound !== presetSound(code);
};
