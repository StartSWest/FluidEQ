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
import type { IAccountConfig } from '../../../common/accountConfig';
import {
  downloadPicture,
  fetchEnvelope,
  type IAuthorised,
  listGallery,
  listPublished,
  MAX_PICTURE_BYTES,
  publishedPictureFile,
} from '../../../main/plus/galleryApi';
import {
  publishScene,
  unpublishScene,
} from '../../../main/plus/galleryPublishApi';
import { previewPackSha256 } from '../../../main/plus/scenePreviewApi';
import {
  fakeResponse,
  memberPack,
  memberPayload,
  signedEnvelope,
  SOMEONE,
  webpBytes,
} from '../../utils/memberSceneFixtures';

const config = {
  supabaseUrl: 'https://project.supabase.co',
  supabaseAnonKey: 'anon',
  apiUrl: 'https://project.supabase.co/functions/v1',
} as IAccountConfig;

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

/** A fetch that answers every request the same way, and remembers them. */
const answering = (response: Response) =>
  jest.fn(async (_input: string, _init?: RequestInit) => response);

const authWith = (fetchImpl: jest.Mock) => ({
  config,
  accessToken: 'token',
  // These existing cases describe a photo-only server, before immutable paths.
  fetchImpl: (async (input: string | URL, init?: RequestInit) =>
    String(input).endsWith('/rpc/published_scene_file')
      ? fakeResponse(404, {})
      : fetchImpl(input, init)) as typeof fetch,
});

describe('publication list failures', () => {
  it('accepts a real publication and a genuine empty response, but never silently drops a broken row', async () => {
    const publication = {
      ...row,
      published_at: row.updated_at,
      blocked: false,
    };
    expect(
      await listPublished(authWith(answering(fakeResponse(200, [])))),
    ).toEqual({ ok: true, scenes: [] });
    const valid = await listPublished(
      authWith(answering(fakeResponse(200, [publication]))),
    );
    expect(valid.ok && valid.scenes[0].sceneId).toBe('neon-city');
    expect(
      await listPublished(
        authWith(answering(fakeResponse(200, [publication, { broken: true }]))),
      ),
    ).toEqual({ ok: false, reason: 'server' });
  });
  it.each([
    [401, 'signed-out'],
    [403, 'forbidden'],
    [500, 'server'],
  ] as const)(
    'keeps a %s response distinct from a successful empty list',
    async (status, reason) => {
      const result = await listPublished(
        authWith(answering(fakeResponse(status, {}))),
      );
      expect(result).toEqual({ ok: false, reason });
    },
  );

  it('keeps a network exception distinct from server and permission errors', async () => {
    const fetchImpl = jest.fn().mockRejectedValue(new Error('connection lost'));
    expect(await listPublished(authWith(fetchImpl))).toEqual({
      ok: false,
      reason: 'offline',
    });
  });
});

