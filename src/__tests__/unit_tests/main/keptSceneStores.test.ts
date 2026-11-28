/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Both scene stores hold a scene's latest version and nothing else (Ivan,
 * 2026-11-28: "only last version can be loaded"): an update replaces the
 * copy it updates without keeping it, and the older copies FluidEQ 2.4 and
 * 2.5 kept beside each scene are taken away when the store opens.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { generateKeyPairSync, sign } from 'crypto';
import { createMemberSceneStore } from '../../../main/memberScenes/store';
import { createScenePackStore } from '../../../main/scenePackStore';
import { trustScenePackKeyForTesting } from '../../../main/scenePackVerify';
import {
  memberPack,
  memberPayload,
  signedEnvelope,
  SOMEONE,
} from '../../utils/memberSceneFixtures';

jest.mock('electron', () => ({
  safeStorage: jest.requireActual('../../utils/sceneStorageCipher')
    .sceneStorageCipher,
}));

const { publicKey, privateKey } = generateKeyPairSync('ed25519');
trustScenePackKeyForTesting('kept-test', publicKey);

/** FluidEQ's own scene, signed, at `version`. */
const officialListing = (version: number) => {
  const bytes = Buffer.from(JSON.stringify(memberPack({ version })));
  return {
    id: 'neon-city',
    version,
    envelope: {
      schema: 1 as const,
      algorithm: 'ed25519' as const,
      keyId: 'kept-test',
      payload: bytes.toString('base64'),
      signature: sign(null, bytes, privateKey).toString('base64'),
    },
  };
};

const imported = (version: number) =>
  signedEnvelope(memberPayload({ pack: memberPack({ version }) }));

let root: string;
beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'kept-stores-'));
});
afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

/** A folder of older copies as an earlier FluidEQ left it beside `file`. */
const leaveOlderCopies = (file: string) => {
  fs.mkdirSync(`${file}.versions`, { recursive: true });
  fs.writeFileSync(path.join(`${file}.versions`, '1'), 'old');
  fs.writeFileSync(path.join(`${file}.versions`, '1.saved'), '');
};

const officialFile = () =>
  path.join(root, 'scene-packs', 'packs', 'neon-city.pack.enc');
const importedFile = () =>
  path.join(root, 'member-scenes', 'imported', SOMEONE, 'neon-city.json');

describe("FluidEQ's scenes", () => {
  it('play the latest version and keep no older one', () => {
    const store = createScenePackStore({ userDataDir: root });
    store.adopt([officialListing(1)]);
    store.adopt([officialListing(2)]);
    store.adopt([officialListing(3)]);
    expect(store.load('neon-city')?.version).toBe(3);
    expect(store.list().find(({ id }) => id === 'neon-city')?.version).toBe(3);
    expect(store.newestVersion('neon-city')).toBe(3);
    expect(fs.existsSync(officialFile())).toBe(true);
    expect(fs.existsSync(`${officialFile()}.versions`)).toBe(false);
  });

  it('take away the older copies an earlier FluidEQ kept, and still play the latest', () => {
    createScenePackStore({ userDataDir: root }).adopt([officialListing(2)]);
    leaveOlderCopies(officialFile());
    // The control: the folder is there before the store opens.
    expect(fs.existsSync(`${officialFile()}.versions`)).toBe(true);
    const store = createScenePackStore({ userDataDir: root });
    expect(fs.existsSync(`${officialFile()}.versions`)).toBe(false);
    expect(store.load('neon-city')?.version).toBe(2);
  });
});

describe('scenes another member made', () => {
  it('play the latest version and keep no older one', () => {
    const store = createMemberSceneStore({ userDataDir: root });
    store.saveImported(imported(1));
    store.saveImported(imported(2));
    expect(store.load(SOMEONE, 'neon-city')?.version).toBe(2);
    expect(
      store.list().find(({ packId }) => packId === 'neon-city')?.version,
    ).toBe(2);
    expect(fs.existsSync(importedFile())).toBe(true);
    expect(fs.existsSync(`${importedFile()}.versions`)).toBe(false);
  });

  it('take away the older copies an earlier FluidEQ kept, and still play the latest', () => {
    createMemberSceneStore({ userDataDir: root }).saveImported(imported(2));
    leaveOlderCopies(importedFile());
    expect(fs.existsSync(`${importedFile()}.versions`)).toBe(true);
    const store = createMemberSceneStore({ userDataDir: root });
    expect(fs.existsSync(`${importedFile()}.versions`)).toBe(false);
    expect(store.load(SOMEONE, 'neon-city')?.version).toBe(2);
  });
});
