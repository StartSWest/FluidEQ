/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * @jest-environment node
 */

/**
 * Words standing in a scene's 3D world reach a server that may not read them
 * yet. Until it does, the scene must never go out without its words and its
 * author told nothing: every way the server can say so ends in one plain
 * answer, and nothing is published or written.
 */

import type { IAccountConfig } from '../../../common/accountConfig';
import type { IScenePack } from '../../../common/scenePacks';
import type { ISceneWorld } from '../../../common/sceneWorld';
import { worldEntries, worldHasWords } from '../../../common/sceneWorldKept';
import normalizeSceneWorld from '../../../common/sceneWorldRead';
import { signMemberScene } from '../../../main/memberScenes/sharing';
import { publishScene } from '../../../main/plus/galleryPublishApi';
import {
  fakeResponse,
  memberPack,
  memberPayload,
  signedEnvelope,
} from '../../utils/memberSceneFixtures';

const config = {
  supabaseUrl: 'https://project.supabase.co',
  supabaseAnonKey: 'anon',
  apiUrl: 'https://project.supabase.co/functions/v1',
} as IAccountConfig;

const RAW_WORLD = {
  nodes: [
    { type: 'mesh', geometry: { kind: 'box' } },
    {
      type: 'group',
      children: [{ type: 'words', text: 'Night Drive', font: 'oswald' }],
    },
  ],
};

const worldOf = (raw: unknown): ISceneWorld => {
  const world = normalizeSceneWorld(raw, []);
  if (!world) {
    throw new Error('the world did not read');
  }
  return world;
};

const WITH_WORDS = memberPack({ world: worldOf(RAW_WORLD) });
/** The same world as a server that knows no words rebuilds it. */
const WITHOUT_WORDS = memberPack({
  world: worldOf({ nodes: [RAW_WORLD.nodes[0], { type: 'group' }] }),
});
/** A title alone over the scene's own sky. */
const WORDS_ONLY = memberPack({
  world: worldOf({ nodes: [{ type: 'words', text: 'NIGHT DRIVE' }] }),
});

describe('a world’s objects, counted', () => {
  it('counts every object at any depth, as the server counts them', () => {
    expect(worldEntries(RAW_WORLD)).toBe(3);
    expect(worldEntries(WITH_WORDS.world)).toBe(3);
    expect(worldEntries(WITHOUT_WORDS.world)).toBe(2);
    // Something that is no object still counts: the server counts it too.
    expect(worldEntries({ nodes: ['words', { children: [null] }] })).toBe(3);
    expect(worldEntries(undefined)).toBe(0);
    expect(worldEntries({ nodes: 'none' })).toBe(0);
  });

  it('finds words wherever they stand', () => {
    expect(worldHasWords(WITH_WORDS.world)).toBe(true);
    expect(worldHasWords(WITHOUT_WORDS.world)).toBe(false);
    expect(worldHasWords(undefined)).toBe(false);
  });
});

