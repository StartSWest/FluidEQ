/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * An owner's scene file, downloaded once per publication and then read from
 * disk in every later session (`plus/ownedSceneFetch.ts`,
 * `plus/ownedSceneCache.ts`), verified the same way whichever it came from.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  createOwnedSceneCache,
  dropOwnedScenes,
} from '../../../main/plus/ownedSceneCache';
import { createOwnedSceneFetch } from '../../../main/plus/ownedSceneFetch';
import { openMemberEnvelope } from '../../../main/memberScenes/sharing';
import * as galleryApi from '../../../main/plus/galleryApi';
import type { IScenePackEnvelope } from '../../../common/scenePacks';

jest.mock('../../../main/memberScenes/sharing', () => ({
  openMemberEnvelope: jest.fn(),
}));

/** A cipher whose output holds nothing of what went in, as the system's does. */
const mockCipher = { available: true };
const mockTurned = (bytes: Buffer) =>
  Buffer.from(bytes.map((byte) => 255 - byte));
jest.mock('electron', () => ({
  safeStorage: {
    isEncryptionAvailable: () => mockCipher.available,
    getSelectedStorageBackend: () => 'gnome_libsecret',
    encryptString: (text: string) => mockTurned(Buffer.from(text, 'utf8')),
    decryptString: (bytes: Buffer) => mockTurned(bytes).toString('utf8'),
  },
}));

const AUTHOR = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';

const envelopeOf = (marker: string): IScenePackEnvelope => ({
  schema: 1,
  keyId: 'member-test',
  algorithm: 'ed25519',
  payload: Buffer.from(marker).toString('base64'),
  signature: 'c2lnbmF0dXJl',
});

/** The member key vouches for whatever these envelopes say they are. */
const opened = (version: number) => ({
  author: { id: AUTHOR },
  pack: { id: 'aurora', version },
});

let dir: string;
let download: jest.SpyInstance;

beforeEach(() => {
  mockCipher.available = true;
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-owned-'));
  download = jest.spyOn(galleryApi, 'fetchEnvelope');
  (openMemberEnvelope as jest.Mock).mockImplementation(
    (envelope: IScenePackEnvelope) =>
      opened(Number(Buffer.from(envelope.payload, 'base64').toString())),
  );
});

afterEach(() => {
  download.mockRestore();
  fs.rmSync(dir, { recursive: true, force: true });
});

const access = {
  auth: async () => ({
    config: {
      supabaseUrl: 'https://p.supabase.co',
      supabaseAnonKey: 'a',
    } as never,
    accessToken: 't',
  }),
};

const session = () =>
  createOwnedSceneFetch({ access, cache: createOwnedSceneCache(dir) });

it('downloads a publication once; a later session reads it from disk', async () => {
  download.mockResolvedValue(envelopeOf('3'));
  const asked = { version: 3, revision: '2026-11-29T10:00:00Z' };
  const first = await session().member(AUTHOR, 'aurora', asked);
  expect(first).toMatchObject({ payload: { pack: { version: 3 } } });
  const later = await session().member(AUTHOR, 'aurora', asked);
  expect(later).toMatchObject({ payload: { pack: { version: 3 } } });
  expect(download).toHaveBeenCalledTimes(1);
  // The control: a new publication is a new copy, downloaded.
  download.mockResolvedValue(envelopeOf('4'));
  await session().member(AUTHOR, 'aurora', { version: 4, revision: 'x' });
  expect(download).toHaveBeenCalledTimes(2);
});

it('keeps nothing under a version the file is not', async () => {
  download.mockResolvedValue(envelopeOf('4'));
  await session().member(AUTHOR, 'aurora', { version: 3, revision: 'r' });
  await session().member(AUTHOR, 'aurora', { version: 3, revision: 'r' });
  expect(download).toHaveBeenCalledTimes(2);
});

it('refuses a kept file the member key no longer vouches for, and downloads instead', async () => {
  download.mockResolvedValue(envelopeOf('3'));
  const asked = { version: 3, revision: 'r' };
  await session().member(AUTHOR, 'aurora', asked);
  (openMemberEnvelope as jest.Mock).mockImplementationOnce(() => undefined);
  await session().member(AUTHOR, 'aurora', asked);
  expect(download).toHaveBeenCalledTimes(2);
});

describe('what is kept on disk', () => {
  const asked = { version: 3, revision: '2026-11-29T10:00:00Z' };
  const files = () => fs.readdirSync(dir);

  it('cannot be read as a scene by anything else', async () => {
    download.mockResolvedValue(envelopeOf('3'));
    await session().member(AUTHOR, 'aurora', asked);
    expect(files()).toHaveLength(1);
    const written = fs.readFileSync(path.join(dir, files()[0]));
    expect(written.includes('ed25519')).toBe(false);
    // The control: that word is in the scene, and the cipher gives it back.
    expect(mockTurned(written).toString('utf8')).toContain('ed25519');
  });

  it('does not keep what 3.1 and earlier left in the open', async () => {
    fs.writeFileSync(
      path.join(dir, 'old.scene'),
      JSON.stringify(envelopeOf('3')),
    );
    // Only started: nothing is previewed. A read waits for what the start does.
    await createOwnedSceneCache(dir).read('never kept');
    expect(files()).toEqual([]);
  });

  it('keeps nothing where the system has no cipher, and loses nothing it cannot open for now', async () => {
    download.mockResolvedValue(envelopeOf('3'));
    await session().member(AUTHOR, 'aurora', asked);
    const [kept] = files();
    mockCipher.available = false;
    await session().member(AUTHOR, 'aurora', asked);
    await session().member(AUTHOR, 'aurora', { ...asked, version: 4 });
    expect(files()).toEqual([kept]);

    mockCipher.available = true;
    download.mockClear();
    await session().member(AUTHOR, 'aurora', asked);
    expect(download).not.toHaveBeenCalled();
  });

  it('goes with Plus', async () => {
    download.mockResolvedValue(envelopeOf('3'));
    await session().member(AUTHOR, 'aurora', asked);
    fs.writeFileSync(path.join(dir, 'other.txt'), 'not a scene');
    await dropOwnedScenes(dir);
    expect(files()).toEqual(['other.txt']);
    await expect(
      dropOwnedScenes(path.join(dir, 'never-made')),
    ).resolves.toBeUndefined();
  });
});
