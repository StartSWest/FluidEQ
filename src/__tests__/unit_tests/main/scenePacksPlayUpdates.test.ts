/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * FluidEQ's own scenes while the gallery's catalog is held (Ivan, 2026-11-30):
 * nothing is swept at a come-back — not even the list of versions is asked —
 * a scene handed out to be drawn says so, so its newer version can be fetched
 * then, and a publisher's own just-published scene still arrives at once.
 */

jest.mock('../../../main/plus/sceneMediaApi', () => ({
  ...jest.requireActual('../../../main/plus/sceneMediaApi'),
  fetchSceneMedia: jest.fn(async () => ({ kind: 'fallback' })),
}));
/* eslint-disable import/first -- the mocks go before the imports */
import fs from 'fs';
import os from 'os';
import path from 'path';

const handlers = new Map<string, (...args: unknown[]) => unknown>();
jest.mock('electron', () => ({
  safeStorage: jest.requireActual('../../utils/sceneStorageCipher')
    .sceneStorageCipher,
  ipcMain: {
    handle: (channel: string, fn: (...args: unknown[]) => unknown) =>
      handlers.set(channel, fn),
    removeHandler: (channel: string) => handlers.delete(channel),
  },
}));

import {
  registerScenePacksIpc,
  type IScenePacksIpcDeps,
} from '../../../main/ipc/scenePacks';
import { fakeResponse } from '../../utils/memberSceneFixtures';
/* eslint-enable import/first */

const envelope = {
  schema: 1,
  keyId: 'test',
  algorithm: 'ed25519',
  payload: 'e30=',
  signature: 'e30=',
};
const installed = (id: string, version: number) => ({
  id,
  version,
  names: { en: id },
  fallbackStyle: 'skyline' as const,
  swatch: ['#ffffff', '#000000'],
});

const rows = [
  { id: 'alpine', version: 2, published_at: '2026-11-30T02:00:00Z' },
  { id: 'comet', version: 5, published_at: '2026-11-30T02:00:00Z' },
];

let urls: string[];
const fetchImpl = (async (input: string) => {
  urls.push(input);
  const url = new URL(input);
  if (url.searchParams.get('select') === 'id,version,published_at') {
    return fakeResponse(200, rows);
  }
  const ids = (url.searchParams.get('id') ?? '')
    .replace(/^in\.\(|\)$/g, '')
    .split(',');
  return fakeResponse(
    200,
    rows
      .filter((row) => ids.includes(row.id))
      .map(({ id, version }) => ({ id, version, envelope })),
  );
}) as unknown as typeof fetch;

const register = (
  root: string,
  sweeps: boolean,
  onPlayed?: (id: string) => void,
) =>
  registerScenePacksIpc({
    getMainWindow: () => null,
    userDataDir: root,
    config: {
      supabaseUrl: 'https://project.supabase.co',
      supabaseAnonKey: 'anon',
    } as IScenePacksIpcDeps['config'],
    session: {
      accessToken: async () => 'token',
    } as IScenePacksIpcDeps['session'],
    entitlement: {
      status: () => ({ state: 'active' }),
      subscribe: () => () => {},
    } as unknown as IScenePacksIpcDeps['entitlement'],
    ownership: { owns: () => true, subscribe: () => () => undefined },
    sweepsUpdates: () => sweeps,
    ...(onPlayed ? { onPlayed } : {}),
    fetchImpl,
  });

let root: string;
beforeEach(() => {
  urls = [];
  handlers.clear();
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'scene-play-'));
});
afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

const held = (registration: ReturnType<typeof register>) => {
  jest
    .spyOn(registration.store, 'list')
    .mockReturnValue([installed('alpine', 1), installed('comet', 4)]);
  jest
    .spyOn(registration.store, 'newestVersion')
    .mockImplementation((id) => (id === 'alpine' ? 1 : 4));
  return jest.spyOn(registration.store, 'adopt').mockReturnValue(1);
};

it('sweeps nothing at a come-back while the catalog is held, and the control without one does', async () => {
  const quiet = register(root, false);
  const adopt = held(quiet);
  await quiet.refreshIfDue('window focused');
  await handlers.get('scene-packs-refresh')?.({});
  expect(urls).toEqual([]);
  expect(adopt).not.toHaveBeenCalled();
  quiet.dispose();

  const sweeping = register(root, true);
  const swept = held(sweeping);
  await sweeping.refreshIfDue('window focused');
  expect(urls.length).toBeGreaterThan(0);
  expect(swept).toHaveBeenCalled();
  sweeping.dispose();
});

it('says which scene was handed out to be drawn', async () => {
  const played = jest.fn();
  const registration = register(root, false, played);
  jest.spyOn(registration.store, 'load').mockReturnValue(undefined);
  await handlers.get('scene-packs-load')?.({}, 'comet');
  expect(played).toHaveBeenCalledWith('comet');
  registration.dispose();
});

it("still brings a publisher's own just-published scene, and only that one", async () => {
  const registration = register(root, false);
  const adopt = held(registration);
  await registration.refreshFor('comet', 5);
  const downloads = urls.filter((url) =>
    new URL(url).searchParams.get('select')?.includes('envelope'),
  );
  expect(downloads).toHaveLength(1);
  expect(new URL(downloads[0]).searchParams.get('id')).toBe('in.(comet)');
  expect(adopt).toHaveBeenCalledWith([{ id: 'comet', version: 5, envelope }]);
  registration.dispose();
});
