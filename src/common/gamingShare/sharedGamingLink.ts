/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TSharePresetLinkRefusal } from '../presetShare/sharedPresetLink';

/**
 * A shared Gaming profile's short link: `https://fluideq.com/g/<id>`, eight
 * letters and digits the server answers a Gaming share code for (premium
 * 0145, `shared_gaming_profiles`).
 *
 * The presets' short link again (`presetShare/sharedPresetLink.ts`), under a
 * letter of its own: a `/g/` id never answers a preset, nor a `/p/` id a
 * profile, because the two codes are different formats read by different
 * decoders. The link carries only the id; the app that opens one fetches the
 * code itself from FluidEQ's server and reads it with the strict decoder a
 * pasted code goes through (`readGamingShareCode`).
 *
 * Shared by main (which receives `fluideq://gaming/<id>` from the system and
 * fetches the code), the preload's bridge and the window, so the three agree
 * on what an id is.
 */

/** Exactly eight base62 characters, and nothing around them. */
export const SHARED_GAMING_ID = /^[0-9A-Za-z]{8}$/;

/** The address a page hands FluidEQ, whole: no host but `gaming`, no more path. */
export const SHARED_GAMING_APP_LINK = /^fluideq:\/\/gaming\/([0-9A-Za-z]{8})$/;

/** The page on fluideq.com that shows a shared Gaming profile. */
export const SHARED_GAMING_PAGE = 'https://fluideq.com/g/';

/**
 * A short link inside a text: the site's page in any language or the app's
 * own link, each ending at the id. The id must not run on into more letters
 * or digits, so `…/g/ABCDEFGHIJ` is no link at all rather than the first
 * eight of something else.
 */
const LINK_IN_TEXT =
  /(?:https?:\/\/(?:www\.)?fluideq\.com(?:\/[a-z]{2}(?:-[A-Za-z]{2,4})?)?\/g\/|fluideq:\/\/gaming\/)([0-9A-Za-z]{8})(?![0-9A-Za-z])/;

export const isSharedGamingId = (value: unknown): value is string =>
  typeof value === 'string' && SHARED_GAMING_ID.test(value);

export const sharedGamingPageUrl = (id: string): string =>
  `${SHARED_GAMING_PAGE}${id}`;

/** The id a whole `fluideq://gaming/<id>` address carries, if it is exactly one. */
export const sharedGamingIdOfAppLink = (value: string): string | undefined =>
  SHARED_GAMING_APP_LINK.exec(value)?.[1];

/** The first Gaming short link's id anywhere in `text`. */
export const findSharedGamingId = (text: string): string | undefined =>
  LINK_IN_TEXT.exec(text)?.[1];

/** A shared Gaming profile as the server answers it: the code still unread. */
export interface ISharedGamingRecord {
  id: string;
  code: string;
  /** The author's display name; null when they have none. */
  author: string | null;
}

/** Why a link could not be made: the server's reasons are the presets'. */
export type TShareGamingLinkOutcome =
  | { ok: true; id: string; url: string }
  | { ok: false; reason: TSharePresetLinkRefusal };

export type TSharedGamingFetchOutcome =
  | { ok: true; profile: ISharedGamingRecord }
  | { ok: false; problem: 'missing' | 'offline' };

/** The two calls the window makes of main (`main/ipc/sharedPresetLinks.ts`). */
export const SHARE_GAMING_LINK = 'share-gaming-link';
export const FETCH_SHARED_GAMING = 'fetch-shared-gaming';

/** A link arriving, and the window taking it (`main/presetLinks.ts`). */
export const GAMING_LINK_ARRIVED = 'gaming-link-arrived';
export const GAMING_LINK_TAKE = 'gaming-link-take';
