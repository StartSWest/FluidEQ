/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { ipcMain, type BrowserWindow } from 'electron';
import {
  isAccountConfigured,
  type IAccountConfig,
} from '../../common/accountConfig';
import { LOOK_PACK_ID, type ILookPack } from '../../common/lookPack';
import type {
  TLookBuyOutcome,
  TLookFetchOutcome,
  TLookStoreOutcome,
} from '../../common/lookStore';
import type { ILookStoreService } from '../plus/lookStore';

/**
 * The Store's looks for the window (premium 0156): the listing and the packs
 * the account has, a buy, and a Store picture. The window decides nothing:
 * a buy is the server's answer, and a pack is drawn only from a file signed
 * by FluidEQ (`plus/lookStore.ts`).
 */

const CHANNELS = [
  'look-store-get',
  'look-store-buy',
  'look-store-preview',
  'look-store-fetch',
  'look-store-bundled',
] as const;
const SHA12 = /^[0-9a-f]{12}$/;

export const registerLookStoreIpc = ({
  getMainWindow,
  config,
  looks,
  bundled,
  onIdentityChange,
}: {
  getMainWindow: () => BrowserWindow | null;
  config: IAccountConfig;
  looks: ILookStoreService;
  /** The looks that come with the app (`plus/bundledLooks.ts`), everybody's. */
  bundled: () => Promise<ILookPack[]>;
  onIdentityChange: (listener: () => void) => () => void;
}) => {
  const unavailable = { ok: false as const, reason: 'unavailable' as const };

  const send = () => {
    getMainWindow()?.webContents.send(
      'look-store-changed',
      looks.known() ?? null,
    );
  };
  const offChanges = looks.subscribe(send);
  // Another account, or none: the window forgets the last one's looks at once.
  const offIdentity = onIdentityChange(() => {
    send();
    if (isAccountConfigured(config)) {
      looks.refreshNow().catch(() => undefined);
    }
  });

  ipcMain.handle('look-store-get', (): Promise<TLookStoreOutcome> =>
    isAccountConfigured(config)
      ? looks.refreshNow()
      : Promise.resolve(unavailable),
  );

  // Asked once by each window; needs no account and no connection.
  ipcMain.handle('look-store-bundled', (): Promise<ILookPack[]> => bundled());

  ipcMain.handle(
    'look-store-buy',
    (_event, packId: unknown, price: unknown): Promise<TLookBuyOutcome> => {
      if (
        typeof packId !== 'string' ||
        !LOOK_PACK_ID.test(packId) ||
        typeof price !== 'number' ||
        !Number.isSafeInteger(price) ||
        price < 1 ||
        price > 100
      ) {
        return Promise.resolve({ ok: false, reason: 'unknown-pack' });
      }
      return isAccountConfigured(config)
        ? looks.buy(packId, price)
        : Promise.resolve(unavailable);
    },
  );

  ipcMain.handle(
    'look-store-fetch',
    (_event, packId: unknown): Promise<TLookFetchOutcome> => {
      if (typeof packId !== 'string' || !LOOK_PACK_ID.test(packId)) {
        return Promise.resolve({ ok: false, reason: 'not-theirs' });
      }
      return isAccountConfigured(config)
        ? looks.fetchPack(packId)
        : Promise.resolve({ ok: false, reason: 'signed-out' });
    },
  );

  ipcMain.handle(
    'look-store-preview',
    (_event, packId: unknown, sha12: unknown): Promise<string | null> => {
      if (
        typeof packId !== 'string' ||
        !LOOK_PACK_ID.test(packId) ||
        typeof sha12 !== 'string' ||
        !SHA12.test(sha12) ||
        !isAccountConfigured(config)
      ) {
        return Promise.resolve(null);
      }
      return looks.preview(packId, sha12).then((url) => url ?? null);
    },
  );

  return {
    dispose: () => {
      offChanges();
      offIdentity();
      CHANNELS.forEach((channel) => ipcMain.removeHandler(channel));
    },
  };
};
