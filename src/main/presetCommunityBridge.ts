/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { ipcRenderer } from 'electron';
import {
  COMMUNITY_SHARED_PRESETS,
  FEATURED_SHARED_PRESETS,
  LIST_SHARED_PRESET,
  SHARED_PRESET_LISTING,
  type TCommunityFetch,
  type TCommunitySort,
  type TFeaturedFetch,
  type TPresetListAct,
  type TPresetListingFetch,
} from '../common/presetShare/presetCommunity';

// Featured and Community in the Preset tab (`ipc/presetCommunity.ts`): the
// two lists, and one of the member's own presets listed or taken out.
export const presetCommunityBridge = {
  fetchFeaturedPresets: (): Promise<TFeaturedFetch> =>
    ipcRenderer.invoke(FEATURED_SHARED_PRESETS),
  fetchCommunityPresets: (
    sort: TCommunitySort,
    query: string,
    offset: number,
  ): Promise<TCommunityFetch> =>
    ipcRenderer.invoke(COMMUNITY_SHARED_PRESETS, sort, query, offset),
  fetchPresetListing: (id: string): Promise<TPresetListingFetch> =>
    ipcRenderer.invoke(SHARED_PRESET_LISTING, id),
  listSharedPreset: (id: string, listed: boolean): Promise<TPresetListAct> =>
    ipcRenderer.invoke(LIST_SHARED_PRESET, id, listed),
};
