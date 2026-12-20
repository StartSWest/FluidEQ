/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IAccountConfig } from '../../../common/accountConfig';
import { memberLookId } from '../../../common/memberScenes';
import { premiumLookId } from '../../../common/scenePacks';
import type { ISceneStore } from '../../../common/sceneStore';
import {
  createSceneOwnership,
  type ISceneStoreRecord,
} from '../../../main/plus/sceneOwnership';

// Ivan, 2026-11-29: somebody takes the free scene on one account, makes a
// second account for another free scene, and the first account's scenes are
// still on this computer. They must never open under the second account. Every
// gate in main (the graph's load, member scenes, the desktop background, the
// desk lights) asks `owns`, so this is where it is held: what a record on disk
// says belongs to the account it was written for, and to nobody else, offline
// included.

const FIRST = '4f1c2b9e-8d3a-4e7b-9c11-2a6f0d5e7b30';
const SECOND = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
const CONFIG = {
  supabaseUrl: 'https://example.supabase.co',
  supabaseAnonKey: 'anon-key',
  apiUrl: 'https://example.supabase.co/functions/v1',
} as unknown as IAccountConfig;

const FREE_SCENE = premiumLookId('aurora');
const OWN_SCENE = memberLookId(FIRST, 'neon-city');

const storeOf = (owned: string[]): ISceneStore => ({
  balance: 0,
  starterClaimed: true,
  owned,
  packs: [],
});

/**
 * The first account's record already on disk, whoever is signed in now, and a
 * server that never answers: what is decided is decided from the disk alone.
 */
const ownershipFor = (signedIn: { id: string | undefined }) => {
  let record: ISceneStoreRecord | undefined = {
    userId: FIRST,
    store: storeOf([FREE_SCENE]),
  };
  return createSceneOwnership({
    config: CONFIG,
    session: {
      state: () =>
        (signedIn.id ? { identity: { id: signedIn.id } } : {}) as never,
      accessToken: () => Promise.reject(new Error('offline')),
    },
    entitlement: {
      status: () => ({ state: 'none' }) as never,
      subscribe: () => () => undefined,
    },
    onIdentityChange: () => () => undefined,
    store: {
      available: () => true,
      clear: () => {
        record = undefined;
      },
      read: () => record,
      write: (value) => {
        record = value;
      },
    },
    fetchImpl: (() => Promise.reject(new Error('offline'))) as typeof fetch,
  });
};

describe('scenes on this computer belong to the account that got them', () => {
  // POSITIVE CONTROL: the account that got them plays them, offline.
  it('plays the first account its free scene and its own scene', () => {
    const ownership = ownershipFor({ id: FIRST });
    expect(ownership.owns(FREE_SCENE)).toBe(true);
    expect(ownership.owns(OWN_SCENE)).toBe(true);
  });

  it('never plays them to a second account on the same computer', () => {
    const ownership = ownershipFor({ id: SECOND });
    expect(ownership.owns(FREE_SCENE)).toBe(false);
    expect(ownership.owns(OWN_SCENE)).toBe(false);
  });

  it('never plays them to nobody signed in', () => {
    const ownership = ownershipFor({ id: undefined });
    expect(ownership.owns(FREE_SCENE)).toBe(false);
    expect(ownership.owns(OWN_SCENE)).toBe(false);
  });

  it('follows the account as it changes, both ways', () => {
    const signedIn: { id: string | undefined } = { id: FIRST };
    const ownership = ownershipFor(signedIn);
    expect(ownership.owns(FREE_SCENE)).toBe(true);
    signedIn.id = SECOND;
    expect(ownership.owns(FREE_SCENE)).toBe(false);
    signedIn.id = FIRST;
    expect(ownership.owns(FREE_SCENE)).toBe(true);
  });
});
