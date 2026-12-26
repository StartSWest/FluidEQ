/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * @jest-environment node
 */

/**
 * A scene with words in its 3D world goes out like any other: the server
 * reads words and signs them. What the app still guards is the file an export
 * writes: the server signs the world its own reader rebuilt, and a reader
 * that left an object out would sign the rest without a word, so a signed
 * copy holding fewer objects than were sent is never written.
 */

import type { IAccountConfig } from '../../../common/accountConfig';
import type { IScenePack } from '../../../common/scenePacks';
import type { ISceneWorld } from '../../../common/sceneWorld';
import { worldEntries, worldKeptWhole } from '../../../common/sceneWorldKept';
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
/** The same world as a reader that knows no words rebuilds it. */
const WITHOUT_WORDS = memberPack({
  world: worldOf({ nodes: [RAW_WORLD.nodes[0], { type: 'group' }] }),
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

  it('calls a world whole only when nothing it was sent is missing', () => {
    expect(worldKeptWhole(WITH_WORDS.world, WITH_WORDS.world)).toBe(true);
    expect(worldKeptWhole(WITH_WORDS.world, WITHOUT_WORDS.world)).toBe(false);
    // No world sent, none to lose.
    expect(worldKeptWhole(undefined, undefined)).toBe(true);
  });
});

describe('publishing a scene with words', () => {
  it('sends the pack with its words as it is, and takes the answer', async () => {
    // The receipt every submission gets: a yes without it is not one.
    const fetchImpl = jest.fn(async () =>
      fakeResponse(200, { review: 'pending' }),
    );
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

  it('reports a refused world the way any refused world is reported', async () => {
    const refused = (pack: IScenePack) =>
      publishScene(
        {
          config,
          accessToken: 'token',
          fetchImpl: jest.fn(async () =>
            fakeResponse(422, { error: 'refused', reason: 'world-dropped' }),
          ),
        },
        { termsVersion: 5, category: 'space', pack, picture: 'UklGRg==' },
      );
    // Words or not, the same answer: nothing about the words is singled out.
    expect(await refused(WITH_WORDS)).toEqual(await refused(memberPack()));
  });
});

describe('exporting a scene with words', () => {
  /** A server that signs `kept` whatever it was sent. */
  const signing = (sent: IScenePack, kept: IScenePack) =>
    signMemberScene({
      config,
      accessToken: 'token',
      pack: sent,
      termsVersion: 5,
      fetchImpl: jest.fn(async () =>
        fakeResponse(200, {
          envelope: signedEnvelope(memberPayload({ pack: kept })),
        }),
      ),
    });

  it('writes the file when the signed copy kept the words', async () => {
    expect(await signing(WITH_WORDS, WITH_WORDS)).toMatchObject({ ok: true });
  });

  // A reader that knows no words signs the world it rebuilt, words left out,
  // and says nothing: written to a file, the scene would lose them silently.
  it('writes no file from a signed copy that lost any object', async () => {
    expect(await signing(WITH_WORDS, WITHOUT_WORDS)).toEqual({
      ok: false,
      reason: 'refused',
    });
    const sent = memberPack({
      world: worldOf({ nodes: [RAW_WORLD.nodes[0], { type: 'group' }] }),
    });
    const lostMesh = memberPack({
      world: worldOf({ nodes: [{ type: 'group' }] }),
    });
    expect(await signing(sent, lostMesh)).toEqual({
      ok: false,
      reason: 'refused',
    });
  });
});
