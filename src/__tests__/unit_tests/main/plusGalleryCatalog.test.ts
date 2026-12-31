/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * @jest-environment node
 */

/**
 * The gallery's channels with the catalog held (Ivan, 2026-11-30): lists are
 * answered on this computer and never run the server's gallery query, a list
 * downloads no scene, a played scene's newer version is downloaded once, and
 * an owner's preview of the version they have downloads nothing. Each beside
 * the control that shows the old path still asks.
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

import type { IAccountConfig } from '../../../common/accountConfig';
import { memberLookId } from '../../../common/memberScenes';
import { parseGalleryRow } from '../../../common/plusGallery';
import {
  registerPlusGalleryIpc,
  type TGalleryListOutcome,
  type TGalleryPreviewOutcome,
} from '../../../main/ipc/plusGallery';
import {
  createMemberSceneStore,
  type IMemberSceneStore,
} from '../../../main/memberScenes/store';
import type { IGalleryAccess } from '../../../main/plus/galleryAccess';
import type {
  ICatalogScene,
  ISceneCatalog,
} from '../../../main/plus/sceneCatalog';
import { createSceneMarks } from '../../../main/plus/sceneMarks';
import {
  fakeResponse,
  ME,
  memberPack,
  memberPayload,
  signedEnvelope,
  SOMEONE,
  webpBytes,
} from '../../utils/memberSceneFixtures';
import { catalogRow } from '../../utils/sceneCatalogFixtures';
/* eslint-enable import/first */

const config = {
  supabaseUrl: 'https://project.supabase.co',
  supabaseAnonKey: 'anon',
  apiUrl: 'https://project.supabase.co/functions/v1',
} as IAccountConfig;

let root: string;
let store: IMemberSceneStore;
let asked: string[];
let bucket: Map<string, unknown>;
let marksStatus: number;

const fetchImpl = (async (input: string | URL) => {
  const url = new URL(String(input));
  asked.push(url.pathname);
  if (url.pathname.endsWith('/rpc/published_scene_file')) {
    return fakeResponse(404, {});
  }
  if (url.pathname.endsWith('/rpc/my_scene_marks')) {
    return marksStatus === 200
      ? fakeResponse(200, { liked: [[SOMEONE, 'neon-city']], added: [] })
      : fakeResponse(marksStatus, { code: 'PGRST202' });
  }
  if (url.pathname.endsWith('/rpc/gallery_scenes')) {
    return fakeResponse(200, [
      {
        ...catalogRow('neon-city', { author_id: SOMEONE }),
        liked: false,
        added: false,
      },
    ]);
  }
  const object = url.pathname.match(/member-scenes\/(.+)$/)?.[1];
  if (object) {
    return bucket.has(object)
      ? fakeResponse(200, bucket.get(object))
      : fakeResponse(400, {});
  }
  return fakeResponse(200, null);
}) as unknown as typeof fetch;

const access: IGalleryAccess = {
  accountId: () => ME,
  entitled: () => false,
  owns: () => true,
  auth: async () => ({ config, accessToken: 'token', fetchImpl }),
};

const listed = (version: number): ICatalogScene => {
  const scene = parseGalleryRow(
    catalogRow('neon-city', { author_id: SOMEONE, version }),
  );
  if (!scene) {
    throw new Error('fixture');
  }
  return scene;
};

const catalogOf = (scenes: ICatalogScene[]): ISceneCatalog => ({
  scenes: () => scenes,
  find: (authorId, sceneId) =>
    scenes.find(
      (entry) => entry.authorId === authorId && entry.sceneId === sceneId,
    ),
  revalidate: async () => false,
  renew: async () => true,
  subscribe: () => () => undefined,
});

const setup = (catalog: ISceneCatalog) => {
  store = createMemberSceneStore({ userDataDir: path.join(root, 'userData') });
  return registerPlusGalleryIpc({
    access,
    store,
    refreshBlocked: async () => undefined,
    announce: () => undefined,
    catalog,
    marks: createSceneMarks(),
    ownedOutright: () => () => false,
    ownedSceneDir: path.join(root, 'owned'),
    pictureDir: path.join(root, 'pictures'),
  });
};

const invoke = <T>(channel: string, ...args: unknown[]) => {
  const handler = handlers.get(channel);
  if (!handler) {
    throw new Error(`no handler for ${channel}`);
  }
  return handler({}, ...args) as T;
};

const sceneFile = `${SOMEONE}/neon-city/scene.json`;
const publish = (version: number) =>
  bucket.set(
    sceneFile,
    signedEnvelope(
      memberPayload({ author: SOMEONE, pack: memberPack({ version }) }),
    ),
  );
