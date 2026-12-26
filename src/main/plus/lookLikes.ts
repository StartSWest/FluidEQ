/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { LOOK_PACK_ID } from '../../common/lookPack';
import { parseLookLikes, type ILookLikes } from '../../common/lookLikes';
import type { IGalleryAuth } from './galleryAccess';
import { rpc } from './galleryApi';

/**
 * The likes' two questions (premium 0216). Their counts come with the Store's
 * listing (`lookStore.ts`); which are this account's is asked beside it. A
 * server from before has neither: undefined, and no heart is drawn.
 */

/** The looks this account likes, or undefined when it could not be asked. */
export const fetchMyLookLikes = async (
  auth: IGalleryAuth,
): Promise<ReadonlySet<string> | undefined> => {
  try {
    const response = await rpc(auth, 'my_look_likes', {});
    const ids: unknown = response.ok ? await response.json() : undefined;
    return Array.isArray(ids)
      ? new Set(
          ids.filter(
            (id): id is string =>
              typeof id === 'string' && LOOK_PACK_ID.test(id),
          ),
        )
      : undefined;
  } catch {
    return undefined;
  }
};

/** Gives a like or takes it back; the server's count, or undefined when it did not take. */
export const sendLookLike = async (
  auth: IGalleryAuth,
  packId: string,
  liked: boolean,
): Promise<ILookLikes | undefined> => {
  try {
    const response = await rpc(auth, liked ? 'like_look' : 'unlike_look', {
      p_pack: packId,
    });
    return response.ok ? parseLookLikes(await response.json()) : undefined;
  } catch {
    return undefined;
  }
};
