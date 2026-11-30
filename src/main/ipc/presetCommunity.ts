/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { ipcMain } from 'electron';
import type { IAccountConfig } from '../../common/accountConfig';
import {
  COMMUNITY_SHARED_PRESETS,
  FEATURED_SHARED_PRESETS,
  LIST_SHARED_PRESET,
  SHARED_PRESET_LISTING,
  cleanCommunityQuery,
  type TCommunityFetch,
  type TFeaturedFetch,
  type TPresetListAct,
  type TPresetListingFetch,
} from '../../common/presetShare/presetCommunity';
import { isSharedPresetId } from '../../common/presetShare/sharedPresetLink';
import type { IAccountSession } from '../account/session';
import {
  fetchCommunityPage,
  fetchFeaturedPresets,
  fetchPresetListing,
  listPreset,
} from '../presetCommunity';

/**
 * Featured and Community over IPC (`main/presetCommunity.ts`): the two lists
 * anybody may browse, and a member's own preset listed or taken out.
 *
 * Nothing the window sends is trusted further than its shape: a sort is one
 * of three, a filter is cleaned and cut to what the server reads, an offset
 * is a whole number the server serves, an id is exactly an id. The token
 * never leaves main.
 */

export interface IPresetCommunityDeps {
  config: IAccountConfig;
  session: Pick<IAccountSession, 'state' | 'accessToken'>;
  logger?: { warn(message: string): void };
  fetchImpl?: typeof fetch;
}

const CHANNELS = [
  FEATURED_SHARED_PRESETS,
  COMMUNITY_SHARED_PRESETS,
  SHARED_PRESET_LISTING,
  LIST_SHARED_PRESET,
] as const;

const registerPresetCommunityIpc = ({
  config,
  session,
  logger,
  fetchImpl = fetch,
}: IPresetCommunityDeps): { dispose(): void } => {
  const token = async (): Promise<string | undefined> => {
    if (!session.state().identity) {
      return undefined;
    }
    try {
      return await session.accessToken();
    } catch {
      return undefined;
    }
  };

  ipcMain.handle(FEATURED_SHARED_PRESETS, (): Promise<TFeaturedFetch> =>
    fetchFeaturedPresets({ config, fetchImpl }),
  );

  ipcMain.handle(
    COMMUNITY_SHARED_PRESETS,
    async (
      _event,
      sort: unknown,
      query: unknown,
      offset: unknown,
    ): Promise<TCommunityFetch> => {
      const clean = cleanCommunityQuery(sort, query, offset);
      if (!clean) {
        return { ok: false, problem: 'offline' };
      }
      return fetchCommunityPage({ config, fetchImpl }, clean);
    },
  );

  ipcMain.handle(
    SHARED_PRESET_LISTING,
    async (_event, id: unknown): Promise<TPresetListingFetch> => {
      if (!isSharedPresetId(id)) {
        return { ok: true, listing: null };
      }
      const accessToken = await token();
      if (!accessToken) {
        return { ok: false, problem: 'signed-out' };
      }
      return fetchPresetListing({ config, fetchImpl, accessToken }, id);
    },
  );

  ipcMain.handle(
    LIST_SHARED_PRESET,
    async (_event, id: unknown, listed: unknown): Promise<TPresetListAct> => {
      if (!isSharedPresetId(id) || typeof listed !== 'boolean') {
        return { ok: false, reason: 'missing' };
      }
      const accessToken = await token();
      if (!accessToken) {
        return { ok: false, reason: 'signed-out' };
      }
      const outcome = await listPreset(
        { config, fetchImpl, accessToken },
        id,
        listed,
      );
      if (!outcome.ok && outcome.reason !== 'signed-out') {
        logger?.warn(
          `A shared preset could not be ${
            listed ? 'listed in' : 'taken out of'
          } Community: ${outcome.reason}`,
        );
      }
      return outcome;
    },
  );

  return {
    dispose: () => {
      CHANNELS.forEach((channel) => ipcMain.removeHandler(channel));
    },
  };
};

export default registerPresetCommunityIpc;
