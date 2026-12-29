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
import type {
  ILookDevice,
  ILookDrawingsStep,
  TLookDrawings,
} from '../../common/lookDevice';
import type { ILookLikes } from '../../common/lookLikes';
import { LOOK_PACK_ID, type ILookPack } from '../../common/lookPack';
import type {
  TLookBuyOutcome,
  TLookFetchOutcome,
  TLookStoreOutcome,
} from '../../common/lookStore';
import { readWornLooks } from '../../common/wornLooks';
import type { IDefaultLook } from '../plus/defaultLook';
import type { ILookPageStore } from '../plus/lookPageStore';
import type { ILookStoreService } from '../plus/lookStore';
import type { IWornLookReporter } from '../plus/wornLookReport';
import onWindowMessage from './windowMessages';

/**
 * The Store's looks for the window (premium 0156): the listing and the packs
 * the account has, a buy, a Store picture, and what the window wears, for
 * the server's record of it (premium 0179). The window decides nothing:
 * a buy is the server's answer, and a pack is drawn only from a file signed
 * by FluidEQ (`plus/lookStore.ts`).
 */

const CHANNELS = [
  'look-store-get',
  'look-store-buy',
  'look-store-like',
  'look-store-preview',
  'look-store-fetch',
  'look-store-kept',
  'look-store-bundled',
  'look-store-default-id',
  'look-store-devices',
  'look-store-device',
  'look-store-whole',
] as const;
const WORN_CHANNEL = 'worn-looks-report';
const SHA12 = /^[0-9a-f]{12}$/;
/**
 * More than a window can wear: a theme, a DSP skin, a graph's look, a wave, a
 * meter, and a knob and a slider in each of its two windows.
 */
const MAX_KEPT_ASKED = 16;
/** More than the Store will ever list; each is a look at a version (`lookKey`). */
const MAX_HAVE = 4096;

const textsOf = (value: unknown, most: number): string[] =>
  (Array.isArray(value) ? value.slice(0, most) : []).filter(
    (one: unknown): one is string => typeof one === 'string',
  );

export const registerLookStoreIpc = ({
  getMainWindow,
  config,
  looks,
  pages,
  everybodys,
  onIdentityChange,
  worn,
}: {
  getMainWindow: () => BrowserWindow | null;
  config: IAccountConfig;
  looks: ILookStoreService;
  /** The pages a theme draws whole (`plus/lookPageStore.ts`). */
  pages: ILookPageStore;
  /** The looks that are everybody's: the default theme and the app's own (`plus/defaultLook.ts`). */
  everybodys: Pick<IDefaultLook, 'id' | 'looks'>;
  onIdentityChange: (listener: () => void) => () => void;
  /** What the window wears, kept for FluidEQ's maker (premium 0179, `plus/wornLookReport.ts`). */
  worn: IWornLookReporter;
}) => {
  const unavailable = { ok: false as const, reason: 'unavailable' as const };

  // With the look that came and no other: the window has the rest.
  const send = (came?: ILookPack) => {
    const known = looks.known();
    getMainWindow()?.webContents.send(
      'look-store-changed',
      known ? { ...known, packs: came ? [came] : [] } : null,
    );
  };
  const offChanges = looks.subscribe(send);
  // Another account, or none: the window forgets the last one's looks at once.
  const offIdentity = onIdentityChange(() => {
    worn.forgetWindow();
    send();
    if (isAccountConfigured(config)) {
      looks.current().catch(() => undefined);
    }
  });

  ipcMain.handle(
    'look-store-get',
    (_event, have: unknown, isInStore: unknown): Promise<TLookStoreOutcome> =>
      isAccountConfigured(config)
        ? looks.current(textsOf(have, MAX_HAVE), isInStore === true)
        : Promise.resolve(unavailable),
  );

  // What a window was left wearing, asked before it draws anything: from the
  // files kept here alone, so it waits on no server and needs none.
  ipcMain.handle(
    'look-store-kept',
    async (_event, packIds: unknown): Promise<ILookPack[]> => {
      const packs = await Promise.all(
        textsOf(packIds, MAX_KEPT_ASKED)
          .filter((id) => LOOK_PACK_ID.test(id))
          .map((id) => looks.pack(id)),
      );
      return packs.filter((pack): pack is ILookPack => pack !== undefined);
    },
  );

  // Asked once by each window; needs no account and no connection.
  ipcMain.handle('look-store-bundled', (): Promise<ILookPack[]> =>
    everybodys.looks(),
  );
  ipcMain.handle(
    'look-store-default-id',
    (): string | null => everybodys.id() ?? null,
  );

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

  // The window is told the server's count, or nothing when it did not take.
  ipcMain.handle(
    'look-store-like',
    (
      _event,
      packId: unknown,
      liked: unknown,
    ): Promise<ILookLikes | undefined> =>
      typeof packId === 'string' &&
      LOOK_PACK_ID.test(packId) &&
      typeof liked === 'boolean' &&
      isAccountConfigured(config)
        ? looks.like(packId, liked)
        : Promise.resolve(undefined),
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

  // The pages a theme draws whole, for a look this account may wear. None of
  // them, and every page is FluidEQ's own.
  ipcMain.handle(
    'look-store-devices',
    (event, packId: unknown): Promise<string[]> =>
      typeof packId === 'string' && LOOK_PACK_ID.test(packId)
        ? pages.list(packId, () => event.sender.send('look-store-away', packId))
        : Promise.resolve([]),
  );
  // All of them, before the look is put on; how many are here, as they come.
  ipcMain.handle(
    'look-store-whole',
    (event, packId: unknown): Promise<TLookDrawings> =>
      typeof packId === 'string' && LOOK_PACK_ID.test(packId)
        ? pages.whole(packId, (done, all) => {
            const step: ILookDrawingsStep = { id: packId, done, all };
            event.sender.send('look-store-step', step);
          })
        : Promise.resolve('none'),
  );
  ipcMain.handle(
    'look-store-device',
    (_event, packId: unknown, page: unknown): Promise<ILookDevice | null> =>
      typeof packId === 'string' &&
      LOOK_PACK_ID.test(packId) &&
      typeof page === 'string'
        ? pages.read(packId, page)
        : Promise.resolve(null),
  );

  // Said, never asked: wearing a look waits on no answer from here.
  const offWorn = onWindowMessage(WORN_CHANNEL, (_event, value: unknown) => {
    const looks = readWornLooks(value);
    if (looks) {
      worn.report(looks).catch(() => undefined);
    }
  });

  return {
    dispose: () => {
      offChanges();
      offIdentity();
      offWorn();
      CHANNELS.forEach((channel) => ipcMain.removeHandler(channel));
    },
  };
};
