/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { withoutInvisible } from '../userPresetsFile';

/**
 * Featured and Community: presets people posted on the forum, to browse in
 * the Preset tab and the EQ's preset pickers.
 *
 * Ivan, 2026-11-30: "all community craps needs to be free via github". A
 * community preset is a post on the forum's Presets board (GitHub
 * Discussions) whose opening post carries a preset code; its 👍 count is its
 * likes and its comments its reviews; Featured are the posts Ivan labels
 * `featured` on GitHub. The repository's own workflow publishes them as
 * `presets.json` (`.github/scripts/presets-feed.cjs`) and main fetches that
 * one file. No server of FluidEQ's is asked for any of it.
 *
 * Shared by main (which reads the file as a stranger's text), the preload's
 * bridge and the window. Every entry carries its share code, which the
 * window reads with the strict decoder a pasted code goes through
 * (`readPresetShareCode`): nothing in the file is trusted as a preset until
 * that decoder has read it.
 */

export const COMMUNITY_SORTS = ['top', 'new', 'week'] as const;
export type TCommunitySort = (typeof COMMUNITY_SORTS)[number];

/** The label that makes a Presets post one of Ivan's picks. */
export const FEATURED_LABEL = 'featured';

/** Presets drawn at a time: one screen of tiles and a little more. */
export const COMMUNITY_PAGE = 30;

/** More posts than the file could sensibly hold is no file of ours. */
const PRESETS_MAX = 5000;
/** The newest comments an entry carries (`presets-feed.cjs`). */
const LATEST_MAX = 3;
/** The longest a comment's words may be: the workflow cuts at 280. */
const TEXT_MAX = 300;
/** The longest a post's title may be: the workflow cuts at 120. */
const TITLE_MAX = 120;
/** Labels read per post, as the workflow asks for them. */
const LABELS_MAX = 10;
/** More votes than GitHub has accounts is no answer. */
const COUNT_MAX = 100_000_000;
/** A preset code as the app writes it, in any format a newer app may. */
const SHARE_CODE = /^FQP\d{1,3}\.[A-Za-z0-9_-]{8,4000}$/;
/**
 * A Gaming profile's code (`gamingShareCode.ts`), on the Gaming presets
 * board's file (`gaming-presets.json`): the same records, another code.
 */
const GAMING_CODE = /^FQG\d{1,3}\.[A-Za-z0-9_-]{8,12000}$/;
/** A GitHub login, a bot's included; `ghost` is a deleted account. */
const LOGIN = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})(?:\[bot\])?$/;
/** Only a discussion on GitHub itself: the post Like and Review open. */
const POST_URL =
  /^https:\/\/github\.com\/[A-Za-z0-9-]+\/[A-Za-z0-9._-]+\/discussions\/\d+$/;
/** A week, for This week. */
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** One of the newest comments under a post: a review, in the notes. */
export interface IForumPresetComment {
  author: string;
  at: string;
  text: string;
}

/** One community preset as the file names it: its code still unread. */
export interface IForumPresetRecord {
  /** The discussion's number on GitHub. */
  post: number;
  title: string;
  url: string;
  /** The sharer's GitHub login. */
  author: string;
  /** When it was posted: ISO text. */
  at: string;
  /** Its 👍: the vote the Forum casts and GitHub's own pages count. */
  votes: number;
  /** Its comments. */
  replies: number;
  /** Labelled `featured`: one of Ivan's picks. */
  featured: boolean;
  code: string;
  latest: IForumPresetComment[];
}

export type TPresetFeedFetch =
  | { ok: true; presets: IForumPresetRecord[] }
  | { ok: false; problem: 'offline' };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isCount = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value >= 0 &&
  value <= COUNT_MAX;

const isTime = (value: unknown): value is string =>
  typeof value === 'string' &&
  value.length <= 40 &&
  !Number.isNaN(Date.parse(value));

/** A stranger's line of text, on one line, cut to `max` characters. */
const cleanText = (value: unknown, max: number): string | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }
  const clean = withoutInvisible(value);
  return Array.from(clean).length <= max ? clean : undefined;
};

const readComment = (value: unknown): IForumPresetComment | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const text = cleanText(value.text, TEXT_MAX);
  if (
    typeof value.author !== 'string' ||
    !LOGIN.test(value.author) ||
    !isTime(value.at) ||
    text === undefined ||
    text === ''
  ) {
    return undefined;
  }
  return { author: value.author, at: value.at, text };
};

