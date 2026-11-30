/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IAccountConfig } from '../common/accountConfig';
import {
  COMMUNITY_PAGE,
  readCommunityPage,
  readFeaturedPresets,
  readPresetListing,
  type ICommunityQuery,
  type TCommunityFetch,
  type TFeaturedFetch,
  type TPresetListAct,
  type TPresetListingFetch,
} from '../common/presetShare/presetCommunity';
import type { TPresetRatingRefusal } from '../common/presetShare/presetRatings';

/**
 * The server's side of Featured and Community (premium 0135), through
 * PostgREST like the short links and ratings beside it.
 *
 * Reading either list needs only the public key: they are what anybody may
 * browse. Listing one's own preset, and asking whether it is listed, need
 * the member's token, and the server decides who may. What comes back is
 * read as a stranger's text (`readCommunityPage` and the rest): an answer of
 * any other shape is "offline", never a partly trusted one.
 */

interface ICall {
  config: IAccountConfig;
  fetchImpl?: typeof fetch;
}

const headers = (config: IAccountConfig, bearer: string) => ({
  apikey: config.supabaseAnonKey,
  Authorization: `Bearer ${bearer}`,
  'Content-Type': 'application/json',
  Accept: 'application/json',
});

const rpcUrl = (config: IAccountConfig, name: string) =>
  new URL(`/rest/v1/rpc/${name}`, config.supabaseUrl).toString();

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

type TRead<T> =
  { ok: true; body: T } | { ok: false; problem: 'offline' | 'unavailable' };

/** One call, its body read by `read`: 404 is 0135 not deployed yet. */
const call = async <T>(
  { config, fetchImpl = fetch }: ICall,
  bearer: string,
  name: string,
  args: Record<string, unknown>,
  read: (body: unknown) => T | undefined,
): Promise<TRead<T>> => {
  try {
    const response = await fetchImpl(rpcUrl(config, name), {
      method: 'POST',
      headers: headers(config, bearer),
      body: JSON.stringify(args),
    });
    // PostgREST answers 404 for a function it does not have: the server is
    // older than this app, which is no failure to report.
    if (response.status === 404) {
      return { ok: false, problem: 'unavailable' };
    }
    if (!response.ok) {
      return { ok: false, problem: 'offline' };
    }
    const body = read(await response.json());
    return body === undefined
      ? { ok: false, problem: 'offline' }
      : { ok: true, body };
  } catch {
    return { ok: false, problem: 'offline' };
  }
};

export const fetchFeaturedPresets = async (
  deps: ICall,
): Promise<TFeaturedFetch> => {
  const read = await call(
    deps,
    deps.config.supabaseAnonKey,
    'featured_shared_presets',
    {},
    readFeaturedPresets,
  );
  return read.ok ? { ok: true, presets: read.body } : read;
};

export const fetchCommunityPage = async (
  deps: ICall,
  query: ICommunityQuery,
): Promise<TCommunityFetch> => {
  const read = await call(
    deps,
    deps.config.supabaseAnonKey,
    'community_shared_presets',
    {
      p_sort: query.sort,
      p_query: query.query === '' ? null : query.query,
      p_limit: COMMUNITY_PAGE,
      p_offset: query.offset,
    },
    readCommunityPage,
  );
  return read.ok ? { ok: true, page: read.body } : read;
};

export const fetchPresetListing = async (
  deps: ICall & { accessToken: string },
  id: string,
): Promise<TPresetListingFetch> => {
  const read = await call(
    deps,
    deps.accessToken,
    'shared_preset_listing',
    { p_id: id },
    // `null` is an answer here (not the caller's preset), so it is wrapped
    // before `call` takes undefined to mean a malformed body.
    (body) => {
      const listing = readPresetListing(body);
      return listing === undefined ? undefined : { listing };
    },
  );
  return read.ok ? { ok: true, listing: read.body.listing } : read;
};

/** What 0135's `list_shared_preset` raises, read from PostgREST's error body. */
const REFUSALS: ReadonlyArray<[string, TPresetRatingRefusal]> = [
  ['signed_out', 'signed-out'],
  ['suspended', 'suspended'],
  ['taken_down', 'taken-down'],
  ['unknown_preset', 'missing'],
];

export const listPreset = async (
  { config, fetchImpl = fetch, accessToken }: ICall & { accessToken: string },
  id: string,
  listed: boolean,
): Promise<TPresetListAct> => {
  try {
    const response = await fetchImpl(rpcUrl(config, 'list_shared_preset'), {
      method: 'POST',
      headers: headers(config, accessToken),
      body: JSON.stringify({ p_id: id, p_listed: listed }),
    });
    if (response.status === 404) {
      return { ok: false, reason: 'unavailable' };
    }
    const body: unknown = await response.json().catch(() => undefined);
    if (response.ok) {
      return typeof body === 'boolean'
        ? { ok: true, listed: body }
        : { ok: false, reason: 'offline' };
    }
    const message =
      isRecord(body) && typeof body.message === 'string' ? body.message : '';
    return {
      ok: false,
      reason: REFUSALS.find(([word]) => message === word)?.[1] ?? 'offline',
    };
  } catch {
    return { ok: false, reason: 'offline' };
  }
};
