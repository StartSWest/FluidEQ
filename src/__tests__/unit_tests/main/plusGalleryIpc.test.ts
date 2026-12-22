/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * @jest-environment node
 */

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

/* eslint-disable import/first -- the electron mock must be installed first */
import type { IAccountConfig } from '../../../common/accountConfig';
import { parseLibraryMediaUrl } from '../../../common/library/mediaUrl';
import { memberLookId } from '../../../common/memberScenes';
import { FLUIDEQ_CREATOR_ID } from '../../../common/plusGallery';
import {
  BLOCKED_FOR_LIST_MS,
  registerPlusGalleryIpc,
  type TGalleryAddOutcome,
  type TGalleryListOutcome,
  type TGalleryPreviewOutcome,
} from '../../../main/ipc/plusGallery';
import {
  createMemberSceneStore,
  memberSceneFingerprint,
  type IMemberSceneStore,
} from '../../../main/memberScenes/store';
import type { IGalleryAccess } from '../../../main/plus/galleryAccess';
import { keptPicturePath } from '../../../main/plus/keptPictures';
import {
  fakeResponse,
  ME,
  memberPack,
  memberPayload,
  signedEnvelope,
  SOMEONE,
  webpBytes,
} from '../../utils/memberSceneFixtures';
/* eslint-enable import/first */

const config = {
  supabaseUrl: 'https://project.supabase.co',
  supabaseAnonKey: 'anon',
  apiUrl: 'https://project.supabase.co/functions/v1',
} as IAccountConfig;

const invoke = <T>(channel: string, ...args: unknown[]) => {
  const handler = handlers.get(channel);
  if (!handler) {
    throw new Error(`no handler for ${channel}`);
  }
  return handler({}, ...args) as T;
};

const row = (over: Record<string, unknown> = {}) => ({
  author_id: SOMEONE,
  author_name: 'Mei Tanaka',
  author_handle: 'mei',
  scene_id: 'neon-city',
  version: 1,
  category: 'cities',
  names: { en: 'Neon City' },
  swatch: ['#050a1a', '#00e5cf'],
  has_photo: false,
  likes: 3,
  likes_week: 1,
  adds: 2,
  updated_at: '2026-09-10T12:00:00Z',
  liked: false,
  added: false,
  ...over,
});

let root: string;
let entitled: boolean;
let signedIn: boolean;
let currentAccount: string;
let beforeObjectRead: (() => Promise<void>) | undefined;
let store: IMemberSceneStore;
let announced: number;
let refreshed: number;
/** Each request: its address without the query, and the query apart. */
let calls: Array<{ url: string; search: string; body?: unknown }>;
/** What the bucket holds, by object path. */
let bucket: Map<string, unknown>;
let rows: unknown[];

/**
 * What `published_scene_file` answers: 404 is a server before it (the fixed
 * paths), null a scene with no file in the gallery any more.
 */
let publishedFile: 'old-server' | 'none' = 'old-server';
const fetchImpl = (async (input: string | URL, init?: RequestInit) => {
  const parsed = new URL(String(input));
  const url = `${parsed.origin}${parsed.pathname}`;
  if (url.endsWith('/rpc/published_scene_file')) {
    return publishedFile === 'none'
      ? fakeResponse(200, null)
      : fakeResponse(404, {});
  }
  calls.push({
    url,
    search: parsed.search,
    body: init?.body ? JSON.parse(String(init.body)) : undefined,
  });
  // The object is named by the path alone: `?version=` only keys the CDN's
  // cache (`fetchEnvelope`), as on the real storage server.
  const object = url.match(/member-scenes\/(.+)$/)?.[1];
  if (object) {
    await beforeObjectRead?.();
    return bucket.has(object)
      ? fakeResponse(200, bucket.get(object))
      : fakeResponse(400, { error: 'not_found' });
  }
  if (url.endsWith('/rpc/gallery_scenes')) {
    return fakeResponse(200, rows);
  }
  // Only the free samples taste live without Plus (server migration 0023).
  if (url.endsWith('/rpc/official_scene_preview')) {
    return entitled
      ? fakeResponse(503, {})
      : fakeResponse(403, { code: '42501', message: 'plus_required' });
  }
  if (url.endsWith('/rpc/official_sample_scenes')) {
    return fakeResponse(200, ['neon-city', 'Not An Id', 7]);
  }
  return fakeResponse(200, null);
}) as unknown as typeof fetch;