describe('publishing a scene with words', () => {
  const publish = (pack: IScenePack, status: number, body: unknown) =>
    publishScene(
      {
        config,
        accessToken: 'token',
        fetchImpl: jest.fn(async () => fakeResponse(status, body)),
      },
      { termsVersion: 5, category: 'space', pack, picture: 'UklGRg==' },
    );

  // A server whose reader knows no words rebuilds the world without them,
  // its digest no longer matches the app's, and it refuses before it signs
  // or keeps anything.
  it('says plainly that words cannot be published yet, when a server read the scene without them', async () => {
    expect(
      await publish(WITH_WORDS, 422, {
        error: 'refused',
        reason: 'pack_differs',
      }),
    ).toEqual({ ok: false, reason: 'world-words' });
    // The control: a scene with no words read differently is still that.
    expect(
      await publish(memberPack(), 422, {
        error: 'refused',
        reason: 'pack_differs',
      }),
    ).toEqual({ ok: false, reason: 'pack-differs' });
  });

  it('says the same when the server refuses a world it would lose words of', async () => {
    expect(
      await publish(WITH_WORDS, 422, {
        error: 'refused',
        reason: 'world-dropped',
      }),
    ).toEqual({ ok: false, reason: 'world-words' });
    expect(
      await publish(memberPack(), 422, {
        error: 'refused',
        reason: 'world-dropped',
      }),
    ).toEqual({ ok: false, reason: 'refused' });
  });

  // A server that knows no words reads a world of words alone as no world,
  // and refuses it as bad before comparing anything.
  it('says the same of a world made only of words', async () => {
    expect(
      await publish(WORDS_ONLY, 422, { error: 'refused', reason: 'bad-world' }),
    ).toEqual({ ok: false, reason: 'world-words' });
    expect(
      await publish(WITHOUT_WORDS, 422, {
        error: 'refused',
        reason: 'bad-world',
      }),
    ).toEqual({ ok: false, reason: 'refused' });
  });

  it('sends a pack with words as it is', async () => {
    const fetchImpl = jest.fn(async () => fakeResponse(200, {}));
    expect(
      await publishScene(
        { config, accessToken: 'token', fetchImpl },
        {
          termsVersion: 5,
          category: 'space',
          pack: WITH_WORDS,
          picture: 'UklGRg==',
        },
      ),
    ).toMatchObject({ ok: true });
    const [, init] = fetchImpl.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    const sent = JSON.parse(String(init.body)) as { pack: IScenePack };
    expect(sent.pack.world).toEqual(WITH_WORDS.world);
  });
});

describe('exporting a scene with words', () => {
  /** A server that signs `kept` whatever it was sent. */
  const signing = (kept: IScenePack) =>
    signMemberScene({
      config,
      accessToken: 'token',
      pack: WITH_WORDS,
      termsVersion: 5,
      fetchImpl: jest.fn(async () =>
        fakeResponse(200, {
          envelope: signedEnvelope(memberPayload({ pack: kept })),
        }),
      ),
    });

  // A server whose reader knows no words signs the world it rebuilt, words
  // left out, and says nothing: written to a file, the scene would lose
  // them silently.
  it('writes no file without the words, and says plainly why', async () => {
    expect(await signing(WITHOUT_WORDS)).toEqual({
      ok: false,
      reason: 'world-words',
    });
    expect(await signing(WITH_WORDS)).toMatchObject({ ok: true });
  });

  it('says the same when the server refuses a world it would lose words of', async () => {
    const refused = await signMemberScene({
      config,
      accessToken: 'token',
      pack: WITH_WORDS,
      termsVersion: 5,
      fetchImpl: jest.fn(async () =>
        fakeResponse(422, { error: 'refused', reason: 'world-dropped' }),
      ),
    });
    expect(refused).toEqual({ ok: false, reason: 'world-words' });
    const wordsOnly = await signMemberScene({
      config,
      accessToken: 'token',
      pack: WORDS_ONLY,
      termsVersion: 5,
      fetchImpl: jest.fn(async () =>
        fakeResponse(422, { error: 'refused', reason: 'bad-world' }),
      ),
    });
    expect(wordsOnly).toEqual({ ok: false, reason: 'world-words' });
  });

  it('refuses a signed copy that lost any other object too, without blaming words', async () => {
    const sent = memberPack({
      world: worldOf({ nodes: [RAW_WORLD.nodes[0], { type: 'group' }] }),
    });
    const lostMesh = memberPack({
      world: worldOf({ nodes: [{ type: 'group' }] }),
    });
    const outcome = await signMemberScene({
      config,
      accessToken: 'token',
      pack: sent,
      termsVersion: 5,
      fetchImpl: jest.fn(async () =>
        fakeResponse(200, {
          envelope: signedEnvelope(memberPayload({ pack: lostMesh })),
        }),
      ),
    });
    expect(outcome).toEqual({ ok: false, reason: 'refused' });
  });
});
