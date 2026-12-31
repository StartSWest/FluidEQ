/** @jest-environment node */
// These hold the server's old download paths. Scene files from R2 (server
// 0117) are held by sceneMediaApi.test.ts; here every download is told to
// read the old way, which is what an app hears while the server's switch is
// off.
jest.mock('../../../main/plus/sceneMediaApi', () => ({
  ...jest.requireActual('../../../main/plus/sceneMediaApi'),
  fetchSceneMedia: jest.fn(async () => ({ kind: 'fallback' })),
}));
/* eslint-disable import/first -- the mock above goes before the imports, as the Electron one does */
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

/* eslint-disable import/first -- install the Electron mock first */
import {
  registerScenePacksIpc,
  type IScenePacksIpcDeps,
} from '../../../main/ipc/scenePacks';
import { fakeResponse } from '../../utils/memberSceneFixtures';
import type { IScenePackStore } from '../../../main/scenePackStore';
/* eslint-enable import/first */

/**
 * The store's newest held version follows the listing these tests mock: what
 * an update is measured against is the newest held (`newestVersion`), which
 * a pinned earlier version never stands in for.
 */
const newestFromList = (store: IScenePackStore) =>
  jest
    .spyOn(store, 'newestVersion')
    .mockImplementation(
      (id) => store.list().find((pack) => pack.id === id)?.version,
    );