let listAuthorization: IGalleryAccess['authorize'];
const access = (): IGalleryAccess => ({
  accountId: () => (signedIn ? currentAccount : undefined),
  entitled: () => entitled,
  // Plus owns every scene while it lasts (`sceneOwnership.ts`).
  owns: () => entitled,
  auth: async () => ({ config, accessToken: 'token', fetchImpl }),
  authorize: listAuthorization,
});

const setup = () => {
  store = createMemberSceneStore({
    userDataDir: path.join(root, 'userData'),
  });
  return registerPlusGalleryIpc({
    access: access(),
    store,
    refreshBlocked: async () => {
      refreshed += 1;
    },
    announce: () => {
      announced += 1;
    },
  });
};

const publishScene = (author: string, pack = memberPack()) =>
  bucket.set(
    `${author}/${pack.id}/scene.json`,
    signedEnvelope(memberPayload({ author, pack })),
  );

beforeEach(() => {
  handlers.clear();
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-gallery-ipc-'));
  entitled = true;
  signedIn = true;
  currentAccount = ME;
  beforeObjectRead = undefined;
  listAuthorization = undefined;
  publishedFile = 'old-server';
  announced = 0;
  refreshed = 0;
  calls = [];
  bucket = new Map();
  rows = [row()];
});

afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

describe('listing', () => {
  it.each(['offline', 'signed-out', 'forbidden', 'server'] as const)(
    'preserves a %s authorization failure before asking for gallery rows',
    async (reason) => {
      listAuthorization = async () => ({ ok: false, reason });
      setup();
      expect(await invoke('plus-gallery-list', {})).toEqual({
        ok: false,
        reason,
      });
      expect(calls).toEqual([]);
    },
  );
  it('syncs a signed republication into an installed copy and retains it after withdrawal', async () => {
    const gallery = setup();
    store.saveImported(signedEnvelope(memberPayload()));
    const oldRevision = store.list()[0].revision;
    // A HIGHER version, and the listing says so. A scene's content may only
    // change under a higher number, so a republication at version 1 with
    // different source inside is refused — see the case below, which is what
    // this one is the control for.
    const next = memberPack({
      version: 2,
      source: 'vec4 sceneColour(vec2 uv) { return vec4(0.5); }',
    });
    publishScene(SOMEONE, next);
    rows = [row({ version: 2 })];
    await invoke('plus-gallery-list', {});
    // Behind the answer, not before it.
    await gallery.whenSynced();
    expect(store.load(SOMEONE, next.id)?.source).toBe(next.source);
    expect(store.list()[0].revision).not.toBe(oldRevision);
    rows = [];
    bucket.clear();
    await invoke('plus-gallery-list', {});
    await gallery.whenSynced();
    expect(store.load(SOMEONE, next.id)?.source).toBe(next.source);
  });

  /**
   * The silent swap, end to end through the gallery: a maker republishes
   * under the version everybody already installed, properly signed, with
   * different code inside. Signed by the right key, from the right author,
   * for the right scene — every other check passes. The version is the only
   * thing that says no.
   */
  it('never takes different content under a version already installed', async () => {
    const gallery = setup();
    const first = memberPack();
    store.saveImported(signedEnvelope(memberPayload({ pack: first })));
    const swapped = memberPack({
      source: 'vec4 sceneColour(vec2 uv) { return vec4(0.5); }',
    });
    expect(swapped.version).toBe(first.version);
    publishScene(SOMEONE, swapped);
    await invoke('plus-gallery-list', {});
    await gallery.whenSynced();
    expect(store.load(SOMEONE, first.id)?.source).toBe(first.source);
  });

  it('never installs an unseen scene or a forged update while browsing', async () => {
    const gallery = setup();
    publishScene(SOMEONE);
    await invoke('plus-gallery-list', {});
    await gallery.whenSynced();
    expect(store.list()).toEqual([]);
    store.saveImported(signedEnvelope(memberPayload()));
    const before = store.list()[0].revision;
    bucket.set(
      `${SOMEONE}/neon-city/scene.json`,
      signedEnvelope(memberPayload({ author: ME })),
    );
    await invoke('plus-gallery-list', {});
    await gallery.whenSynced();
    expect(store.list()[0].revision).toBe(before);
  });

  it('lists the gallery for anyone signed in, Plus or not', async () => {
    setup();
    const listed = await invoke<Promise<TGalleryListOutcome>>(
      'plus-gallery-list',
      { sort: 'liked' },
    );
    expect(listed.ok && listed.scenes.map((scene) => scene.sceneId)).toEqual([
      'neon-city',
    ]);
    entitled = false;
    const browsed = await invoke<Promise<TGalleryListOutcome>>(
      'plus-gallery-list',
      {},
    );
    expect(browsed.ok && browsed.scenes.map((scene) => scene.sceneId)).toEqual([
      'neon-city',
    ]);
  });

  it('lists nothing to somebody signed out, and asks the server nothing', async () => {
    setup();
    signedIn = false;
    expect(
      await invoke<Promise<TGalleryListOutcome>>('plus-gallery-list', {}),
    ).toEqual({ ok: false, reason: 'signed-out' });
    expect(calls).toEqual([]);
  });

  it('rebuilds the query from only the parts that check out', async () => {
    setup();
    await invoke('plus-gallery-list', {
      sort: 'DROP TABLE',
      category: 'weapons',
      authorId: '../../admin',
      query: '  neon  ',
      offset: 1e9,
    });
    expect(calls[0]?.body).toMatchObject({
      p_sort: 'liked',
      p_category: null,
      p_author: null,
      p_query: 'neon',
      p_offset: 6000,
    });
  });

  it("leaves out a FluidWallpapers scene this FluidEQ would not draw whole, from the server's answer too", async () => {
    rows = [
      row(),
      row({ scene_id: 'pink-sky', kind: 'wallpaper', contract: 9 }),
      // Written against overlays FluidEQ does not draw, and one whose
      // contract the server did not say: neither listed.
      row({ scene_id: 'paper-sea', kind: 'wallpaper', contract: 10 }),
      row({ scene_id: 'unsaid', kind: 'wallpaper' }),
    ];
    setup();
    const listed = await invoke<Promise<TGalleryListOutcome>>(
      'plus-gallery-list',
      { sort: 'liked' },
    );
    expect(listed.ok && listed.scenes.map((scene) => scene.sceneId)).toEqual([
      'neon-city',
      'pink-sky',
    ]);
  });

  it('leaves out a scene this computer knows is blocked', async () => {
    setup();
    store.setBlocked([memberSceneFingerprint(SOMEONE, 'neon-city')]);
    const listed = await invoke<Promise<TGalleryListOutcome>>(
      'plus-gallery-list',
      { sort: 'liked' },
    );
    expect(listed).toEqual({ ok: true, scenes: [], more: false });
  });
});