describe('listing the gallery', () => {
  it('asks gallery_scenes with the member’s token and reads the rows', async () => {
    const fetchImpl = jest.fn(async () =>
      fakeResponse(200, [row, { junk: 1 }]),
    );
    const listed = await listGallery(authWith(fetchImpl), {
      sort: 'week',
      category: 'cities',
      query: 'neon',
      offset: 60,
    });
    expect(listed).toMatchObject({ ok: true, more: false });
    expect(listed.ok && listed.scenes.map((scene) => scene.sceneId)).toEqual([
      'neon-city',
    ]);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe('https://project.supabase.co/rest/v1/rpc/gallery_scenes');
    expect((init.headers as Record<string, string>).Authorization).toBe(
      'Bearer token',
    );
    expect(JSON.parse(String(init.body))).toMatchObject({
      p_category: 'cities',
      p_query: 'neon',
      p_sort: 'week',
      p_offset: 60,
    });
  });

  // "Not mine yet" goes to the server only when asked for: a server from
  // before the week's views refuses a parameter it does not know.
  it('sends the not-mine switch only when it is on', async () => {
    const fetchImpl = jest.fn(async () => fakeResponse(200, []));
    await listGallery(authWith(fetchImpl), { sort: 'week-new', notMine: true });
    await listGallery(authWith(fetchImpl), { sort: 'new' });
    const bodies = fetchImpl.mock.calls.map((call) =>
      JSON.parse(String((call as unknown as [string, RequestInit])[1].body)),
    );
    expect(bodies[0]).toMatchObject({ p_sort: 'week-new', p_not_mine: true });
    expect(bodies[1]).not.toHaveProperty('p_not_mine');
  });

  it('says there is more when a whole page came back', async () => {
    const page = Array.from({ length: 60 }, (_, index) => ({
      ...row,
      scene_id: `scene-${index}`,
    }));
    const fetchImpl = jest.fn(async () => fakeResponse(200, page));
    expect(
      await listGallery(authWith(fetchImpl), { sort: 'liked' }),
    ).toMatchObject({
      ok: true,
      more: true,
    });
  });

  it('tells a signed-out answer and no connection apart', async () => {
    expect(
      await listGallery(authWith(jest.fn(async () => fakeResponse(401, {}))), {
        sort: 'liked',
      }),
    ).toEqual({ ok: false, reason: 'signed-out' });
    expect(
      await listGallery(
        authWith(
          jest.fn(async () => {
            throw new Error('ECONNREFUSED');
          }),
        ),
        { sort: 'liked' },
      ),
    ).toEqual({ ok: false, reason: 'offline' });
  });

  it('asks once more at once when the connection dropped, and never when the server answered', async () => {
    // A kept-open connection reset after the computer slept: the second ask,
    // on a new one, is answered.
    const dropped = jest
      .fn()
      .mockImplementationOnce(async () => {
        throw new Error('ECONNRESET');
      })
      .mockImplementation(async () => fakeResponse(200, [row]));
    expect(
      await listGallery(authWith(dropped), { sort: 'liked' }),
    ).toMatchObject({ ok: true });
    expect(dropped).toHaveBeenCalledTimes(2);

    // Gone for good: two asks, then offline — not a third.
    const offline = jest.fn(async () => {
      throw new Error('ECONNREFUSED');
    });
    expect(await listGallery(authWith(offline), { sort: 'liked' })).toEqual({
      ok: false,
      reason: 'offline',
    });
    expect(offline).toHaveBeenCalledTimes(2);

    // The query ran out of time: asking again straight away is more of the
    // same load, so it is not asked again.
    const timedOut = jest.fn(async () =>
      fakeResponse(500, {
        code: '57014',
        message: 'canceling statement due to statement timeout',
      }),
    );
    expect(await listGallery(authWith(timedOut), { sort: 'liked' })).toEqual({
      ok: false,
      reason: 'server',
    });
    expect(timedOut).toHaveBeenCalledTimes(1);
  });
});

/** A scene's picture as the gallery's picture handler fetches it: where it
 * is, then the file. */
const fetchPicture = async (
  auth: IAuthorised,
  authorId: string,
  sceneId: string,
) => {
  const file = await publishedPictureFile(auth, authorId, sceneId);
  return file ? downloadPicture(auth, file) : undefined;
};

describe('a scene’s files', () => {
  it('reads a picture only when it is a WebP by its own header', async () => {
    const picture = webpBytes();
    expect(
      await fetchPicture(
        authWith(jest.fn(async () => fakeResponse(200, picture))),
        SOMEONE,
        'neon-city',
      ),
    ).toEqual(picture);
    expect(
      await fetchPicture(
        authWith(jest.fn(async () => fakeResponse(200, new Uint8Array(64)))),
        SOMEONE,
        'neon-city',
      ),
    ).toBeUndefined();
    expect(
      await fetchPicture(
        authWith(
          jest.fn(async () =>
            fakeResponse(200, webpBytes(MAX_PICTURE_BYTES + 1)),
          ),
        ),
        SOMEONE,
        'neon-city',
      ),
    ).toBeUndefined();
  });

  it('refuses a picture whose header promises more than a card decodes', async () => {
    const fetched = (bytes: Uint8Array) =>
      fetchPicture(
        authWith(jest.fn(async () => fakeResponse(200, bytes))),
        SOMEONE,
        'neon-city',
      );
    // A small file, and a gigabyte once decoded, in every window that shows it.
    expect(await fetched(webpBytes(64, 16383, 16383))).toBeUndefined();
    const animated = webpBytes(64);
    animated.set(new TextEncoder().encode('VP8X'), 12);
    new DataView(animated.buffer).setUint32(16, 10, true);
    animated[20] = 0x02;
    expect(await fetched(animated)).toBeUndefined();
    // The size the app publishes, and anything smaller, are still pictures.
    expect(await fetched(webpBytes(64, 1280, 720))).toBeDefined();
    expect(await fetched(webpBytes(64, 640, 360))).toBeDefined();
  });

  it('asks the private bucket with the member’s own token', async () => {
    const fetchImpl = answering(fakeResponse(200, webpBytes()));
    await fetchPicture(authWith(fetchImpl), SOMEONE, 'neon-city');
    expect(fetchImpl.mock.calls[0]?.[0]).toBe(
      `https://project.supabase.co/storage/v1/object/authenticated/member-scenes/${SOMEONE}/neon-city/picture.webp`,
    );
  });

  it('returns a scene file as an envelope, and nothing else as one', async () => {
    const envelope = signedEnvelope(memberPayload());
    expect(
      await fetchEnvelope(
        authWith(jest.fn(async () => fakeResponse(200, envelope))),
        SOMEONE,
        'neon-city',
      ),
    ).toEqual(envelope);
    expect(
      await fetchEnvelope(
        authWith(jest.fn(async () => fakeResponse(200, '<html>'))),
        SOMEONE,
        'neon-city',
      ),
    ).toBeUndefined();
  });
});

