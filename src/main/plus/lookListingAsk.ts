/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  parseLookListing,
  type ILookListing,
  type TLookStoreFailure,
} from '../../common/lookStore';
import type { IGalleryAuth } from './galleryAccess';
import { rpc } from './galleryApi';
import { askSince, lookRowsOf, type IKeptRows } from './listingSince';

/**
 * The Store's list, asked of the server (`lookStore.ts` says when): only what
 * is new since the rows kept here, or all of it from a server that cannot say
 * what is new.
 */
export type TLooksListed =
  | {
      ok: true;
      listed: ILookListing[];
      /** The rows as they came, with their tags; none from the whole list. */
      rows?: IKeptRows;
    }
  | { ok: false; reason: TLookStoreFailure };

/** What is new since `kept`, or undefined when this server cannot say. */
export const askNewLooks = async (
  auth: IGalleryAuth,
  kept: IKeptRows | undefined,
): Promise<TLooksListed | undefined> => {
  const outcome = await askSince(
    (body) => rpc(auth, 'look_packs_since', body),
    kept,
    (held) => (held?.likes ? { p_likes: held.likes.tag } : {}),
  );
  if (outcome.ok) {
    // Read from every row, not from the new ones alone: this FluidEQ may read
    // what the one before it could not.
    return {
      ok: true,
      rows: outcome.kept,
      listed: parseLookListing(lookRowsOf(outcome.kept)),
    };
  }
  return outcome.reason === 'unknown'
    ? undefined
    : { ok: false, reason: outcome.reason };
};

export const askAllLooks = async (
  auth: IGalleryAuth,
): Promise<TLooksListed> => {
  let response: Response;
  try {
    response = await rpc(auth, 'look_packs', {});
  } catch {
    return { ok: false, reason: 'offline' };
  }
  if (response.status === 401) {
    return { ok: false, reason: 'signed-out' };
  }
  // A server from before 0156 has no such function: there are no looks to show.
  if (response.status === 404) {
    return { ok: false, reason: 'unavailable' };
  }
  if (!response.ok) {
    return { ok: false, reason: 'server' };
  }
  try {
    return { ok: true, listed: parseLookListing(await response.json()) };
  } catch {
    return { ok: false, reason: 'server' };
  }
};