describe('a scene’s page', () => {
  it('refreshes the cover and scene when republished without a manifest version bump', async () => {
    setup();
    publishScene(SOMEONE);
    const imagePath = `${SOMEONE}/neon-city/picture.webp`;
    bucket.set(imagePath, webpBytes(64));
    const first = '2026-09-10T12:00:00Z';
    const next = '2026-09-11T12:00:00Z';
    const cover = await invoke(
      'plus-gallery-picture',
      SOMEONE,
      'neon-city',
      1,
      first,
    );
    await invoke('plus-gallery-preview', SOMEONE, 'neon-city', 1, first);
    bucket.set(imagePath, webpBytes(96));
    publishScene(SOMEONE, memberPack({ names: { en: 'Changed scene' } }));
    expect(
      await invoke('plus-gallery-picture', SOMEONE, 'neon-city', 1, next),
    ).not.toBe(cover);
    expect(
      await invoke('plus-gallery-preview', SOMEONE, 'neon-city', 1, next),
    ).toMatchObject({ ok: true, pack: { names: { en: 'Changed scene' } } });
  });
  it('plays the scene the member key vouches for', async () => {
    setup();
    publishScene(SOMEONE);
    const preview = await invoke<Promise<TGalleryPreviewOutcome>>(
      'plus-gallery-preview',
      SOMEONE,
      'neon-city',
      1,
    );
    expect(preview).toMatchObject({
      ok: true,
      own: false,
      pack: { id: 'neon-city' },
    });
  });

  /**
   * A scene used to be banned from disk, everywhere, after a single failure
   * — five driver resets in a minute is a Windows bugcheck, and opening a
   * page again used to be the easiest way there was to ask for the next
   * one. That disk record (`sceneRefusals.ts`) is gone entirely: nothing a
   * scene did on a previous attempt stops a fresh one from playing it.
   */
  it('plays a scene again after it failed elsewhere, whoever published it', async () => {
    setup();
    publishScene(SOMEONE);
    expect(
      await invoke('plus-gallery-preview', SOMEONE, 'neon-city', 1),
    ).toMatchObject({ ok: true, pack: { id: 'neon-city' } });
    // Judged fresh each time, by what the row says now, not by any memory of
    // a previous run — renamed, or under its original name.
    publishScene(SOMEONE, memberPack({ id: 'renamed' }));
    expect(
      await invoke('plus-gallery-preview', SOMEONE, 'renamed', 1),
    ).toMatchObject({ ok: true, pack: { id: 'renamed' } });
    publishScene(
      SOMEONE,
      memberPack({ id: 'bloom', source: `${memberPack().source}// bloom\n` }),
    );
    expect(
      await invoke('plus-gallery-preview', SOMEONE, 'bloom', 1),
    ).toMatchObject({ ok: true, pack: { id: 'bloom' } });
  });

  it('refuses a file signed for somebody else’s row', async () => {
    setup();
    // The bucket path says Mei's scene; the file inside says it is mine.
    bucket.set(
      `${SOMEONE}/neon-city/scene.json`,
      signedEnvelope(memberPayload({ author: ME })),
    );
    expect(
      await invoke('plus-gallery-preview', SOMEONE, 'neon-city', 1),
    ).toEqual({ ok: false, reason: 'changed' });
  });

  it('refuses a file FluidEQ never signed', async () => {
    setup();
    bucket.set(
      `${SOMEONE}/neon-city/scene.json`,
      signedEnvelope(memberPayload(), { trusted: false }),
    );
    expect(
      await invoke('plus-gallery-preview', SOMEONE, 'neon-city', 1),
    ).toEqual({ ok: false, reason: 'changed' });
  });

  it('says so when the file is not there, and when it is blocked', async () => {
    setup();
    expect(
      await invoke('plus-gallery-preview', SOMEONE, 'neon-city', 1),
    ).toEqual({ ok: false, reason: 'unavailable' });
    store.setBlocked([memberSceneFingerprint(SOMEONE, 'neon-city')]);
    expect(
      await invoke('plus-gallery-preview', SOMEONE, 'neon-city', 1),
    ).toEqual({ ok: false, reason: 'blocked' });
  });

  it('takes no ids that are not ids', async () => {
    setup();
    expect(
      await invoke('plus-gallery-preview', '../../etc', 'passwd', 1),
    ).toEqual({ ok: false, reason: 'not-entitled' });
    expect(calls).toEqual([]);
  });
});

