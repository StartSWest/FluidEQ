/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { withoutInvisible } from '../userPresetsFile';
import { isSharedPresetId } from './sharedPresetLink';
import type { TPresetRatingRefusal } from './presetRatings';

/**
 * Featured and Community: shared presets to browse in the Preset tab and the
 * EQ's preset picker (premium 0135).
 *
 * Ivan, 2026-11-30, picked "A": two groups under "From people". Featured are
 * his picks, made from the admin without an app update; Community is
 * members' shared presets that their authors listed, most liked first, newest
 * first, or this week's. A like is a rating of four or five stars (0128).
 *
 * Shared by main (which asks the server and reads its answer as a stranger's
 * text), the preload's bridge and the window. Every entry carries its share
 * code, which the window reads with the strict decoder a pasted code goes
 * through (`readPresetShareCode`): nothing in a listing is ever trusted as a
 * preset until that decoder has read it.
 */

export const COMMUNITY_SORTS = ['top', 'new', 'week'] as const;
export type TCommunitySort = (typeof COMMUNITY_SORTS)[number];

export const isCommunitySort = (value: unknown): value is TCommunitySort =>
  typeof value === 'string' &&
  (COMMUNITY_SORTS as readonly string[]).includes(value);

/** Presets asked for at a time: one screen of tiles and a little more. */
export const COMMUNITY_PAGE = 30;
/** The most the server answers in one page (`community_shared_presets`). */
export const COMMUNITY_PAGE_MAX = 60;
/** The deepest page the server serves. */
export const COMMUNITY_OFFSET_MAX = 10000;
/** The longest name filter the server reads. */
export const COMMUNITY_QUERY_MAX = 40;
/** The most picks a Featured answer may hold before it reads as no answer. */
const FEATURED_MAX = 200;
/** The longest a name or a display name may be (`shared_presets`, `profiles`). */
const NAME_MAX = 40;
/** The shape of a share code, as the server and `presetLinks` check it. */
const SHARE_CODE = /^FQP1\.[A-Za-z0-9_-]{8,4000}$/;
/** More likes than any account count could give is no answer. */
const LIKES_MAX = 100_000_000;

/** One shared preset as a listing names it: its code still unread. */
export interface IPeoplePresetRecord {
  /** The short link's id. */
  id: string;
  name: string;
  code: string;
  /** The author's display name; null when they have none. */
  author: string | null;
  /** When it was listed, or shared for a pick never listed: ISO text. */
  at: string;
  /** Ratings of four or five stars. */
  likes: number;
  /** One of the admin's picks. */
  featured: boolean;
}

export interface ICommunityPage {
  /** How many presets the sort and filter hold in all. */
  total: number;
  presets: IPeoplePresetRecord[];
}

/** Why a listing came back empty-handed. `unavailable`: 0135 not deployed. */
export type TPeopleProblem = 'offline' | 'unavailable';

export type TFeaturedFetch =
  | { ok: true; presets: IPeoplePresetRecord[] }
  | { ok: false; problem: TPeopleProblem };

export type TCommunityFetch =
  { ok: true; page: ICommunityPage } | { ok: false; problem: TPeopleProblem };

/** What a Community page is asked for with. */
export interface ICommunityQuery {
  sort: TCommunitySort;
  /** A name filter, or '' for none. */
  query: string;
  offset: number;
}

/** The author's own view of a preset they shared. */
export interface IPresetListing {
  /** In Community now: listed, and nothing has hidden it. */
  listed: boolean;
  featured: boolean;
  /** Not taken down or hidden by reports. */
  visible: boolean;
}

export type TPresetListingFetch =
  | { ok: true; listing: IPresetListing | null }
  | { ok: false; problem: TPeopleProblem | 'signed-out' };

export type TPresetListAct =
  | { ok: true; listed: boolean }
  | { ok: false; reason: TPresetRatingRefusal | 'unavailable' };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isCount = (value: unknown, max: number): value is number =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value >= 0 &&
  value <= max;

