/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IAccountConfig } from '../common/accountConfig';
import {
  GAMING_CODE_MAX,
  GAMING_CODE_PREFIX,
  GAMING_CODE_VERSION,
} from '../common/gamingShare/gamingShareCode';
import {
  isSharedGamingId,
  sharedGamingPageUrl,
  type ISharedGamingRecord,
  type TShareGamingLinkOutcome,
  type TSharedGamingFetchOutcome,
} from '../common/gamingShare/sharedGamingLink';
import { withoutInvisible } from '../common/userPresetsFile';
import { headers, isCleanText, refusalOf, rpcUrl } from './sharedPresets';

/**
 * The server's side of short Gaming profile links (premium 0145): keeping a
 * Gaming share code under an id, and answering the code for an id. The
 * presets' two calls (`sharedPresets.ts`) against a table of their own.
 *
 * Sharing needs the member's own token, and the server decides who may
 * (signed in, not suspended, 30 an hour). Reading needs only the public key.
 * What comes back is a stranger's text: the id and the code are checked
 * against the shapes the database itself enforces before the window sees
 * them, and the code is then read by the strict decoder like a pasted one.
 * The row's name is never used: the profile's name is the code's own.
 */

/** A whole Gaming share code, as the server's own check has it (0145). */
const SHARE_CODE = new RegExp(
  `^${GAMING_CODE_PREFIX}${GAMING_CODE_VERSION}\\.[A-Za-z0-9_-]{8,${GAMING_CODE_MAX}}$`,
);

export const isGamingShareCode = (value: unknown): value is string =>
  typeof value === 'string' && SHARE_CODE.test(value);

export const shareGamingLink = async ({
  config,
  accessToken,
  name,
  code,
  fetchImpl = fetch,
}: {
  config: IAccountConfig;
  accessToken: string;
  name: string;
  code: string;
  fetchImpl?: typeof fetch;
}): Promise<TShareGamingLinkOutcome> => {
  try {
    const response = await fetchImpl(rpcUrl(config, 'share_gaming_profile'), {
      method: 'POST',
      headers: headers(config, accessToken),
      body: JSON.stringify({ p_name: name, p_code: code }),
    });
    const body: unknown = await response.json().catch(() => undefined);
    if (!response.ok) {
      return { ok: false, reason: refusalOf(body) };
    }
    if (!isSharedGamingId(body)) {
      return { ok: false, reason: 'offline' };
    }
    return { ok: true, id: body, url: sharedGamingPageUrl(body) };
  } catch {
    return { ok: false, reason: 'offline' };
  }
};

/** The row `shared_gaming_profile` answered, if every field is what it may be. */
export const readSharedGamingRow = (
  row: unknown,
  id: string,
): ISharedGamingRecord | undefined => {
  if (typeof row !== 'object' || row === null || Array.isArray(row)) {
    return undefined;
  }
  const fields = row as Record<string, unknown>;
  if (fields.id !== id || !isGamingShareCode(fields.code)) {
    return undefined;
  }
  // Who shared it is a display name somebody typed: it reaches "Shared by"
  // without the invisible characters that could make it read as another.
  const author = isCleanText(fields.author_name)
    ? withoutInvisible(fields.author_name)
    : '';
  return { id, code: fields.code, author: author === '' ? null : author };
};

export const fetchSharedGaming = async ({
  config,
  id,
  fetchImpl = fetch,
}: {
  config: IAccountConfig;
  id: string;
  fetchImpl?: typeof fetch;
}): Promise<TSharedGamingFetchOutcome> => {
  if (!isSharedGamingId(id)) {
    return { ok: false, problem: 'missing' };
  }
  try {
    const response = await fetchImpl(rpcUrl(config, 'shared_gaming_profile'), {
      method: 'POST',
      headers: headers(config, config.supabaseAnonKey),
      body: JSON.stringify({ p_id: id }),
    });
    if (!response.ok) {
      return { ok: false, problem: 'offline' };
    }
    const rows: unknown = await response.json();
    if (!Array.isArray(rows)) {
      return { ok: false, problem: 'offline' };
    }
    const profile = readSharedGamingRow(rows[0], id);
    return profile ? { ok: true, profile } : { ok: false, problem: 'missing' };
  } catch {
    return { ok: false, problem: 'offline' };
  }
};