describe('adding', () => {
  it('keeps the scene, counts the add, and tells the looks', async () => {
    setup();
    publishScene(SOMEONE);
    const added = await invoke<Promise<TGalleryAddOutcome>>(
      'plus-gallery-add',
      SOMEONE,
      'neon-city',
      1,
    );
    expect(added).toEqual({
      ok: true,
      lookId: memberLookId(SOMEONE, 'neon-city'),
    });
    expect(refreshed).toBe(1);
    expect(announced).toBe(1);
    expect(store.list().map((scene) => [scene.packId, scene.own])).toEqual([
      ['neon-city', false],
    ]);
    expect(calls.map((call) => call.url)).toContain(
      'https://project.supabase.co/rest/v1/rpc/record_scene_add',
    );
  });

  it('reuses the file its page already downloaded', async () => {
    setup();
    publishScene(SOMEONE);
    await invoke('plus-gallery-preview', SOMEONE, 'neon-city', 1);
    await invoke('plus-gallery-add', SOMEONE, 'neon-city', 1);
    const fetched = calls.filter((call) => call.url.endsWith('scene.json'));
    expect(fetched).toHaveLength(1);
    // Asked for by the version the gallery row names, so the storage CDN
    // cannot hand back the copy a republication just replaced.
    expect(fetched[0].search).toMatch(/[?&]version=/);
  });

  it('brings the member’s own scene back as their own', async () => {
    setup();
    publishScene(ME);
    await invoke('plus-gallery-add', ME, 'neon-city', 1);
    expect(store.list()[0]).toMatchObject({ authorId: ME, own: true });
  });

  it('asks the block list first, and keeps nothing it names', async () => {
    const registration = setup();
    publishScene(SOMEONE);
    registration.dispose();
    handlers.clear();
    registerPlusGalleryIpc({
      access: access(),
      store,
      refreshBlocked: async () => {
        store.setBlocked([memberSceneFingerprint(SOMEONE, 'neon-city')]);
      },
      announce: () => undefined,
    });
    expect(await invoke('plus-gallery-add', SOMEONE, 'neon-city', 1)).toEqual({
      ok: false,
      reason: 'blocked',
    });
    expect(store.list()).toEqual([]);
  });

  // What Plus keeps of an add (`subscriptionAdds.ts`): the scenes it brought
  // are the only downloads its ending may delete, so every add that lands
  // must say so, and one that does not must not.
  it('tells Plus of each scene it put in the looks, and of none it refused', async () => {
    const added: string[] = [];
    const registration = setup();
    registration.dispose();
    handlers.clear();
    registerPlusGalleryIpc({
      access: access(),
      store,
      refreshBlocked: async () => undefined,
      announce: () => undefined,
      onAdded: (lookId) => added.push(lookId),
    });
    publishScene(SOMEONE);
    await invoke('plus-gallery-add', SOMEONE, 'neon-city', 1);
    expect(added).toEqual([memberLookId(SOMEONE, 'neon-city')]);

    entitled = false;
    expect(await invoke('plus-gallery-add', SOMEONE, 'neon-city', 1)).toEqual({
      ok: false,
      reason: 'not-entitled',
    });
    expect(added).toHaveLength(1);
  });
});