/**
 * One entry of the file, if every field is what the workflow writes, or
 * undefined. A wrong entry is left out alone: a post is a stranger's, and
 * one odd post must not empty Community for everybody.
 */
export const readForumPreset = (
  value: unknown,
  codePattern: RegExp = SHARE_CODE,
): IForumPresetRecord | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const { post, url, author, code, labels, latest } = value;
  const title = cleanText(value.title, TITLE_MAX);
  if (
    typeof post !== 'number' ||
    !Number.isInteger(post) ||
    post <= 0 ||
    post > 1_000_000_000 ||
    title === undefined ||
    typeof url !== 'string' ||
    !POST_URL.test(url) ||
    !url.endsWith(`/discussions/${post}`) ||
    typeof author !== 'string' ||
    !LOGIN.test(author) ||
    !isTime(value.at) ||
    !isCount(value.votes) ||
    !isCount(value.replies) ||
    typeof code !== 'string' ||
    !codePattern.test(code) ||
    !Array.isArray(labels) ||
    labels.length > LABELS_MAX ||
    !Array.isArray(latest) ||
    latest.length > LATEST_MAX
  ) {
    return undefined;
  }
  const comments = latest.map(readComment);
  return {
    post,
    title,
    url,
    author,
    at: value.at,
    votes: value.votes,
    replies: value.replies,
    featured: labels.some(
      (label) =>
        typeof label === 'string' &&
        label.trim().toLowerCase() === FEATURED_LABEL,
    ),
    code,
    latest: comments.filter(
      (comment): comment is IForumPresetComment => !!comment,
    ),
  };
};

/**
 * `presets.json` read whole: its entries, each read alone, a post named
 * twice kept once. Undefined for a file that is not this file at all, which
 * main reports as offline.
 */
export const readPresetFeed = (
  value: unknown,
  codePattern: RegExp = SHARE_CODE,
): IForumPresetRecord[] | undefined => {
  if (
    !isRecord(value) ||
    !Array.isArray(value.presets) ||
    value.presets.length > PRESETS_MAX
  ) {
    return undefined;
  }
  const seen = new Set<number>();
  return value.presets
    .map((entry) => readForumPreset(entry, codePattern))
    .filter((preset): preset is IForumPresetRecord => {
      if (!preset || seen.has(preset.post)) {
        return false;
      }
      seen.add(preset.post);
      return true;
    });
};

/** What the orders read of a preset. */
interface ISortable {
  votes: number;
  at: string;
}

const newestFirst = (a: ISortable, b: ISortable) =>
  Date.parse(b.at) - Date.parse(a.at);

const mostVoted = (a: ISortable, b: ISortable) =>
  b.votes - a.votes || newestFirst(a, b);

/**
 * Community in one of its orders: Top is the most 👍 first, New the newest
 * first, This week the posts of the last seven days, most 👍 first. A tie
 * goes to the newer post. Never changes `presets`.
 */
export const sortCommunity = <T extends ISortable>(
  presets: readonly T[],
  sort: TCommunitySort,
  now: number,
): T[] => {
  if (sort === 'new') {
    return [...presets].sort(newestFirst);
  }
  const held =
    sort === 'week'
      ? presets.filter((preset) => now - Date.parse(preset.at) <= WEEK_MS)
      : [...presets];
  return held.sort(mostVoted);
};

/**
 * A search of the presets the window holds: every word typed found in the
 * preset's name, its post's title or its sharer, without case.
 */
export const matchesPeopleSearch = (
  preset: { name: string; title: string; author: string },
  query: string,
): boolean => {
  const words = query.toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const haystack =
    `${preset.name} ${preset.title} ${preset.author}`.toLocaleLowerCase();
  return words.every((word) => haystack.includes(word));
};

/** `gaming-presets.json` read whole, as `readPresetFeed` reads its file. */
export const readGamingFeed = (
  value: unknown,
): IForumPresetRecord[] | undefined => readPresetFeed(value, GAMING_CODE);

/** The call the window makes of main (`main/ipc/forum.ts`). */
export const FORUM_PRESET_FEED = 'forum-preset-feed';
/** The same for the Gaming presets board. */
export const FORUM_GAMING_FEED = 'forum-gaming-feed';
