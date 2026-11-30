/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * @jest-environment node
 */

/**
 * A scene's type on the wire (fluideq-premium 0130; Ivan, 2026-11-29:
 * "scenes created for FluidEQ inside fluid needs to have a type so we can
 * filter out those"): the Studio stamps what it publishes as FluidEQ's, the
 * gallery is asked for one type when the window wants one, and a server from
 * before the type — which FluidEQ 2.6 can meet before 0130 is deployed — is
 * asked as it always was and keeps the gallery whole.
 */

import type { IAccountConfig } from '../../../common/accountConfig';
import { parseGalleryRow } from '../../../common/plusGallery';
import { listGallery } from '../../../main/plus/galleryApi';
import { publishScene } from '../../../main/plus/galleryPublishApi';
import {
  fakeResponse,
  memberPack,
  SOMEONE,
} from '../../utils/memberSceneFixtures';

const row = {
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
};

/**
 * Each case its own server, by address: what one server answered about types
 * is remembered for it alone.
 */
let servers = 0;
const authWith = (fetchImpl: jest.Mock) => {
  servers += 1;
  return {
    config: {
      supabaseUrl: `https://kind-${servers}.supabase.co`,
      supabaseAnonKey: 'anon',
      apiUrl: `https://kind-${servers}.supabase.co/functions/v1`,
    } as IAccountConfig,
    accessToken: 'token',
    fetchImpl: fetchImpl as unknown as typeof fetch,
  };
};

const bodiesOf = (fetchImpl: jest.Mock) =>
  (fetchImpl.mock.calls as unknown as Array<[string, RequestInit]>).map(
    ([, init]) => JSON.parse(String(init.body)) as Record<string, unknown>,
  );

/** What PostgREST answers for a call no `gallery_scenes` takes. */
const noSuchArguments = () =>
  fakeResponse(404, {
    code: 'PGRST202',
    message:
      'Could not find the function public.gallery_scenes(p_kind, ...) in the schema cache',
  });

describe('a gallery row’s type', () => {
  it('marks a wallpaper only when the row says exactly that', () => {
    expect(parseGalleryRow({ ...row, kind: 'wallpaper' })?.wallpaper).toBe(
      true,
    );
    // Controls: FluidEQ's word, no word (every server before 0130), and
    // words that are not the type all read as a scene made for FluidEQ.
    ['fluideq', undefined, null, 'Wallpaper', 'video'].forEach((kind) => {
      const scene = parseGalleryRow({ ...row, kind });
      expect(scene).toBeDefined();
      expect(scene).not.toHaveProperty('wallpaper');
    });
  });

  // fluideq-premium 0132 (Ivan, 2026-11-29: "this was not made for FluidEQ,
  // I unticked that check when creating the project"): an official publisher
  // publishing from FluidWallpapers makes an official wallpaper.
  it('marks one of FluidEQ’s own scenes as a wallpaper when its row says so', () => {
    const officialRow = {
      ...row,
      author_id: '00000000-0000-4000-8000-000000000001',
      official: true,
    };
    const wallpaper = parseGalleryRow({ ...officialRow, kind: 'wallpaper' });
    expect(wallpaper?.official).toBe(true);
    expect(wallpaper?.wallpaper).toBe(true);
    // Controls: an official row that says FluidEQ, or nothing (a server
    // before 0132 says 'fluideq'; one before 0130 says nothing), is FluidEQ's.
    ['fluideq', undefined].forEach((kind) => {
      const scene = parseGalleryRow({ ...officialRow, kind });
      expect(scene?.official).toBe(true);
      expect(scene).not.toHaveProperty('wallpaper');
    });
  });
});

