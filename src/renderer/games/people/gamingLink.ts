/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IYoursGamingProfile } from '../../../common/gaming';
import {
  readGamingShareCode,
  type TGamingCodeRead,
} from '../../../common/gamingShare/gamingShareCode';
import type { TSharePresetLinkRefusal } from '../../../common/presetShare/sharedPresetLink';
import { requestAccountPanel } from '../../account/accountPanel';
import {
  gamingProfileCode,
  type IGamingShareChoices,
} from '../../utils/gamingShareApi';

/**
 * A Gaming profile's short link (`https://fluideq.com/g/<id>`), the presets'
 * Copy share link for the Gaming Lab (`presetShareActions.ts`): the code is
 * made in main as a post's is, kept on FluidEQ's server under the account,
 * and the link that names it goes on the clipboard. The same profile asked
 * again, sounding the same, answers the same link.
 */

/** What Copy link's press came to, said where the press was. */
export type TCopyGamingLinkResult =
  'copied' | 'not-copied' | TSharePresetLinkRefusal;

/**
 * Signed out, the Account panel opens on the sign-in, because a link is kept
 * under somebody's account; nothing is copied.
 */
export const copyGamingLink = async (
  profile: IYoursGamingProfile,
  choices: IGamingShareChoices,
): Promise<TCopyGamingLinkResult> => {
  const share = window.electron?.ipcRenderer?.shareGamingLink;
  if (!share) {
    return 'offline';
  }
  const code = await gamingProfileCode(profile.id, choices);
  // Main answers signed-out from the session it holds, before any request.
  const outcome = await share(profile.name, code);
  if (!outcome.ok) {
    if (outcome.reason === 'signed-out') {
      requestAccountPanel('home');
    }
    return outcome.reason;
  }
  try {
    await navigator.clipboard.writeText(outcome.url);
  } catch {
    return 'not-copied';
  }
  return 'copied';
};

/** A link's profile, read; who shared it; and the code to keep it by. */
export type TGamingLinkRead =
  | (Extract<TGamingCodeRead, { ok: true }> & {
      code: string;
      author: string | null;
    })
  | { ok: false; problem: 'gone' | 'offline' | 'newer' | 'damaged' };

/**
 * The Gaming profile a short link names: fetched by main from FluidEQ's
 * server by id, never taken from the page that sent it, then read by the
 * strict decoder a pasted code goes through.
 */
export const readGamingLink = async (id: string): Promise<TGamingLinkRead> => {
  const fetch = window.electron?.ipcRenderer?.fetchSharedGaming;
  if (!fetch) {
    return { ok: false, problem: 'offline' };
  }
  const fetched = await fetch(id);
  if (!fetched.ok) {
    return {
      ok: false,
      problem: fetched.problem === 'missing' ? 'gone' : 'offline',
    };
  }
  const read = await readGamingShareCode(fetched.profile.code);
  if (!read.ok) {
    // The server keeps whole codes only: one with none in it is damaged.
    return {
      ok: false,
      problem: read.problem === 'newer' ? 'newer' : 'damaged',
    };
  }
  return {
    ...read,
    code: fetched.profile.code,
    author: fetched.profile.author,
  };
};