const downloads = () => asked.filter((entry) => entry.endsWith('scene.json'));

beforeEach(() => {
  handlers.clear();
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-gallery-catalog-'));
  asked = [];
  bucket = new Map();
  marksStatus = 200;
});

afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

it("answers lists from the catalog with the account's likes, never the gallery query", async () => {
  setup(catalogOf([listed(1)]));
  const first = await invoke<Promise<TGalleryListOutcome>>(
    'plus-gallery-list',
    { sort: 'liked' },
  );
  await invoke<Promise<TGalleryListOutcome>>('plus-gallery-list', {
    sort: 'new',
  });
  expect(first).toMatchObject({
    ok: true,
    scenes: [{ sceneId: 'neon-city', liked: true }],
  });
  expect(
    asked.filter((entry) => entry.endsWith('/rpc/gallery_scenes')),
  ).toEqual([]);
  expect(
    asked.filter((entry) => entry.endsWith('/rpc/my_scene_marks')),
  ).toHaveLength(1);
});

it('falls back to the gallery query on a server without marks', async () => {
  marksStatus = 404;
  setup(catalogOf([listed(1)]));
  const outcome = await invoke<Promise<TGalleryListOutcome>>(
    'plus-gallery-list',
    { sort: 'liked' },
  );
  expect(outcome).toMatchObject({
    ok: true,
    scenes: [{ sceneId: 'neon-city' }],
  });
  expect(
    asked.filter((entry) => entry.endsWith('/rpc/gallery_scenes')),
  ).toHaveLength(1);
});

it('downloads a newer version when the scene is played, once, and never because a list showed it', async () => {
  const registration = setup(catalogOf([listed(2)]));
  store.saveImported(
    signedEnvelope(
      memberPayload({ author: SOMEONE, pack: memberPack({ version: 1 }) }),
    ),
  );
  publish(2);
  await invoke<Promise<TGalleryListOutcome>>('plus-gallery-list', {
    sort: 'liked',
  });
  await registration.whenSynced();
  expect(downloads()).toEqual([]);
  await registration.updateOnPlay(memberLookId(SOMEONE, 'neon-city'));
  expect(store.load(SOMEONE, 'neon-city')?.version).toBe(2);
  await registration.updateOnPlay(memberLookId(SOMEONE, 'neon-city'));
  expect(downloads()).toHaveLength(1);
});

it("plays an owner's preview of the version they have from their looks, downloading nothing", async () => {
  setup(catalogOf([listed(1)]));
  store.saveImported(
    signedEnvelope(
      memberPayload({ author: SOMEONE, pack: memberPack({ version: 1 }) }),
    ),
  );
  const preview = await invoke<Promise<TGalleryPreviewOutcome>>(
    'plus-gallery-preview',
    SOMEONE,
    'neon-city',
    1,
    '',
  );
  expect(preview).toMatchObject({ ok: true, pack: { version: 1 } });
  expect(downloads()).toEqual([]);
  // The control: a version past the one held is downloaded.
  publish(2);
  await invoke<Promise<TGalleryPreviewOutcome>>(
    'plus-gallery-preview',
    SOMEONE,
    'neon-city',
    2,
    '',
  );
  expect(downloads()).toHaveLength(1);
});

it('shows a picture asked without a revision from disk, by the revision the catalog lists, asking the server nothing', async () => {
  const revision = listed(1).updatedAt;
  bucket.set(`${SOMEONE}/neon-city/picture.webp`, webpBytes(64));
  setup(catalogOf([listed(1)]));
  const seen = await invoke<Promise<string | undefined>>(
    'plus-gallery-picture',
    SOMEONE,
    'neon-city',
    1,
    revision,
  );
  expect(seen).toMatch(/^fluideq-media:\/\/picture\/gallery-/);
  // A later session, asking as the graph's scene list does: no revision.
  handlers.clear();
  asked = [];
  setup(catalogOf([listed(1)]));
  expect(
    await invoke<Promise<string | undefined>>(
      'plus-gallery-picture',
      SOMEONE,
      'neon-city',
      1,
    ),
  ).toBe(seen);
  expect(asked).toEqual([]);
  // The control: a version the catalog does not list asks where the file is.
  await invoke<Promise<string | undefined>>(
    'plus-gallery-picture',
    SOMEONE,
    'neon-city',
    2,
  );
  expect(
    asked.some((entry) => entry.endsWith('/rpc/published_scene_file')),
  ).toBe(true);
});