describe('bringing installed scenes up to date', () => {
  const envelope = {
    schema: 1,
    keyId: 'test',
    algorithm: 'ed25519',
    payload: 'e30=',
    signature: 'e30=',
  };
  const installed = (version: number) => ({
    id: 'installed',
    version,
    names: { en: 'Installed' },
    fallbackStyle: 'skyline' as const,
    swatch: ['#ffffff', '#000000'],
  });

  /**
   * The server as the packs table answers: the versions question for
   * `select=id,version,published_at`, and only the ids asked for when the
   * envelopes are.
   */
  const serve = (
    rows: { id: string; version: number; published_at: string }[],
  ) => {
    const urls: string[] = [];
    const fetchImpl = (async (input: string) => {
      urls.push(input);
      const url = new URL(input);
      const select = url.searchParams.get('select') ?? '';
      if (select === 'id,version,published_at') {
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
    return { urls, fetchImpl };
  };

  const register = (root: string, fetchImpl: typeof fetch) =>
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
      // Every scene this account's, as while Plus lasts.
      ownership: { owns: () => true, subscribe: () => () => undefined },
      fetchImpl,
    });

  const envelopeRequests = (urls: readonly string[]) =>
    urls.filter((url) =>
      new URL(url).searchParams.get('select')?.includes('envelope'),
    );

  let root: string;
  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'scene-install-'));
  });
  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('asks only versions, and never preloads a scene nobody added', async () => {
    const server = serve([
      { id: 'installed', version: 1, published_at: '2026-09-13T02:00:00Z' },
      { id: 'new-scene', version: 1, published_at: '2026-09-13T02:00:00Z' },
    ]);
    const registration = register(root, server.fetchImpl);
    const adopt = jest.spyOn(registration.store, 'adopt').mockReturnValue(0);
    const held = jest.spyOn(registration.store, 'list').mockReturnValue([]);
    newestFromList(registration.store);
    try {
      await handlers.get('scene-packs-refresh')?.({});
      expect(server.urls).toHaveLength(1);
      expect(adopt).not.toHaveBeenCalled();

      held.mockReturnValue([installed(1)]);
      await handlers.get('scene-packs-refresh')?.({});
      const [download] = envelopeRequests(server.urls);
      expect(new URL(download).searchParams.get('id')).toBe('in.(installed)');
      expect(adopt).toHaveBeenLastCalledWith([
        { id: 'installed', version: 1, envelope },
      ]);
      expect(handlers.has('scene-packs-remove')).toBe(true);
    } finally {
      registration.dispose();
    }
  });

  // What made the four-hour wait unnecessary: asking again downloads nothing
  // until the server has something this computer has not taken — and that
  // is remembered across a restart.
  it('downloads a scene once per publication, a restart included', async () => {
    const rows = [
      { id: 'installed', version: 1, published_at: '2026-09-13T02:00:00Z' },
    ];
    const server = serve(rows);
    const first = register(root, server.fetchImpl);
    jest.spyOn(first.store, 'adopt').mockReturnValue(1);
    jest.spyOn(first.store, 'list').mockReturnValue([installed(1)]);
    newestFromList(first.store);
    try {
      await handlers.get('scene-packs-refresh')?.({});
      await first.refreshIfDue('window focused');
      await handlers.get('scene-packs-refresh')?.({});
      expect(envelopeRequests(server.urls)).toHaveLength(1);
    } finally {
      first.dispose();
    }

    const second = register(root, server.fetchImpl);
    const adopt = jest.spyOn(second.store, 'adopt').mockReturnValue(1);
    const held = jest
      .spyOn(second.store, 'list')
      .mockReturnValue([installed(1)]);
    newestFromList(second.store);
    try {
      await handlers.get('scene-packs-refresh')?.({});
      expect(envelopeRequests(server.urls)).toHaveLength(1);

      // Republished at the version it already had.
      rows[0] = { ...rows[0], published_at: '2026-09-14T01:00:00Z' };
      await handlers.get('scene-packs-refresh')?.({});
      expect(envelopeRequests(server.urls)).toHaveLength(2);

      // A newer version.
      rows[0] = {
        ...rows[0],
        version: 2,
        published_at: '2026-09-14T02:00:00Z',
      };
      await handlers.get('scene-packs-refresh')?.({});
      expect(envelopeRequests(server.urls)).toHaveLength(3);
      expect(adopt).toHaveBeenLastCalledWith([
        { id: 'installed', version: 2, envelope },
      ]);

      // An older version than the one held is never asked for.
      held.mockReturnValue([installed(3)]);
      await handlers.get('scene-packs-refresh')?.({});
      expect(envelopeRequests(server.urls)).toHaveLength(3);
    } finally {
      second.dispose();
    }
  });

  // Its maker's own copy of Alpine v69 arrived 82 s after it went out, at
  // the next check (Ivan, 2026-11-08: "it takes a while").
  it('fetches a version just published at once, even behind a check that asked before it existed', async () => {
    const rows = [
      { id: 'installed', version: 1, published_at: '2026-09-13T02:00:00Z' },
    ];
    const server = serve(rows);
    // The publication lands just after the server sent the check under way
    // its scenes: that check downloaded version 1, and only a later one can
    // see 2.
    let landed = false;
    const fetchImpl = (async (input: string) => {
      const answer = await server.fetchImpl(input);
      const select = new URL(input).searchParams.get('select') ?? '';
      if (!landed && select.includes('envelope')) {
        landed = true;
        rows[0] = {
          id: 'installed',
          version: 2,
          published_at: '2026-11-08T05:52:17Z',
        };
      }
      return answer;
    }) as unknown as typeof fetch;
    const registration = register(root, fetchImpl);
    const held = jest
      .spyOn(registration.store, 'list')
      .mockReturnValue([installed(1)]);
    jest.spyOn(registration.store, 'adopt').mockImplementation((listings) => {
      const newest = listings.find((listing) => listing.id === 'installed');
      if (newest) {
        held.mockReturnValue([installed(newest.version)]);
      }
      return listings.length;
    });
    newestFromList(registration.store);
    try {
      // A check under way when the publication lands, asked of version 1.
      const underWay = handlers.get('scene-packs-refresh')?.({});
      expect(await registration.refreshFor('installed', 2)).toBe(true);
      await underWay;
      expect(registration.store.newestVersion('installed')).toBe(2);
      // The control: a version nobody published is not claimed as held.
      expect(await registration.refreshFor('installed', 3)).toBe(false);
    } finally {
      registration.dispose();
    }
  });

  it('asks about the scenes added from the gallery when the looks are opened', async () => {
    const server = serve([]);
    const refreshGalleryScenes = jest.fn(async () => {});
    const registration = registerScenePacksIpc({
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
      // Every scene this account's, as while Plus lasts.
      ownership: { owns: () => true, subscribe: () => () => undefined },
      fetchImpl: server.fetchImpl,
      refreshGalleryScenes,
    });
    try {
      await handlers.get('scene-packs-refresh')?.({});
      expect(refreshGalleryScenes).toHaveBeenCalledTimes(1);
    } finally {
      registration.dispose();
    }
  });
});

