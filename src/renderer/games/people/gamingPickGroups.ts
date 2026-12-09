/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { sortCommunity } from '../../../common/presetShare/presetCommunity';
import type { IGamingProfileEntry } from '../gamingCatalog';
import { searchFold } from '../gamingProfileFacts';
import { communityForGame, type IGamingPeopleProfile } from './gamingPeople';

/**
 * A game's profile picker in groups (frame 6 of the mockup Ivan approved on
 * 2026-12-03): For this game first — FluidEQ's own profile named for it —
 * then Yours, Community (the shared profiles made for this game first, each
 * part most 👍 first), Featured, and FluidEQ's ready-made ones by kind and by
 * title. A profile is in one group only, the first that claims it.
 */

export type TPickGroup =
  'forGame' | 'yours' | 'community' | 'featured' | IGamingProfileEntry['group'];

export interface IGamingPickEntry {
  id: string;
  name: string;
  hint: string;
  group: TPickGroup;
  /** A shared profile's 👍, drawn at the row's end. */
  votes?: number;
}

/**
 * The most shared profiles a picker lists in Community: the rest are on the
 * profiles page, which searches them all. Twelve fill the menu's height once.
 */
export const PICK_COMMUNITY_MAX = 12;

export const gamingPickEntries = ({
  gameName,
  entries,
  people,
  now,
  byline,
  isYoursPost,
}: {
  gameName: string;
  /** The Lab's own profiles, Yours first (`gamingProfileEntries`). */
  entries: readonly IGamingProfileEntry[];
  people: readonly IGamingPeopleProfile[];
  now: number;
  /** "by <author>" in the reader's language. */
  byline: (one: IGamingPeopleProfile) => string;
  /**
   * A post that is one of Yours already (`yoursOfPost`): listed under Yours
   * alone, never a second time as somebody's.
   */
  isYoursPost?: (post: number) => boolean;
}): IGamingPickEntry[] => {
  const others = isYoursPost
    ? people.filter((one) => !isYoursPost(one.post))
    : people;
  const wanted = searchFold(gameName.trim());
  const isForGame = (entry: IGamingProfileEntry) =>
    entry.group !== 'yours' &&
    wanted !== '' &&
    searchFold(entry.name) === wanted;
  const shared = (one: IGamingPeopleProfile, group: TPickGroup) => ({
    id: one.id,
    name: one.profile.name,
    hint: byline(one),
    group,
    votes: one.votes,
  });
  return [
    ...entries
      .filter(isForGame)
      .map((entry) => ({ ...entry, group: 'forGame' as const })),
    ...entries.filter((entry) => entry.group === 'yours'),
    ...communityForGame(others, gameName, now)
      .slice(0, PICK_COMMUNITY_MAX)
      .map((one) => shared(one, 'community')),
    ...sortCommunity(
      others.filter((one) => one.featured),
      'top',
      now,
    ).map((one) => shared(one, 'featured')),
    ...entries.filter((entry) => entry.group !== 'yours' && !isForGame(entry)),
  ];
};
