/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { withoutInvisible } from '../userPresetsFile';

/**
 * Ratings, reviews and reports for a shared preset (premium 0128), named by
 * its short link's id.
 *
 * Ivan, 2026-11-29: "allow users to report bad presets and make sure we can
 * rate them to have like a review rating system in fluid and it displays in
 * the site". One to five stars and up to 280 characters per account, never on
 * one's own preset; the average shows once three people have rated; a preset
 * or a review can be reported for one of four reasons, and three reports from
 * different accounts hide it until the admin looks.
 *
 * Shared by main (which asks the server and reads its answer as a stranger's
 * text), the preload's bridge and the window, so the three agree on what a
 * rating is. The server holds every rule again; what is checked here is only
 * what lets the window say "no" before a request goes out.
 */

export const PRESET_REPORT_REASONS = [
  'loud',
  'offensive',
  'copied',
  'spam',
] as const;
export type TPresetReportReason = (typeof PRESET_REPORT_REASONS)[number];

export const isPresetReportReason = (
  value: unknown,
): value is TPresetReportReason =>
  typeof value === 'string' &&
  (PRESET_REPORT_REASONS as readonly string[]).includes(value);

/** The longest review the server keeps (`shared_preset_ratings.words`). */
export const REVIEW_WORDS_MAX = 280;
/** How many reviews a rating asks for at most (`shared_preset_rating`). */
export const REVIEWS_MAX = 50;
/** How many ratings a preset needs before its average is shown. */
export const RATINGS_FOR_AVERAGE = 3;

export type TStars = 1 | 2 | 3 | 4 | 5;

export const isStars = (value: unknown): value is TStars =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value >= 1 &&
  value <= 5;

export interface IPresetReview {
  /** The review's own number: what a report names, never the rater. */
  id: number;
  stars: TStars;
  words: string;
  /** The rater's display name; null when they have none. */
  name: string | null;
  /** When it was written or last changed, as the server's ISO text. */
  at: string;
  /** The listener reported it already. */
  reported: boolean;
  /** The listener wrote it. */
  mine: boolean;
}

export interface IPresetRating {
  count: number;
  /** One decimal, or null under three ratings. */
  average: number | null;
  /** How many gave one star, two, … five. */
  stars: readonly [number, number, number, number, number];
  /** How many ratings carry words. */
  reviewCount: number;
  /** The newest reviews with words, newest first. */
  reviews: IPresetReview[];
  /** The listener's own rating, when signed in and rated. */
  mine: { stars: TStars; words: string | null; hidden: boolean } | null;
  /** The listener shared this preset: theirs, so not theirs to rate. */
  own: boolean;
  /** The listener reported the preset already. */
  reported: boolean;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;

/** A display name or review as the window may show it, or undefined. */
const cleanText = (value: unknown, max: number): string | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }
  const clean = withoutInvisible(value);
  return clean !== '' && Array.from(clean).length <= max ? clean : undefined;
};

/** The longest display name a profile holds. */
const NAME_MAX = 40;

const readReview = (value: unknown): IPresetReview | undefined => {
  if (!isRecord(value) || !isCount(value.id) || !isStars(value.stars)) {
    return undefined;
  }
  const words = cleanText(value.words, REVIEW_WORDS_MAX);
  if (
    !words ||
    typeof value.at !== 'string' ||
    Number.isNaN(Date.parse(value.at))
  ) {
    return undefined;
  }
  return {
    id: value.id,
    stars: value.stars,
    words,
    name: cleanText(value.name, NAME_MAX) ?? null,
    at: value.at,
    reported: value.reported === true,
    mine: value.mine === true,
  };
};

const readMine = (value: unknown): IPresetRating['mine'] | undefined => {
  if (value === null || value === undefined) {
    return null;
  }
  if (!isRecord(value) || !isStars(value.stars)) {
    return undefined;
  }
  return {
    stars: value.stars,
    words: cleanText(value.words, REVIEW_WORDS_MAX) ?? null,
    hidden: value.hidden === true,
  };
};

/**
 * `shared_preset_rating`'s answer, if every field is what it may be; anything
 * else reads as no answer at all, never as a partly trusted one.
 */
export const readPresetRating = (value: unknown): IPresetRating | undefined => {
  if (
    !isRecord(value) ||
    !isCount(value.count) ||
    !isCount(value.reviewCount)
  ) {
    return undefined;
  }
  const { average } = value;
  // PostgREST hands a numeric over as a number; anything outside 1-5, or an
  // average under three ratings, is not one the server would send.
  const averageOk =
    average === null ||
    (typeof average === 'number' &&
      average >= 1 &&
      average <= 5 &&
      value.count >= RATINGS_FOR_AVERAGE);
  const spread = value.stars;
  if (
    !averageOk ||
    !Array.isArray(spread) ||
    spread.length !== 5 ||
    !spread.every(isCount) ||
    !Array.isArray(value.reviews) ||
    value.reviews.length > REVIEWS_MAX
  ) {
    return undefined;
  }
  const reviews = value.reviews.map(readReview);
  const mine = readMine(value.mine);
  if (reviews.some((review) => review === undefined) || mine === undefined) {
    return undefined;
  }
  return {
    count: value.count,
    average: typeof average === 'number' ? average : null,
    stars: [spread[0], spread[1], spread[2], spread[3], spread[4]],
    reviewCount: value.reviewCount,
    reviews: reviews.filter((review): review is IPresetReview => !!review),
    mine,
    own: value.own === true,
    reported: value.reported === true,
  };
};

/**
 * An address in a review, written out or bare, as the server refuses one
 * (`shared_preset_review_words`): a review is not an advert. A full stop
 * between two words is not an address.
 */
const ADDRESS =
  /(?:https?|ftp):\/\/|www\.|\b[a-z0-9-]+\.(?:com|net|org|io|gg|ly|me|co|xyz|ru|info|app|dev|tv|link|shop|site|online|biz|store)\b/i;

/** Review words as the server will keep them: one line, nothing invisible. */
export const cleanReviewWords = (text: string): string =>
  withoutInvisible(text);

export type TReviewWordsProblem = 'too-long' | 'has-link';

/** Why the server would refuse these words, said before they are sent. */
export const reviewWordsProblem = (
  text: string,
): TReviewWordsProblem | undefined => {
  const clean = cleanReviewWords(text);
  if (Array.from(clean).length > REVIEW_WORDS_MAX) {
    return 'too-long';
  }
  return ADDRESS.test(clean) ? 'has-link' : undefined;
};

export type TPresetRatingFetch =
  | { ok: true; rating: IPresetRating }
  /**
   * `unavailable`: the server has no ratings at all yet (premium 0128 not
   * deployed), which the window answers by showing none.
   */
  | { ok: false; problem: 'missing' | 'offline' | 'unavailable' };

/** Why a rating, an unrating or a report was not taken. */
export type TPresetRatingRefusal =
  | 'signed-out'
  | 'suspended'
  | 'own'
  | 'taken-down'
  | 'rate-limited'
  | 'has-link'
  | 'too-long'
  | 'missing'
  | 'offline';

export type TPresetRatingAct =
  { ok: true } | { ok: false; reason: TPresetRatingRefusal };

/** A review number a report may name: a positive integer, as the server's identity. */
export const isReviewId = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

/** The calls the window makes of main (`main/ipc/sharedPresetRatings.ts`). */
export const SHARED_PRESET_RATING = 'shared-preset-rating';
export const RATE_SHARED_PRESET = 'rate-shared-preset';
export const UNRATE_SHARED_PRESET = 'unrate-shared-preset';
export const REPORT_SHARED_PRESET = 'report-shared-preset';
