/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IAccountConfig } from '../common/accountConfig';
import type {
  TPresetRatingAct,
  TPresetRatingRefusal,
  TPresetReportReason,
} from '../common/presetShare/presetRatings';

/**
 * The server's side of reporting a shared preset (premium 0128), through
 * PostgREST like the short links beside it (`sharedPresets.ts`).
 *
 * The only call of 0128's the app still makes: a preset's likes and reviews
 * are its forum post's since 2026-11-30, read from GitHub and nothing of
 * FluidEQ's. A report needs the member's token, and the server decides who
 * may.
 */

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** What 0128's report function raises, read from PostgREST's error body. */
const REFUSALS: ReadonlyArray<[string, TPresetRatingRefusal]> = [
  ['signed_out', 'signed-out'],
  ['suspended', 'suspended'],
  ['own_preset', 'own'],
  ['own_review', 'own'],
  ['taken_down', 'taken-down'],
  ['rate_limited', 'rate-limited'],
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
  accessToken: string;
}

const reportPreset = async (
  { config, fetchImpl = fetch, accessToken }: ICall,
  id: string,
  reason: TPresetReportReason,
  review: number | null,
): Promise<TPresetRatingAct> => {
  try {
    const response = await fetchImpl(
      new URL(
        '/rest/v1/rpc/report_shared_preset',
        config.supabaseUrl,
      ).toString(),
      {
        method: 'POST',
        headers: {
          apikey: config.supabaseAnonKey,
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ p_id: id, p_reason: reason, p_review: review }),
      },
    );
    if (response.ok) {
      return { ok: true };
    }
    const body: unknown = await response.json().catch(() => undefined);
    return { ok: false, reason: refusalOf(body) };
  } catch {
    return { ok: false, reason: 'offline' };
  }
};

export default reportPreset;