// Ivan, 2026-11-28: "categories are emptyy". His FluidEQ scenes had been
// taken off this computer while he kept his own copy of each, and the
// listing named them in neither list - owned, so not locked; not held, so not
// packs - so the picker had nothing to know those copies by.
describe('FluidEQ scenes this account may play and this computer lacks', () => {
  let root: string;
  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'scene-away-'));
  });
  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  const entry = (id: string) => ({
    id,
    version: 3,
    names: { en: id },
    fallback_style: 'dots',
    swatch: ['#000000', '#ffffff'],
  });

  it('names them apart from the ones held and the ones not owned', async () => {
    fs.mkdirSync(path.join(root, 'scene-packs'), { recursive: true });
    fs.writeFileSync(
      path.join(root, 'scene-packs', 'catalogue.json'),
      JSON.stringify({
        askedAt: Date.now(),
        rows: ['alpine', 'aurora', 'coral'].map(entry),
      }),
    );
    const registration = registerScenePacksIpc({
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
      // Alpine and Aurora are this account's; Coral is not.
      ownership: {
        owns: (lookId: string) => lookId !== 'premium:coral',
        subscribe: () => () => undefined,
      },
      fetchImpl: (async () => fakeResponse(200, [])) as unknown as typeof fetch,
    });
    jest.spyOn(registration.store, 'list').mockReturnValue([
      {
        id: 'aurora',
        version: 3,
        names: { en: 'aurora' },
        swatch: ['#000000', '#ffffff'],
      },
    ]);
    try {
      const listing = (await handlers.get('scene-packs-list')?.({})) as {
        packs: { id: string }[];
        locked: { id: string }[];
        away?: { id: string }[];
      };
      expect(listing.packs.map((pack) => pack.id)).toEqual(['aurora']);
      expect(listing.locked.map((scene) => scene.id)).toEqual(['coral']);
      // Aurora, owned and held, is the control: only Alpine is away.
      expect(listing.away?.map((scene) => scene.id)).toEqual(['alpine']);
    } finally {
      registration.dispose();
    }
  });
});

// 2026-12-28: the server was asked for its catalogue at every launch and every
// opening of the picker, for names the gallery's listing kept here has.
describe('the locked scenes, with the gallery’s listing held', () => {
  it('come from it, again when it changes, and the server is asked nothing', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'scene-listed-'));
    const scene = (sceneId: string) => ({
      sceneId,
      official: true,
      version: 1,
      names: { en: sceneId },
      swatch: ['#000000', '#ffffff'],
    });
    let scenes = [scene('aurora')];
    const listeners = new Set<() => void>();
    const urls: string[] = [];
    const send = jest.fn();
    const registration = registerScenePacksIpc({
      getMainWindow: () => ({ webContents: { send } }) as never,
      userDataDir: root,
      config: {
        supabaseUrl: 'https://project.supabase.co',
        supabaseAnonKey: 'anon',
      } as IScenePacksIpcDeps['config'],
      session: {
        accessToken: async () => undefined,
      } as unknown as IScenePacksIpcDeps['session'],
      entitlement: {
        status: () => ({ state: 'none' }),
        subscribe: () => () => {},
      } as unknown as IScenePacksIpcDeps['entitlement'],
      ownership: { owns: () => false, subscribe: () => () => undefined },
      gallery: {
        scenes: () => scenes as never,
        revalidate: async () => false,
        subscribe: (listener) => {
          listeners.add(listener);
          return () => {
            listeners.delete(listener);
          };
        },
      },
      fetchImpl: (async (url: string) => {
        urls.push(String(url));
        return fakeResponse(200, []);
      }) as unknown as typeof fetch,
    });
    const locked = async () => {
      const listing = (await handlers.get('scene-packs-list')?.({})) as {
        locked: { id: string }[];
      };
      return listing.locked.map(({ id }) => id);
    };
    const changes = () =>
      send.mock.calls.filter(([channel]) => channel === 'scene-packs-changed');
    try {
      expect(await locked()).toEqual(['aurora']);
      await registration.refreshIfDue('focus');
      // Likes moved, or a member's scene came: no news to the picker.
      scenes = [scene('aurora')];
      listeners.forEach((listener) => listener());
      expect(changes()).toHaveLength(0);
      // The control: one of FluidEQ's own came out.
      scenes = [scene('aurora'), scene('borealis')];
      listeners.forEach((listener) => listener());
      expect(changes()).toHaveLength(1);
      expect(
        changes()[0][1].locked.map(({ id }: { id: string }) => id),
      ).toEqual(['aurora', 'borealis']);
      expect(await locked()).toEqual(['aurora', 'borealis']);
      expect(urls.filter((url) => url.includes('scene_catalogue'))).toEqual([]);
    } finally {
      registration.dispose();
      fs.rmSync(root, { recursive: true, force: true });
    }
    expect(listeners.size).toBe(0);
  });
});