describe('pictures', () => {
  it('loads the actual Studio cover for an official publication', async () => {
    setup();
    bucket.set(`${FLUIDEQ_CREATOR_ID}/alpine/picture.webp`, webpBytes());
    expect(
      await invoke('plus-gallery-picture', FLUIDEQ_CREATOR_ID, 'alpine', 47),
    ).toMatch(/^data:image\/webp;base64,/);
  });
  it('hands the page a WebP it has no file for as a data URL, once fetched', async () => {
    setup();
    bucket.set(`${SOMEONE}/neon-city/picture.webp`, webpBytes());
    const first = await invoke<Promise<string>>(
      'plus-gallery-picture',
      SOMEONE,
      'neon-city',
      1,
    );
    expect(first).toMatch(/^data:image\/webp;base64,/);
    await invoke('plus-gallery-picture', SOMEONE, 'neon-city', 1);
    expect(
      calls.filter((call) => call.url.endsWith('picture.webp')),
    ).toHaveLength(1);
  });

  // Premium 0103: out of the gallery, an owned scene's picture is the copy
  // kept for its owners.
  it('shows an owned scene its maker unpublished from the picture kept for its owners', async () => {
    setup();
    publishedFile = 'none';
    bucket.set(`${SOMEONE}/neon-city/unpublished/picture.webp`, webpBytes());
    expect(
      await invoke('plus-gallery-picture', SOMEONE, 'neon-city', 3),
    ).toMatch(/^data:image\/webp;base64,/);
    expect(calls.map((call) => call.url)).toEqual([
      expect.stringMatching(/neon-city\/unpublished\/picture\.webp$/),
    ]);
  });

  it('asks for no kept picture of a scene the account does not own', async () => {
    setup();
    entitled = false;
    publishedFile = 'none';
    bucket.set(`${SOMEONE}/neon-city/unpublished/picture.webp`, webpBytes());
    expect(
      await invoke('plus-gallery-picture', SOMEONE, 'neon-city', 3),
    ).toBeUndefined();
    expect(calls).toEqual([]);
  });

  it('shows nothing that is not a WebP', async () => {
    setup();
    bucket.set(`${SOMEONE}/neon-city/picture.webp`, new Uint8Array(64));
    expect(
      await invoke('plus-gallery-picture', SOMEONE, 'neon-city', 1),
    ).toBeUndefined();
  });

  it('serves only the photograph to an account that does not own the scene', async () => {
    setup();
    entitled = false;
    bucket.set(`${SOMEONE}/neon-city/picture.webp`, webpBytes());
    publishScene(SOMEONE);
    expect(
      await invoke<Promise<string>>(
        'plus-gallery-picture',
        SOMEONE,
        'neon-city',
        1,
      ),
    ).toMatch(/^data:image\/webp;base64,/);
    expect(
      await invoke<Promise<TGalleryPreviewOutcome>>(
        'plus-gallery-preview',
        SOMEONE,
        'neon-city',
        1,
      ),
    ).toEqual({ ok: false, reason: 'not-entitled' });
    expect(calls.some((call) => call.url.endsWith('scene.json'))).toBe(false);
    // Keeping it is for an account that owns it.
    expect(
      await invoke<Promise<TGalleryAddOutcome>>(
        'plus-gallery-add',
        SOMEONE,
        'neon-city',
        1,
      ),
    ).toEqual({ ok: false, reason: 'not-entitled' });
    expect(store.list()).toEqual([]);
    expect(announced).toBe(0);
  });

  it('does not request unowned official content and preserves real owner download errors', async () => {
    setup();
    entitled = false;
    // A server from before 0056 keeps FluidEQ's own files for Plus.
    expect(
      await invoke<Promise<TGalleryPreviewOutcome>>(
        'plus-gallery-preview',
        FLUIDEQ_CREATOR_ID,
        'alpine',
        47,
      ),
    ).toEqual({ ok: false, reason: 'not-entitled' });
    expect(calls).toEqual([]);
    // A server that cannot answer is unavailable, never a refusal.
    entitled = true;
    expect(
      await invoke<Promise<TGalleryPreviewOutcome>>(
        'plus-gallery-preview',
        FLUIDEQ_CREATOR_ID,
        'alpine',
        47,
      ),
    ).toEqual({ ok: false, reason: 'unavailable' });
  });

  it('plays nothing to somebody signed out', async () => {
    setup();
    signedIn = false;
    publishScene(SOMEONE);
    expect(
      await invoke('plus-gallery-preview', SOMEONE, 'neon-city', 1),
    ).toEqual({ ok: false, reason: 'not-entitled' });
    expect(calls).toEqual([]);
  });

  it('never returns a former owner’s cached scene to a nonowner account', async () => {
    setup();
    publishScene(SOMEONE);
    expect(
      await invoke('plus-gallery-preview', SOMEONE, 'neon-city', 1),
    ).toMatchObject({ ok: true });
    const requested = calls.length;
    // Use a third-party scene so the new account is not its creator.
    currentAccount = FLUIDEQ_CREATOR_ID;
    entitled = false;
    expect(
      await invoke('plus-gallery-preview', SOMEONE, 'neon-city', 1),
    ).toEqual({ ok: false, reason: 'not-entitled' });
    expect(calls).toHaveLength(requested);
  });

  it.each(['account', 'ownership'] as const)(
    'withholds an in-flight download after %s changes',
    async (change) => {
      setup();
      publishScene(SOMEONE);
      let finish: () => void = () => undefined;
      let started: () => void = () => undefined;
      const downloading = new Promise<void>((resolve) => {
        started = resolve;
      });
      beforeObjectRead = () => {
        started();
        return new Promise<void>((resolve) => {
          finish = resolve;
        });
      };
      const pending = invoke<Promise<TGalleryPreviewOutcome>>(
        'plus-gallery-preview',
        SOMEONE,
        'neon-city',
        1,
      );
      await downloading;
      if (change === 'account') {
        currentAccount = FLUIDEQ_CREATOR_ID;
      } else {
        entitled = false;
      }
      finish();
      expect(await pending).toEqual({ ok: false, reason: 'not-entitled' });
    },
  );

  it('lets the creator preview their own published scene without buying it', async () => {
    setup();
    entitled = false;
    publishScene(ME);
    expect(
      await invoke('plus-gallery-preview', ME, 'neon-city', 1),
    ).toMatchObject({ ok: true, own: true });
  });
});