describe('asking the gallery for one type', () => {
  it('sends the type only when one is asked for, and says the rows carry types', async () => {
    const fetchImpl = jest.fn(async () =>
      fakeResponse(200, [{ ...row, kind: 'fluideq' }]),
    );
    const auth = authWith(fetchImpl);
    const typed = await listGallery(auth, { sort: 'new', kind: 'fluideq' });
    const every = await listGallery(auth, { sort: 'new' });
    const [first, second] = bodiesOf(fetchImpl);
    expect(first).toMatchObject({ p_sort: 'new', p_kind: 'fluideq' });
    expect(second).not.toHaveProperty('p_kind');
    expect(typed).toMatchObject({ ok: true, typed: true });
    expect(every).toMatchObject({ ok: true, typed: true });
  });

  it('says nothing of types for rows that carry none', async () => {
    const fetchImpl = jest.fn(async () => fakeResponse(200, [row]));
    const outcome = await listGallery(authWith(fetchImpl), { sort: 'new' });
    expect(outcome.ok).toBe(true);
    expect(outcome).not.toHaveProperty('typed');
  });

  it('asks a server from before the type again without it, and never sends it there again', async () => {
    const fetchImpl = jest.fn(async (_input: string, init?: RequestInit) =>
      String(init?.body).includes('p_kind')
        ? noSuchArguments()
        : fakeResponse(200, [row]),
    );
    const auth = authWith(fetchImpl);
    const first = await listGallery(auth, { sort: 'new', kind: 'fluideq' });
    // Every scene on such a server is FluidEQ's: the whole gallery comes back.
    expect(first).toMatchObject({ ok: true });
    expect(first.ok && first.scenes.map((scene) => scene.sceneId)).toEqual([
      'neon-city',
    ]);
    await listGallery(auth, { sort: 'liked', kind: 'fluideq' });
    const bodies = bodiesOf(fetchImpl);
    expect(bodies.map((body) => 'p_kind' in body)).toEqual([
      true,
      false,
      false,
    ]);
  });

  it('answers a wallpapers-only question from a server before the type with no scenes', async () => {
    const fetchImpl = jest.fn(async (_input: string, init?: RequestInit) =>
      String(init?.body).includes('p_kind')
        ? noSuchArguments()
        : fakeResponse(200, [row]),
    );
    const auth = authWith(fetchImpl);
    // Learned on the first ask, as the gallery's own question teaches it.
    await listGallery(auth, { sort: 'new', kind: 'fluideq' });
    const calls = fetchImpl.mock.calls.length;
    expect(await listGallery(auth, { sort: 'new', kind: 'wallpaper' })).toEqual(
      { ok: true, scenes: [], more: false },
    );
    expect(fetchImpl.mock.calls).toHaveLength(calls);
  });

  it('reports any other refusal as it was, and keeps sending the type', async () => {
    const fetchImpl = jest.fn(async () =>
      fakeResponse(404, { code: 'PGRST116', message: 'something else' }),
    );
    const auth = authWith(fetchImpl);
    expect(await listGallery(auth, { sort: 'new', kind: 'fluideq' })).toEqual({
      ok: false,
      reason: 'server',
    });
    await listGallery(auth, { sort: 'new', kind: 'fluideq' });
    // Control for the case above: this refusal is not the server lacking the
    // type, so nothing is asked again without it and nothing is remembered.
    expect(bodiesOf(fetchImpl).map((body) => 'p_kind' in body)).toEqual([
      true,
      true,
    ]);
  });
});

describe('publishing from the Studio', () => {
  it('stamps every scene it publishes as made for FluidEQ, outside the signed pack', async () => {
    const fetchImpl = jest.fn(async () => fakeResponse(200, {}));
    await publishScene(authWith(fetchImpl), {
      termsVersion: 5,
      category: 'space',
      pack: memberPack(),
      picture: 'UklGRg==',
    });
    const [body] = bodiesOf(fetchImpl);
    expect(body).toMatchObject({ action: 'publish', kind: 'fluideq' });
    expect(body.pack).not.toHaveProperty('kind');
  });

  it('keeps a FluidWallpapers wallpaper a wallpaper when it is published from here', async () => {
    const fetchImpl = jest.fn(async () => fakeResponse(200, {}));
    await publishScene(authWith(fetchImpl), {
      kind: 'wallpaper',
      termsVersion: 5,
      category: 'space',
      pack: memberPack(),
      picture: 'UklGRg==',
    });
    const [body] = bodiesOf(fetchImpl);
    expect(body).toMatchObject({ action: 'publish', kind: 'wallpaper' });
    expect(body.pack).not.toHaveProperty('kind');
  });
});
