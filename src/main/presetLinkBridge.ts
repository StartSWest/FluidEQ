/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { ipcRenderer } from 'electron';
import {
  PRESET_LINK_ARRIVED,
  PRESET_LINK_TAKE,
} from '../common/presetLinkChannels';
import {
  FETCH_SHARED_PRESET,
  SHARE_PRESET_LINK,
  isSharedPresetId,
  type TSharePresetLinkOutcome,
  type TSharedPresetFetchOutcome,
} from '../common/presetShare/sharedPresetLink';
import {
  FETCH_SHARED_GAMING,
  GAMING_LINK_ARRIVED,
  GAMING_LINK_TAKE,
  SHARE_GAMING_LINK,
  isSharedGamingId,
  type TShareGamingLinkOutcome,
  type TSharedGamingFetchOutcome,
} from '../common/gamingShare/sharedGamingLink';
import {
  REPORT_SHARED_PRESET,
  type TPresetRatingAct,
  type TPresetReportReason,
} from '../common/presetShare/presetRatings';

// A shared preset opened from fluideq.com (`presetLinks.ts`): the window asks
// for the id waiting when it starts, and again whenever main says one came.
// Short links themselves (`ipc/sharedPresetLinks.ts`): made for one of the
// listener's presets, and the preset a link names fetched by main.
export const presetLinkBridge = {
  takePresetLink: async (): Promise<string | undefined> => {
    const id: unknown = await ipcRenderer.invoke(PRESET_LINK_TAKE);
    return isSharedPresetId(id) ? id : undefined;
  },
  onPresetLink: (listener: () => void) => {
    const handler = () => listener();
    ipcRenderer.on(PRESET_LINK_ARRIVED, handler);
    return () => {
      ipcRenderer.removeListener(PRESET_LINK_ARRIVED, handler);
    };
  },
  sharePresetLink: (
    name: string,
    code: string,
  ): Promise<TSharePresetLinkOutcome> =>
    ipcRenderer.invoke(SHARE_PRESET_LINK, name, code),
  fetchSharedPreset: (id: string): Promise<TSharedPresetFetchOutcome> =>
    ipcRenderer.invoke(FETCH_SHARED_PRESET, id),
  // The same four for a shared Gaming profile (`fluideq.com/g/<id>`).
  takeGamingLink: async (): Promise<string | undefined> => {
    const id: unknown = await ipcRenderer.invoke(GAMING_LINK_TAKE);
    return isSharedGamingId(id) ? id : undefined;
  },
  onGamingLink: (listener: () => void) => {
    const handler = () => listener();
    ipcRenderer.on(GAMING_LINK_ARRIVED, handler);
    return () => {
      ipcRenderer.removeListener(GAMING_LINK_ARRIVED, handler);
    };
  },
  shareGamingLink: (
    name: string,
    code: string,
  ): Promise<TShareGamingLinkOutcome> =>
    ipcRenderer.invoke(SHARE_GAMING_LINK, name, code),
  fetchSharedGaming: (id: string): Promise<TSharedGamingFetchOutcome> =>
    ipcRenderer.invoke(FETCH_SHARED_GAMING, id),
  // A report on it (`ipc/sharedPresetRatings.ts`); its likes and reviews
  // are its forum post's.
  reportPreset: (
    id: string,
    reason: TPresetReportReason,
    review: number | null,
  ): Promise<TPresetRatingAct> =>
    ipcRenderer.invoke(REPORT_SHARED_PRESET, id, reason, review),
};
