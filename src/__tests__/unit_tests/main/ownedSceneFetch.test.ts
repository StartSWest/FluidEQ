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
import { createOwnedSceneCache } from '../../../main/plus/ownedSceneCache';
import { createOwnedSceneFetch } from '../../../main/plus/ownedSceneFetch';
import { openMemberEnvelope } from '../../../main/memberScenes/sharing';
import * as galleryApi from '../../../main/plus/galleryApi';
import type { IScenePackEnvelope } from '../../../common/scenePacks';

jest.mock('../../../main/memberScenes/sharing', () => ({
  openMemberEnvelope: jest.fn(),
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