describe('publishing', () => {
  const publish = (status: number, body: unknown) =>
    publishScene(authWith(jest.fn(async () => fakeResponse(status, body))), {
      termsVersion: 4,
      category: 'cities',
      pack: memberPack(),
      picture: 'UklGRg==',
    });

  it('says each refusal in its own word', async () => {
    expect(await publish(409, { error: 'terms_outdated' })).toEqual({
      ok: false,
      reason: 'terms',
    });
    expect(await publish(403, { error: 'banned' })).toEqual({
      ok: false,
      reason: 'banned',
    });
    expect(await publish(403, { error: 'plus_required' })).toEqual({
      ok: false,
      reason: 'not-entitled',
    });
    expect(await publish(429, {})).toEqual({
      ok: false,
      reason: 'rate-limited',
    });
    // Two a month is not an hour's wait: told apart, so the answer can say
    // when it comes back instead of "try again shortly" to somebody who has
    // to wait weeks (server migration 0041).
    expect(await publish(429, { error: 'too_many_this_month' })).toEqual({
      ok: false,
      reason: 'too-many-this-month',
    });
    // The two the app has no sentence of its own for carry the server's
    // words, so the Studio can say what it answered.
    expect(await publish(422, {})).toEqual({
      ok: false,
      reason: 'refused',
      said: '422',
    });
    expect(
      await publish(500, { error: 'files_failed', reason: '<b>x</b>' }),
    ).toEqual({ ok: false, reason: 'server', said: '500 files_failed bxb' });
  });

  // A tester's 3.0 (2026-12-20): nothing on the server, and the app saying
  // the scene was out. A yes is a publication only with the receipt every
  // submission gets.
  it('counts a yes only with the receipt every submission gets', async () => {
    expect(await publish(200, { review: 'pending' })).toMatchObject({
      ok: true,
      review: 'pending',
    });
    // A server from before the review named what it published.
    expect(await publish(200, { published: {} })).toEqual({
      ok: true,
      kept: 'unsaid',
    });
    expect(await publish(200, {})).toEqual({
      ok: false,
      reason: 'no-receipt',
      said: '200',
    });
    // A page of its own from something in between: a string, not a receipt.
    expect(await publish(200, '<html>captive portal</html>')).toEqual({
      ok: false,
      reason: 'no-receipt',
      said: '200',
    });
    const unreadable: Response = {
      ...fakeResponse(200, {}),
      json: async () => {
        throw new SyntaxError('Unexpected token <');
      },
    };
    expect(
      await publishScene(authWith(jest.fn(async () => unreadable)), {
        termsVersion: 4,
        category: 'cities',
        pack: memberPack(),
        picture: 'UklGRg==',
      }),
    ).toEqual({ ok: false, reason: 'no-receipt', said: '200 unreadable' });
  });

  // The cap on scenes is `refused` on the wire, like a scene that fails a
  // check, and only its reason tells them apart. Read as `refused` it told a
  // maker with nothing wrong to fix what the Studio showed.
  it('tells a full gallery apart from a scene that was refused', async () => {
    expect(
      await publish(422, { error: 'refused', reason: 'too_many_scenes' }),
    ).toEqual({ ok: false, reason: 'too-many-scenes' });
    expect(await publish(422, { error: 'refused', reason: 'scene' })).toEqual({
      ok: false,
      reason: 'refused',
      said: '422 refused scene',
    });
  });

  // Server migration 0038: a scene on the block list takes no new version.
  it('says a scene taken down or deleted cannot take a new version', async () => {
    expect(await publish(409, { error: 'scene_taken_down' })).toEqual({
      ok: false,
      reason: 'taken-down',
    });
    expect(await publish(409, { error: 'scene_deleted' })).toEqual({
      ok: false,
      reason: 'deleted',
    });
  });

  // What the gallery kept is held against what was meant (Ivan, 2026-11-11:
  // "we cannot have missing data on publish").
  it('says what it means to publish, and reads what the gallery kept', async () => {
    const meant = previewPackSha256(memberPack());
    const fetchImpl = answering(
      fakeResponse(200, { published: {}, packSha256: meant }),
    );
    const outcome = await publishScene(authWith(fetchImpl), {
      termsVersion: 4,
      category: 'cities',
      pack: memberPack(),
      picture: 'UklGRg==',
    });
    expect(outcome).toEqual({ ok: true, kept: 'same' });
    const [, init] = fetchImpl.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(JSON.parse(String(init.body)).packSha256).toBe(meant);
    expect(meant).toMatch(/^[0-9a-f]{64}$/);
    // A service from before the check says nothing; one that kept another
    // scene says so. Neither is taken for "same".
    expect(await publish(200, { review: 'pending' })).toEqual({
      ok: true,
      review: 'pending',
      kept: 'unsaid',
    });
    expect(
      await publish(200, { published: {}, packSha256: '0'.repeat(64) }),
    ).toEqual({ ok: true, kept: 'differs' });
  });

  it('tells a scene the gallery read differently apart from one it refused', async () => {
    expect(
      await publish(422, { error: 'refused', reason: 'pack_differs' }),
    ).toEqual({ ok: false, reason: 'pack-differs' });
    // The control: any other refusal of the scene is still "refused".
    expect(await publish(422, { error: 'refused', reason: 'scene' })).toEqual({
      ok: false,
      reason: 'refused',
      said: '422 refused scene',
    });
  });

  it('sends the action, the terms and the category the member chose', async () => {
    const fetchImpl = answering(fakeResponse(200, {}));
    await publishScene(authWith(fetchImpl), {
      termsVersion: 4,
      category: 'space',
      pack: memberPack(),
      picture: 'UklGRg==',
    });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe(
      'https://project.supabase.co/functions/v1/publish-member-scene',
    );
    expect(JSON.parse(String(init.body))).toMatchObject({
      action: 'publish',
      termsVersion: 4,
      category: 'space',
      pack: { id: 'neon-city' },
    });
  });

  it('sends a second category only when the member chose one', async () => {
    const fetchImpl = answering(fakeResponse(200, {}));
    await publishScene(authWith(fetchImpl), {
      termsVersion: 4,
      category: 'cities',
      category2: 'water',
      pack: memberPack(),
      picture: 'UklGRg==',
    });
    await publishScene(authWith(fetchImpl), {
      termsVersion: 4,
      category: 'cities',
      pack: memberPack(),
      picture: 'UklGRg==',
    });
    const bodies = (
      fetchImpl.mock.calls as unknown as Array<[string, RequestInit]>
    ).map(([, init]) => JSON.parse(String(init.body)));
    expect(bodies[0]).toMatchObject({ category: 'cities', category2: 'water' });
    expect(bodies[1]).not.toHaveProperty('category2');
  });

  it('takes a scene down by its id alone', async () => {
    const fetchImpl = answering(fakeResponse(200, {}));
    expect(await unpublishScene(authWith(fetchImpl), 'neon-city')).toEqual({
      ok: true,
    });
    const init = fetchImpl.mock.calls[0]?.[1] as unknown as RequestInit;
    expect(JSON.parse(String(init.body))).toEqual({
      action: 'unpublish',
      sceneId: 'neon-city',
    });
  });
});

