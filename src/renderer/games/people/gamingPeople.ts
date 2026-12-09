/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';
import type { IYoursGamingProfile } from '../../../common/gaming';
import {
  readGamingShareCode,
  type ISharedGamingProfile,
} from '../../../common/gamingShare/gamingShareCode';
import {
  sortCommunity,
  type IForumPresetComment,
  type IForumPresetRecord,
} from '../../../common/presetShare/presetCommunity';
import { searchFold } from '../gamingProfileFacts';

/**
 * Featured and Community for the Gaming Lab, as the window holds them for its
 * life (Ivan, 2026-12-03): the forum's Gaming presets posts that carry a
 * profile's code (`gaming-presets.json`, published by the repository's own
 * workflow beside `presets.json`), fetched the first time the profiles page
 * or a game's picker asks, and kept — the presets' own store
 * (`peoplePresets.ts`) for the other board.
 *
 * Every entry's code is read with the strict decoder a pasted code goes
 * through (`readGamingShareCode`) before it becomes a card: an entry whose
 * code does not read is left out, and its name is the code's own, never the
 * post's title.
 */

/** The prefix a shared profile's id wears beside the Lab's own ids. */
export const GAMING_PEOPLE_PREFIX = 'people-game:';

export const gamingPeopleId = (post: number): string =>
  `${GAMING_PEOPLE_PREFIX}${post}`;

export const isGamingPeopleId = (id: string | undefined): id is string =>
  id?.startsWith(GAMING_PEOPLE_PREFIX) === true;

/** A shared Gaming profile read and ready to draw, try and add. */
export interface IGamingPeopleProfile {
  /** `people-game:<post>`, unique beside the Lab's profile ids. */
  id: string;
  /** Its discussion's number on GitHub. */
  post: number;
  url: string;
  /** The post's title, which a search also reads. */
  title: string;
  author: string;
  at: string;
  votes: number;
  replies: number;
  latest: readonly IForumPresetComment[];
  featured: boolean;
  /** The code as posted: what Try, Use and Add send main, which reads it again. */
  code: string;
  profile: ISharedGamingProfile;
}

export type TGamingPeopleState = 'idle' | 'loading' | 'ready' | 'offline';

export interface IGamingPeopleSnapshot {
  state: TGamingPeopleState;
  profiles: readonly IGamingPeopleProfile[];
}

let snapshot: IGamingPeopleSnapshot = { state: 'idle', profiles: [] };
const listeners = new Set<() => void>();

const publish = (next: IGamingPeopleSnapshot) => {
  snapshot = next;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useGamingPeople = (): IGamingPeopleSnapshot =>
  useSyncExternalStore(subscribe, () => snapshot);

export const findGamingPeople = (
  id: string,
): IGamingPeopleProfile | undefined =>
  snapshot.profiles.find((one) => one.id === id);

/** The records, each read by the strict decoder; those that do not read go. */
export const readGamingPeopleRecords = async (
  records: readonly IForumPresetRecord[],
): Promise<IGamingPeopleProfile[]> => {
  const read = await Promise.all(
    records.map(async (record): Promise<IGamingPeopleProfile | undefined> => {
      const code = await readGamingShareCode(record.code);
      return code.ok
        ? {
            id: gamingPeopleId(record.post),
            post: record.post,
            url: record.url,
            title: record.title,
            author: record.author,
            at: record.at,
            votes: record.votes,
            replies: record.replies,
            latest: record.latest,
            featured: record.featured,
            code: record.code,
            profile: code.profile,
          }
        : undefined;
    }),
  );
  return read.filter((one): one is IGamingPeopleProfile => !!one);
};

/** The file, asked for once; asked again only after it could not be had. */
export const ensureGamingPeople = async (): Promise<void> => {
  const ask = window.electron?.ipcRenderer?.forumGamingFeed;
  if (snapshot.state === 'loading' || snapshot.state === 'ready') {
    return;
  }
  if (!ask) {
    publish({ state: 'ready', profiles: [] });
    return;
  }
  publish({ ...snapshot, state: 'loading' });
  const answer = await ask().catch(() => undefined);
  if (!answer?.ok) {
    publish({ state: 'offline', profiles: [] });
    return;
  }
  publish({
    state: 'ready',
    profiles: await readGamingPeopleRecords(answer.presets),
  });
};

/** A profile the listener just posted, listed before the file learns of it. */
export const addPostedGamingProfile = (one: IGamingPeopleProfile): void => {
  if (snapshot.state !== 'ready') {
    return;
  }
  publish({
    ...snapshot,
    profiles: [one, ...snapshot.profiles.filter((p) => p.post !== one.post)],
  });
};

/** A post the listener took out of Community, gone from the lists at once. */
export const dropPostedGamingProfile = (post: number): void => {
  if (!snapshot.profiles.some((one) => one.post === post)) {
    return;
  }
  publish({
    ...snapshot,
    profiles: snapshot.profiles.filter((one) => one.post !== post),
  });
};

/** Back to the start, for tests. */
export const resetGamingPeople = (): void => {
  publish({ state: 'idle', profiles: [] });
};

/**
 * The profile in Yours a Community post already is: the one the listener
 * posted it from, or the one added from it. A post of the listener's own
 * came back from the feed as somebody's, and picking it started a trial with
 * "Nothing is kept until you use it" over a profile that was theirs all
 * along (Ivan, 2026-12-08: "if that preset is mine why needs to add to
 * yours"). A profile kept only for a game (`listed: false`) is not in Yours.
 */
export const yoursOfPost = (
  yours: readonly IYoursGamingProfile[],
  post: number,
): IYoursGamingProfile | undefined =>
  yours.find(
    (one) =>
      one.listed !== false &&
      (one.people?.post === post ||
        (one.forumPost?.own === true && one.forumPost.post === post)),
  );

/** Whether a shared profile says it was made for `game`, by name. */
export const isMadeFor = (one: IGamingPeopleProfile, game: string): boolean => {
  const wanted = searchFold(game.trim());
  return (
    wanted !== '' &&
    one.profile.madeFor.some((name) => searchFold(name) === wanted)
  );
};

/**
 * Community in a game's picker: the profiles made for that game first, each
 * part most 👍 first (Ivan accepted the mockup's order on 2026-12-03), and
 * none of the Featured, which have a group of their own above.
 */
export const communityForGame = (
  profiles: readonly IGamingPeopleProfile[],
  game: string,
  now: number,
): IGamingPeopleProfile[] => {
  const top = sortCommunity(
    profiles.filter((one) => !one.featured),
    'top',
    now,
  );
  return [
    ...top.filter((one) => isMadeFor(one, game)),
    ...top.filter((one) => !isMadeFor(one, game)),
  ];
};
