/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The Store's pictures kept on disk between sessions (Ivan, 2026-12-13:
 * "are we caching the elements like in scenes to free the server each time
 * user navigates to the page?"). A picture seen once is read from disk in
 * every later session and never asked of the server again; one never seen
 * is fetched once and written down.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { parseLibraryMediaUrl } from '../../../common/library/mediaUrl';
import type { IDiskCache } from '../../../main/plus/boundedDiskCache';
import { createLookPreviewDiskCache } from '../../../main/plus/lookPreviewDiskCache';
import { createLookStore } from '../../../main/plus/lookStore';
import lookFilesInMemory from '../../utils/lookFilesInMemory';

const ME = '00000000-0000-4000-8000-000000000001';
// A WebP's first twelve bytes and a body: what a Store picture is.
const WEBP = new Uint8Array([
  ...Buffer.from('RIFF'),
  40,
  0,
  0,
  0,
  ...Buffer.from('WEBP'),
  ...new Array(40).fill(7),
]);

const store = (previewDisk: IDiskCache | undefined, asked: string[]) =>
  createLookStore({
    appVersion: '3.2.0',
    config: {
      supabaseUrl: 'https://looks.test',
      supabaseAnonKey: 'anon',
      apiUrl: 'https://looks.test/functions/v1',
    },
    session: {
      state: () => ({ identity: { id: ME } }) as never,
      accessToken: () => Promise.resolve('access-token'),
    },
    entitlement: {
      status: () => ({ state: 'none' }),
      subscribe: () => () => undefined,
    },
    store: {
      available: () => false,
      clear: () => undefined,
      read: () => undefined,
      write: () => undefined,
    },
    files: lookFilesInMemory(),
    verify: () => undefined,
    media: async (_auth, item) => {
      asked.push('lookPreview' in item ? item.lookPreview : '?');
      return { kind: 'bytes', bytes: WEBP };
    },
    ...(previewDisk ? { previewDisk } : {}),
  });

let dir = '';
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'look-pictures-'));
});
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

describe("the Store's pictures between sessions", () => {
  it('fetches a picture once, and reads it from disk in the next session', async () => {
    const asked: string[] = [];
    const first = store(createLookPreviewDiskCache(dir), asked);
    const url = await first.preview('knob-alu', 'bf83acda03ce');
    // Where the picture is, not the picture: the file is there already.
    const address = parseLibraryMediaUrl(url ?? '');
    expect(address).toMatchObject({ kind: 'picture', shelf: 'looks' });
    expect(fs.readdirSync(dir)).toEqual([`${address?.id}.webp`]);
    expect(asked).toHaveLength(1);

    // A new session: a new store, the same folder.
    const next = store(createLookPreviewDiskCache(dir), asked);
    expect(await next.preview('knob-alu', 'bf83acda03ce')).toBe(url);
    expect(asked).toHaveLength(1);
  });

  // The control: with no disk, every session asks again.
  it('asks again in every session without a disk', async () => {
    const asked: string[] = [];
    const url = await store(undefined, asked).preview(
      'knob-alu',
      'bf83acda03ce',
    );
    // With nowhere to point the page, it is handed the picture itself.
    expect(url?.startsWith('data:image/webp;base64,')).toBe(true);
    await store(undefined, asked).preview('knob-alu', 'bf83acda03ce');
    expect(asked).toHaveLength(2);
  });

  it('never returns a file that is not a picture, and fetches it again', async () => {
    const disk = createLookPreviewDiskCache(dir);
    await disk.write('knob-alu/bf83acda03ce', new Uint8Array([1, 2, 3]));
    const asked: string[] = [];
    const url = await store(disk, asked).preview('knob-alu', 'bf83acda03ce');
    expect(parseLibraryMediaUrl(url ?? '')).toMatchObject({ shelf: 'looks' });
    expect(await disk.read('knob-alu/bf83acda03ce')).toEqual(WEBP);
    expect(asked).toHaveLength(1);
  });
});
