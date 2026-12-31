/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What a window was left wearing, answered from this computer alone
 * (`look-store-kept`): its first render waits for it, so it may wait on no
 * server. The Store itself is main's own (`plus/lookStore.ts`) over a record
 * as it is kept; the server here refuses to be asked.
 */

import { ipcMain } from 'electron';
import type { ILookPack } from '../../../common/lookPack';
import { registerLookStoreIpc } from '../../../main/ipc/lookStore';
import type { ILookStoreRecord } from '../../../main/plus/keptLooks';
import { createLookStore } from '../../../main/plus/lookStore';
import lookFilesInMemory from '../../utils/lookFilesInMemory';

jest.mock('electron', () => ({
  ipcMain: {
    handle: jest.fn(),
    on: jest.fn(),
    off: jest.fn(),
    removeHandler: jest.fn(),
    removeListener: jest.fn(),
  },
}));

const ME = '00000000-0000-4000-8000-000000000001';
const DAY = 24 * 60 * 60 * 1000;

const look = (id: string, owned: boolean) => ({
  id,
  kind: 'theme' as const,
  version: 1,
  price: 3,
  names: { en: id },
  previews: [],
  parts: [],
  owned,
  onSale: true,
  soldSince: Date.now() - 40 * DAY,
  plusFrom: Date.now() - DAY,
});
const file = (id: string) => ({
  version: 1,
  text: JSON.stringify({
    format: 'fluideq-look-pack',
    schema: 1,
    id,
    kind: 'theme',
    version: 1,
    names: { en: id },
    pictures: {},
    theme: { shade: 20 },
  }),
});

const RECORD: ILookStoreRecord = {
  userId: ME,
  listing: [
    look('bought', true),
    look('in-plus', false),
    look('no-file', true),
  ],
  files: { bought: file('bought'), 'in-plus': file('in-plus') },
};

const askServer = jest.fn(() => Promise.reject(new Error('no connection')));

/** Main's Store on that record, for somebody signed in or nobody, and the window's question. */
const ask = async (
  ids: unknown,
  {
    account = ME,
    plus = true,
  }: { account?: string | null; plus?: boolean } = {},
) => {
  jest.mocked(ipcMain.handle).mockClear();
  const config = {
    supabaseUrl: 'https://looks.test',
    supabaseAnonKey: 'anon',
    apiUrl: 'https://looks.test/functions/v1',
  };
  registerLookStoreIpc({
    getMainWindow: () => null,
    config,
    looks: createLookStore({
      appVersion: '3.2.0',
      config,
      session: {
        state: () =>
          ({ identity: account ? { id: account } : undefined }) as never,
        accessToken: askServer,
      },
      entitlement: {
        status: () => ({ state: plus ? 'active' : 'none' }) as never,
        subscribe: () => () => undefined,
      },
      store: {
        available: () => true,
        clear: () => undefined,
        read: () => RECORD,
        write: () => undefined,
      },
      files: lookFilesInMemory(),
      verify: () => undefined,
      media: askServer,
      fetchImpl: askServer,
    }),
    pages: {
      list: async () => [],
      whole: async () => 'none',
      read: async () => null,
    },
    everybodys: { id: () => undefined, looks: async () => [] },
    onIdentityChange: () => () => undefined,
    worn: {
      report: async () => undefined,
      forgetWindow: () => undefined,
    } as never,
  });
  const handler = jest
    .mocked(ipcMain.handle)
    .mock.calls.find(([channel]) => channel === 'look-store-kept')?.[1];
  const packs: ILookPack[] = await handler?.({} as never, ids);
  return packs.map(({ id }) => id);
};

beforeEach(() => askServer.mockClear());

it('is the looks asked for, read from their files, and no server is asked', async () => {
  expect(await ask(['bought', 'in-plus'])).toEqual(['bought', 'in-plus']);
  expect(await ask(['in-plus'])).toEqual(['in-plus']);
  expect(askServer).not.toHaveBeenCalled();
});

it('is only what this account may wear now, and has here', async () => {
  const all = ['bought', 'in-plus', 'no-file', 'never-listed'];
  expect(await ask(all)).toEqual(['bought', 'in-plus']);
  expect(await ask(all, { plus: false })).toEqual(['bought']);
  expect(await ask(all, { account: 'somebody-else' })).toEqual([]);
  expect(await ask(all, { account: null })).toEqual([]);
});

it('is nothing for a question that is not a list of looks', async () => {
  expect(await ask(undefined)).toEqual([]);
  expect(await ask('bought')).toEqual([]);
  expect(await ask([7, null, '../bought', 'bought'])).toEqual(['bought']);
});
