/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * @jest-environment node
 */

import { createHash } from 'crypto';
import type { IAccountConfig } from '../../../common/accountConfig';
import { reviewPath, waitingFile } from '../../../main/plus/reviewApi';
import { fakeResponse, SOMEONE } from '../../utils/memberSceneFixtures';

/**
 * A submission's files come from R2 first, as every other scene file does
 * (server 0117): the review queue was the one read 2.6 still sent to
 * Storage. Each case names what the old path would have answered beside it.
 */

const SHA = 'a'.repeat(64);
const PATH = reviewPath(SOMEONE, 'neon-city', SHA, 'scene.json');
const R2_TEXT = '{"scene":"waiting"}';
const BYTES = new TextEncoder().encode(R2_TEXT);
const R2_URL = 'https://media.example.r2.cloudflarestorage.com/link';

type TIssuer =
  | { state: 'ready'; sha256?: string }
  | { state: 'refused' }
  | { state: 'fallback' }
  | { status: number };

const setup = (issuer: TIssuer) => {
  // A config of its own per case: the media client remembers "not live" per config.
  const config = {
    supabaseUrl: 'https://project.supabase.co',
    supabaseAnonKey: 'anon',
    apiUrl: 'https://project.supabase.co/functions/v1',
  } as IAccountConfig;
  const asked: string[] = [];
  const fetchImpl = (async (input: string | URL) => {
    const url = String(input);
    asked.push(url);
    if (url.endsWith('/scene-media')) {
      if ('status' in issuer) {
        return fakeResponse(issuer.status, {});
      }
      const item =
        issuer.state === 'ready'
          ? {
              state: 'ready',
              url: R2_URL,
              bytes: BYTES.length,
              sha256:
                issuer.sha256 ??
                createHash('sha256').update(BYTES).digest('hex'),
            }
          : { state: issuer.state };
      return fakeResponse(200, { live: true, items: [item] });
    }
    if (url === R2_URL) {
      return fakeResponse(200, R2_TEXT);
    }
    if (
      url.includes(`/storage/v1/object/authenticated/member-scenes/${PATH}`)
    ) {
      return fakeResponse(200, '{"from":"storage"}');
    }
    return fakeResponse(404, null);
  }) as unknown as typeof fetch;
  return { auth: { config, accessToken: 'token', fetchImpl }, asked };
};

const storageAsked = (asked: string[]) =>
  asked.some((url) => url.includes('/storage/v1/'));

it('reads a waiting file from R2 and never asks Storage', async () => {
  const { auth, asked } = setup({ state: 'ready' });
  const file = await waitingFile(auth, PATH, 1024);
  expect(file.ok && new TextDecoder().decode(file.bytes)).toBe(R2_TEXT);
  expect(storageAsked(asked)).toBe(false);
});

it('reads Storage when R2 does not hold the file yet', async () => {
  const { auth, asked } = setup({ state: 'fallback' });
  const file = await waitingFile(auth, PATH, 1024);
  expect(file.ok && new TextDecoder().decode(file.bytes)).toBe(
    '{"from":"storage"}',
  );
  expect(storageAsked(asked)).toBe(true);
});

it('reads Storage from a server without the link issuer', async () => {
  const { auth } = setup({ status: 404 });
  const file = await waitingFile(auth, PATH, 1024);
  expect(file.ok).toBe(true);
});

it('reads Storage when R2 hands over bytes that are not the recorded ones', async () => {
  const { auth, asked } = setup({ state: 'ready', sha256: 'b'.repeat(64) });
  const file = await waitingFile(auth, PATH, 1024);
  expect(file.ok && new TextDecoder().decode(file.bytes)).toBe(
    '{"from":"storage"}',
  );
  expect(storageAsked(asked)).toBe(true);
});

it('calls a refusal changed, as Storage’s 400/404 is, and never falls back', async () => {
  const { auth, asked } = setup({ state: 'refused' });
  const file = await waitingFile(auth, PATH, 1024);
  expect(file).toEqual({ ok: false, reason: 'changed' });
  expect(storageAsked(asked)).toBe(false);
});

it('keeps a used-up allowance used up', async () => {
  const { auth, asked } = setup({ status: 429 });
  const file = await waitingFile(auth, PATH, 1024);
  expect(file.ok).toBe(false);
  expect(storageAsked(asked)).toBe(false);
});