describe('reporting', () => {
  it('sends one of the four reasons, and nothing else', async () => {
    setup();
    expect(
      await invoke('plus-gallery-report', SOMEONE, 'neon-city', 'rights'),
    ).toBe(true);
    expect(
      await invoke('plus-gallery-report', SOMEONE, 'neon-city', 'I hate it'),
    ).toBe(false);
    expect(
      calls.filter((call) => call.url.endsWith('/rpc/report_scene')),
    ).toEqual([
      {
        url: 'https://project.supabase.co/rest/v1/rpc/report_scene',
        search: '',
        body: { p_author: SOMEONE, p_scene: 'neon-city', p_reason: 'rights' },
      },
    ]);
  });
});

it('lists only server publications, without fabricated creators or scenes', async () => {
  setup();
  rows = [];
  expect(await invoke('plus-gallery-list', { sort: 'new' })).toEqual({
    ok: true,
    scenes: [],
    more: false,
  });
});

describe('asking the server as little as a page needs', () => {
  const galleryCalls = () =>
    calls.filter((call) => call.url.endsWith('/rpc/gallery_scenes')).length;

  it('asks once for the same page asked twice at once, and again once the first has answered', async () => {
    setup();
    const [first, second] = await Promise.all([
      invoke<Promise<TGalleryListOutcome>>('plus-gallery-list', {
        sort: 'new',
      }),
      invoke<Promise<TGalleryListOutcome>>('plus-gallery-list', {
        sort: 'new',
      }),
    ]);
    expect(galleryCalls()).toBe(1);
    expect(second).toBe(first);
    // A different question is its own request.
    await invoke('plus-gallery-list', { sort: 'liked' });
    expect(galleryCalls()).toBe(2);
    // And the same one, later, is asked again: nothing is held once answered.
    await invoke('plus-gallery-list', { sort: 'new' });
    expect(galleryCalls()).toBe(3);
  });

  it('checks the block list for a page at most every ten minutes, not for every page', async () => {
    let clock = 1_000_000;
    registerPlusGalleryIpc({
      access: access(),
      store: createMemberSceneStore({
        userDataDir: path.join(root, 'userData'),
      }),
      refreshBlocked: async () => {
        refreshed += 1;
      },
      announce: () => undefined,
      now: () => clock,
    });
    await invoke('plus-gallery-list', { sort: 'new' });
    await invoke('plus-gallery-list', { sort: 'liked' });
    await invoke('plus-gallery-list', { sort: 'week' });
    expect(refreshed).toBe(1);
    clock += BLOCKED_FOR_LIST_MS;
    await invoke('plus-gallery-list', { sort: 'new' });
    expect(refreshed).toBe(2);
  });
});

