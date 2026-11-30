/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IAccountConfig } from '../common/accountConfig';
import {
  REVIEWS_MAX,
  readPresetRating,
  type TPresetRatingAct,
  type TPresetRatingFetch,
  type TPresetRatingRefusal,
  type TPresetReportReason,
  type TStars,
} from '../common/presetShare/presetRatings';

/**
 * The server's side of shared preset ratings (premium 0128), through
 * PostgREST like the short links beside it (`sharedPresets.ts`).
 *
 * Reading a rating needs only the public key, as reading a preset does; with
 * the member's token it also answers their own rating and what they
 * reported. Rating, unrating and reporting need the token, and the server
 * decides who may. What comes back is read as a stranger's text
 * (`readPresetRating`): an answer of any other shape is "offline", never a
 * partly trusted one.
 */

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const headers = (config: IAccountConfig, bearer: string) => ({
  apikey: config.supabaseAnonKey,
  Authorization: `Bearer ${bearer}`,
  'Content-Type': 'application/json',
  Accept: 'application/json',
});

const rpcUrl = (config: IAccountConfig, name: string) =>
  new URL(`/rest/v1/rpc/${name}`, config.supabaseUrl).toString();

/** What 0128's functions raise, read from PostgREST's error body. */
const REFUSALS: ReadonlyArray<[string, TPresetRatingRefusal]> = [
  ['signed_out', 'signed-out'],
  ['suspended', 'suspended'],
  ['own_preset', 'own'],
  ['own_review', 'own'],
  ['taken_down', 'taken-down'],
  ['rate_limited', 'rate-limited'],
  ['has_link', 'has-link'],
  ['too_long', 'too-long'],
  ['unknown_preset', 'missing'],
  ['unknown_review', 'missing'],
];

const refusalOf = (body: unknown): TPresetRatingRefusal => {
  const message =
    isRecord(body) && typeof body.message === 'string' ? body.message : '';
  return REFUSALS.find(([word]) => message === word)?.[1] ?? 'offline';
};

interface ICall {
  config: IAccountConfig;
  fetchImpl?: typeof fetch;
}

export const fetchPresetRating = async ({
  config,
  id,
  reviews,
  accessToken,
  fetchImpl = fetch,
}: ICall & {
  id: string;
  reviews: number;
  /** The member's token, for their own rating; the public key without one. */
  accessToken?: string;
}): Promise<TPresetRatingFetch> => {
  try {
    const response = await fetchImpl(rpcUrl(config, 'shared_preset_rating'), {
      method: 'POST',
      headers: headers(config, accessToken ?? config.supabaseAnonKey),
      body: JSON.stringify({
        p_id: id,
        p_reviews: Math.min(Math.max(Math.trunc(reviews), 0), REVIEWS_MAX),
      }),
    });
    // PostgREST answers 404 for a function it does not have: 0128 is not on
    // this server yet, which is no failure to report.
    if (response.status === 404) {
      return { ok: false, problem: 'unavailable' };
    }
    if (!response.ok) {
      return { ok: false, problem: 'offline' };
    }
    const body: unknown = await response.json();
    // A preset taken back, taken down, hidden by reports or whose author is
    // suspended answers null: there is nothing left to rate.
    if (body === null) {
      return { ok: false, problem: 'missing' };
    }
    const rating = readPresetRating(body);
    return rating ? { ok: true, rating } : { ok: false, problem: 'offline' };
  } catch {
    return { ok: false, problem: 'offline' };
  }
};

const act = async (
  { config, fetchImpl = fetch }: ICall,
  accessToken: string,
  name: string,
  args: Record<string, unknown>,
): Promise<TPresetRatingAct> => {
  try {
    const response = await fetchImpl(rpcUrl(config, name), {
      method: 'POST',
      headers: headers(config, accessToken),
      body: JSON.stringify(args),
    });
    if (response.ok) {
      return { ok: true };
    }
    const body: unknown = await response.json().catch(() => undefined);
    return { ok: false, reason: refusalOf(body) };
  } catch {
    return { ok: false, reason: 'offline' };
  }
};

export const ratePreset = (
  call: ICall & { accessToken: string },
  id: string,
  stars: TStars,
  words: string | null,
): Promise<TPresetRatingAct> =>
  act(call, call.accessToken, 'rate_shared_preset', {
    p_id: id,
    p_stars: stars,
    p_words: words,
  });

export const unratePreset = (
  call: ICall & { accessToken: string },
  id: string,
): Promise<TPresetRatingAct> =>
  act(call, call.accessToken, 'unrate_shared_preset', { p_id: id });

export const reportPreset = (
  call: ICall & { accessToken: string },
  id: string,
  reason: TPresetReportReason,
  review: number | null,
): Promise<TPresetRatingAct> =>
  act(call, call.accessToken, 'report_shared_preset', {
    p_id: id,
    p_reason: reason,
    p_review: review,
  });
