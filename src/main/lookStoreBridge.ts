/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { ipcRenderer, type IpcRendererEvent } from 'electron';
import type {
  ILookDevice,
  ILookDrawingsStep,
  TLookDrawings,
} from '../common/lookDevice';
import type { ILookLikes } from '../common/lookLikes';
import type { ILookPack } from '../common/lookPack';
import type {
  ILookStore,
  TLookBuyOutcome,
  TLookFetchOutcome,
  TLookStoreOutcome,
} from '../common/lookStore';
import type { TWornLooks } from '../common/wornLooks';

/** Told each time main says it, until let go. */
const heard =
  <T>(channel: string) =>
  (listener: (value: T) => void): (() => void) => {
    const handler = (_event: IpcRendererEvent, value: T) => listener(value);
    ipcRenderer.on(channel, handler);
    return () => {
      ipcRenderer.removeListener(channel, handler);
    };
  };

// The Store's looks (premium 0156): what is listed and owned, a buy, a picture.
export const lookStoreBridge = {
  /**
   * `have`: the packs the window holds already (`lookKey`), which do not
   * cross again. `isInStore`: the Store is on the screen, and is shown nothing
   * older than main lets it (`plus/lookStore.ts`).
   */
  getLookStore: (
    have: string[],
    isInStore: boolean,
  ): Promise<TLookStoreOutcome> =>
    ipcRenderer.invoke('look-store-get', have, isInStore),
  buyLookPack: (packId: string, price: number): Promise<TLookBuyOutcome> =>
    ipcRenderer.invoke('look-store-buy', packId, price),
  /** Likes a look or takes it back: the server's count, or undefined when it did not take. */
  likeLook: (packId: string, liked: boolean): Promise<ILookLikes | undefined> =>
    ipcRenderer.invoke('look-store-like', packId, liked),
  lookStorePreview: (packId: string, sha12: string): Promise<string | null> =>
    ipcRenderer.invoke('look-store-preview', packId, sha12),
  /** Those of these looks this account may wear and this computer has the file of. */
  getKeptLooks: (packIds: string[]): Promise<ILookPack[]> =>
    ipcRenderer.invoke('look-store-kept', packIds),
  /** The looks that come with the app, everybody's (`plus/bundledLooks.ts`). */
  getBundledLooks: (): Promise<ILookPack[]> =>
    ipcRenderer.invoke('look-store-bundled'),
  /** Which of them the default theme is, or null while it is the app's own (`plus/defaultLook.ts`). */
  getDefaultLookId: (): Promise<string | null> =>
    ipcRenderer.invoke('look-store-default-id'),
  /** Brings one look's file to this computer now (`plus/lookStore.ts`). */
  fetchLookPack: (packId: string): Promise<TLookFetchOutcome> =>
    ipcRenderer.invoke('look-store-fetch', packId),
  /** The pages a theme brings a device of its own for (`renderer/device/`). */
  getLookDevices: (packId: string): Promise<string[]> =>
    ipcRenderer.invoke('look-store-devices', packId),
  /** All a look draws with, brought here before it is put on (`lookDrawings.ts`). */
  bringLookDevices: (packId: string): Promise<TLookDrawings> =>
    ipcRenderer.invoke('look-store-whole', packId),
  onLookDevicesStep: heard<ILookDrawingsStep>('look-store-step'),
  /** A look being worn has to fetch what it draws with: by its id. */
  onLookDevicesAway: heard<string>('look-store-away'),
  /** One of them: its code and its pictures, or null where it has none. */
  readLookDevice: (
    packId: string,
    piece: string,
  ): Promise<ILookDevice | null> =>
    ipcRenderer.invoke('look-store-device', packId, piece),
  /**
   * What the window wears in each place, each time it changes; main tells
   * the server when it differs from what was last kept (`plus/wornLookReport.ts`).
   */
  reportWornLooks: (worn: TWornLooks): void =>
    ipcRenderer.send('worn-looks-report', worn),
  onLookStoreChanged: heard<ILookStore | null>('look-store-changed'),
};