describe('pictures kept between sessions', () => {
  const pictureCalls = () =>
    calls.filter((call) => call.url.endsWith('/picture.webp')).length;

  const session = () => {
    handlers.clear();
    store = createMemberSceneStore({
      userDataDir: path.join(root, 'userData'),
    });
    return registerPlusGalleryIpc({
      access: access(),
      store,
      refreshBlocked: async () => undefined,
      announce: () => undefined,
      pictureDir: path.join(root, 'userData', 'gallery-pictures'),
    });
  };
  const revision = '2026-09-10T12:00:00Z';

  it('shows a picture seen in an earlier session without downloading it again', async () => {
    const first = session();
    bucket.set(`${SOMEONE}/neon-city/picture.webp`, webpBytes(96));
    const shown = await invoke<Promise<string>>(
      'plus-gallery-picture',
      SOMEONE,
      'neon-city',
      1,
      revision,
    );
    expect(pictureCalls()).toBe(1);
    // The page is told where the picture is, never handed its bytes: as text
    // each was held here, twice in the page and again in its <img>.
    const address = parseLibraryMediaUrl(shown);
    expect(address).toEqual({
      kind: 'picture',
      shelf: 'gallery',
      id: expect.stringMatching(/^[0-9a-f]{64}$/),
    });
    expect(
      new Uint8Array(
        fs.readFileSync(
          keptPicturePath(
            path.join(root, 'userData'),
            'gallery',
            address?.id ?? '',
          ),
        ),
      ),
    ).toEqual(webpBytes(96));
    first.dispose();

    session();
    expect(
      await invoke('plus-gallery-picture', SOMEONE, 'neon-city', 1, revision),
    ).toBe(shown);
    expect(pictureCalls()).toBe(1);
    // A republished picture is a new one, and is downloaded.
    await invoke(
      'plus-gallery-picture',
      SOMEONE,
      'neon-city',
      1,
      '2026-09-12T08:00:00Z',
    );
    expect(pictureCalls()).toBe(2);
  });

  it('does not show a kept picture of a scene blocked since, and keeps nothing it cannot name by revision', async () => {
    const first = session();
    bucket.set(`${SOMEONE}/neon-city/picture.webp`, webpBytes(96));
    await invoke('plus-gallery-picture', SOMEONE, 'neon-city', 1, revision);
    await invoke('plus-gallery-picture', SOMEONE, 'neon-city', 1);
    first.dispose();
    expect(
      fs.readdirSync(path.join(root, 'userData', 'gallery-pictures')),
    ).toHaveLength(1);

    session();
    store.setBlocked([memberSceneFingerprint(SOMEONE, 'neon-city')]);
    bucket.clear();
    expect(
      await invoke('plus-gallery-picture', SOMEONE, 'neon-city', 1, revision),
    ).toBeUndefined();
  });
});