// Premium 0105: a block the admin chose answers `banned` with when it ends and
// what it covers; this app tells it apart from a ban, by the day it ends. The
// control is the same refusal from a server that names no end: a ban.
describe('a publishing block', () => {
  it('is told apart from a ban, with the day it ends and what it covers', async () => {
    const until = '2026-12-12T10:00:00+00:00';
    const outcomes = await Promise.all(
      (['scene', 'account'] as const).map((scope) =>
        unpublishScene(
          authWith(
            answering(
              fakeResponse(403, {
                error: 'banned',
                blockedUntil: until,
                blockScope: scope,
              }),
            ),
          ),
          'neon-city',
        ),
      ),
    );
    expect(outcomes).toEqual([
      { ok: false, reason: 'blocked-scene', blockedUntil: until },
      { ok: false, reason: 'blocked-account', blockedUntil: until },
    ]);
    const banned = answering(fakeResponse(403, { error: 'banned' }));
    expect(await unpublishScene(authWith(banned), 'neon-city')).toEqual({
      ok: false,
      reason: 'banned',
    });
    const nonsense = answering(
      fakeResponse(403, {
        error: 'banned',
        blockedUntil: 'soon',
        blockScope: 'scene',
      }),
    );
    expect(await unpublishScene(authWith(nonsense), 'neon-city')).toEqual({
      ok: false,
      reason: 'banned',
    });
  });
});

// Ivan, 2026-11-12: a scene is published under a name and an @handle; the
// server's refusal for an account with neither reads as its own failure.
describe('a publication from an account with no name or handle', () => {
  it('is told apart from every other conflict', async () => {
    const outcomes = await Promise.all(
      [{ error: 'identity_required' }, { error: 'scene_deleted' }].map((body) =>
        unpublishScene(
          authWith(answering(fakeResponse(409, body))),
          'neon-city',
        ),
      ),
    );
    expect(outcomes).toEqual([
      { ok: false, reason: 'identity-required' },
      { ok: false, reason: 'deleted' },
    ]);
  });
});