/** A name or display name as the window may show it, or undefined. */
const cleanName = (value: unknown): string | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }
  const clean = withoutInvisible(value);
  return clean !== '' && Array.from(clean).length <= NAME_MAX
    ? clean
    : undefined;
};

/**
 * One entry of a listing, if every field is what the server may send. The
 * author is optional (a profile with no name); anything else wrong drops the
 * whole answer, never a part of it, so a server answering garbage shows
 * nothing rather than half of a list.
 */
export const readPeoplePreset = (
  value: unknown,
): IPeoplePresetRecord | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const { id, code, at, likes } = value;
  const name = cleanName(value.name);
  if (
    !isSharedPresetId(id) ||
    name === undefined ||
    typeof code !== 'string' ||
    !SHARE_CODE.test(code) ||
    typeof at !== 'string' ||
    Number.isNaN(Date.parse(at)) ||
    !isCount(likes, LIKES_MAX) ||
    typeof value.featured !== 'boolean'
  ) {
    return undefined;
  }
  return {
    id,
    name,
    code,
    author: cleanName(value.author) ?? null,
    at,
    likes,
    featured: value.featured,
  };
};

const readAll = (
  values: unknown,
  max: number,
): IPeoplePresetRecord[] | undefined => {
  if (!Array.isArray(values) || values.length > max) {
    return undefined;
  }
  const presets = values.map(readPeoplePreset);
  return presets.every((preset) => preset !== undefined)
    ? presets.filter((preset): preset is IPeoplePresetRecord => !!preset)
    : undefined;
};

/** `featured_shared_presets`' answer, or undefined. */
export const readFeaturedPresets = (
  value: unknown,
): IPeoplePresetRecord[] | undefined => readAll(value, FEATURED_MAX);

/** `community_shared_presets`' answer, or undefined. */
export const readCommunityPage = (
  value: unknown,
): ICommunityPage | undefined => {
  if (!isRecord(value) || !isCount(value.total, Number.MAX_SAFE_INTEGER)) {
    return undefined;
  }
  const presets = readAll(value.presets, COMMUNITY_PAGE_MAX);
  return presets && presets.length <= value.total
    ? { total: value.total, presets }
    : undefined;
};

/** `shared_preset_listing`'s answer: null for a preset not the caller's. */
export const readPresetListing = (
  value: unknown,
): IPresetListing | null | undefined => {
  if (value === null) {
    return null;
  }
  if (
    !isRecord(value) ||
    typeof value.listed !== 'boolean' ||
    typeof value.featured !== 'boolean' ||
    typeof value.visible !== 'boolean'
  ) {
    return undefined;
  }
  return {
    listed: value.listed,
    featured: value.featured,
    visible: value.visible,
  };
};

/** A Community query as main will send it: every part clamped. */
export const cleanCommunityQuery = (
  sort: unknown,
  query: unknown,
  offset: unknown,
): ICommunityQuery | undefined => {
  if (!isCommunitySort(sort)) {
    return undefined;
  }
  const text =
    typeof query === 'string'
      ? Array.from(withoutInvisible(query).trim())
          .slice(0, COMMUNITY_QUERY_MAX)
          .join('')
      : '';
  const from =
    typeof offset === 'number' && Number.isInteger(offset) && offset > 0
      ? Math.min(offset, COMMUNITY_OFFSET_MAX)
      : 0;
  return { sort, query: text, offset: from };
};

/** The calls the window makes of main (`main/ipc/presetCommunity.ts`). */
export const FEATURED_SHARED_PRESETS = 'featured-shared-presets';
export const COMMUNITY_SHARED_PRESETS = 'community-shared-presets';
export const SHARED_PRESET_LISTING = 'shared-preset-listing';
export const LIST_SHARED_PRESET = 'list-shared-preset';
