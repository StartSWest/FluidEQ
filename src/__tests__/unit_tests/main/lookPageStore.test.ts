/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The pages a theme draws whole: what its pack may name, and that nothing
 * reaches the window but the very bytes it names. The switch on the server
 * and every kind of failure end in the same place, FluidEQ's own page.
 */

import { createHash } from 'crypto';
import type { ILookPack } from '../../../common/lookPack';
import {
  MAX_LOOK_PAGE_BYTES,
  lookPageFile,
  readLookPages,
} from '../../../common/lookPages';
import { createLookPageStore } from '../../../main/plus/lookPageStore';
import type {
  TSceneMediaItem,
  TSceneMediaOutcome,
} from '../../../main/plus/sceneMediaApi';

const bytesOf = (text: string) => new Uint8Array(Buffer.from(text));
const fileOf = (text: string) => ({
  sha256: createHash('sha256').update(text).digest('hex'),
  bytes: Buffer.byteLength(text),
});

const FIRST = ['front-column', 'front-wave', 'main-eq', 'graph-eq'];
const PAGES = [...FIRST, 'master', 'curve'];

const list = {
  schema: 1,
  pages: Object.fromEntries(PAGES.map((page) => [page, fileOf(page)])),
  frame: fileOf('frame'),
};

describe('readLookPages', () => {
  it('reads what a pack names', () => {
    const read = readLookPages(list);
    expect(Object.keys(read?.pages ?? {})).toEqual(PAGES);
    expect(read?.frame).toEqual(fileOf('frame'));
  });

  it('drops a row it cannot read and keeps the others', () => {
    const read = readLookPages({
      ...list,
      pages: {
        master: fileOf('master'),
        '../../escape': fileOf('escape'),
        curve: { sha256: 'short', bytes: 5 },
        eq: { ...fileOf('eq'), bytes: MAX_LOOK_PAGE_BYTES + 1 },
      },
    });
    expect(Object.keys(read?.pages ?? {})).toEqual(['master']);
  });

  it('is nothing for a list of another schema, or one with no page left', () => {
    expect(readLookPages({ ...list, schema: 2 })).toBeUndefined();
    expect(readLookPages({ ...list, pages: {} })).toBeUndefined();
    expect(readLookPages(undefined)).toBeUndefined();
  });

  it('finds no page by a name every object has', () => {
    const read = readLookPages(list);
    expect(read && lookPageFile(read, 'constructor')).toBeUndefined();
    // The control: a page it does name.
    expect(read && lookPageFile(read, 'master')).toEqual(fileOf('master'));
  });
});

const storeWith = (
  answer: (page: string) => TSceneMediaOutcome,
  { signedIn = true, named = true } = {},
) => {
  const kept = new Map<string, Uint8Array>();
  const asked: string[] = [];
  const pack = {
    id: 'synthwave',
    devices: named ? readLookPages(list) : undefined,
  } as unknown as ILookPack;
  const store = createLookPageStore({
    packOf: async (id) => (id === 'synthwave' ? pack : undefined),
    auth: async () =>
      signedIn
        ? ({ accessToken: 'token' } as unknown as Awaited<
            ReturnType<Parameters<typeof createLookPageStore>[0]['auth']>
          >)
        : undefined,
    media: async (_auth, item: TSceneMediaItem) => {
      const page = 'lookPage' in item ? item.lookPage.split('/')[1] : '';
      asked.push(page);
      return answer(page);
    },
    disk: {
      read: async (key) => kept.get(key),
      write: async (key, bytes) => {
        kept.set(key, bytes);
      },
    },
    open: (bytes) => {
      const code = Buffer.from(bytes).toString();
      return code === 'frame'
        ? { code: '', pictures: {}, frame: { edge: 12 }, framePictures: {} }
        : { code, pictures: {} };
    },
  });
  return { store, asked, kept };
};

const whole = (page: string): TSceneMediaOutcome => ({
  kind: 'bytes',
  bytes: bytesOf(page),
});

describe('createLookPageStore', () => {
  it('has what stands on every page before it says the theme has pages', async () => {
    const { store, kept } = storeWith(whole);
    const pages = await store.list('synthwave');
    expect(pages).toEqual(PAGES);
    [...FIRST, 'frame'].forEach((page) =>
      expect(kept.has(fileOf(page).sha256)).toBe(true),
    );
  });

  it('brings all of them before a look is put on, and says how many are here', async () => {
    const { store, kept, asked } = storeWith(whole);
    const steps: string[] = [];
    const step = (done: number, all: number) => steps.push(`${done}/${all}`);
    await expect(store.whole('synthwave', step)).resolves.toBe('whole');
    expect(kept.size).toBe(PAGES.length + 1);
    expect(steps[0]).toBe('0/7');
    expect(steps[steps.length - 1]).toBe('7/7');
    // A second time they are read from here, and nobody is asked.
    asked.length = 0;
    steps.length = 0;
    await expect(store.whole('synthwave', step)).resolves.toBe('whole');
    expect(steps).toEqual(['7/7']);
    expect(asked).toEqual([]);
  });

  it('says when some could not come, and when the server keeps them back', async () => {
    const nothing = () => undefined;
    const some = storeWith((page) =>
      page === 'curve' ? { kind: 'fallback' } : whole(page),
    );
    await expect(some.store.whole('synthwave', nothing)).resolves.toBe('part');
    const none = storeWith(() => ({ kind: 'refused' }));
    await expect(none.store.whole('synthwave', nothing)).resolves.toBe('none');
    const plain = storeWith(whole, { named: false });
    await expect(plain.store.whole('synthwave', nothing)).resolves.toBe(
      'whole',
    );
  });

  it('says once that a look being worn has to be fetched, and nothing of one that is here', async () => {
    const { store } = storeWith(whole);
    const onAway = jest.fn();
    await store.list('synthwave', onAway);
    expect(onAway).toHaveBeenCalledTimes(1);
    await store.list('synthwave', onAway);
    expect(onAway).toHaveBeenCalledTimes(1);
  });

  it('hands out a page with the frame that goes round it', async () => {
    const { store } = storeWith(whole);
    await expect(store.read('synthwave', 'master')).resolves.toEqual({
      code: 'master',
      pictures: {},
      frame: { edge: 12 },
      framePictures: {},
    });
  });

  it('asks the server once for a page, and never for one it has kept', async () => {
    const { store, asked } = storeWith(whole);
    await Promise.all([
      store.read('synthwave', 'master'),
      store.read('synthwave', 'master'),
    ]);
    await store.read('synthwave', 'master');
    expect(asked.filter((page) => page === 'master')).toHaveLength(1);
  });

  it('says there are none while the server keeps them back', async () => {
    const { store } = storeWith(() => ({ kind: 'refused' }));
    await expect(store.list('synthwave')).resolves.toEqual([]);
    await expect(store.read('synthwave', 'master')).resolves.toBeNull();
  });

  it('never hands out other bytes than the pack names, from the server or the disk', async () => {
    const changed = storeWith((page) => ({
      kind: 'bytes',
      bytes: bytesOf(page === 'master' ? 'mastex' : page),
    }));
    await expect(changed.store.read('synthwave', 'master')).resolves.toBeNull();
    // The control: another page of the same answer.
    await expect(
      changed.store.read('synthwave', 'curve'),
    ).resolves.toMatchObject({ code: 'curve' });

    const touched = storeWith(whole);
    touched.kept.set(fileOf('master').sha256, bytesOf('mastex'));
    await expect(
      touched.store.read('synthwave', 'master'),
    ).resolves.toMatchObject({ code: 'master' });
    expect(touched.asked).toContain('master');
  });

  it('leaves out the page that did not come and keeps the rest', async () => {
    const { store } = storeWith((page) =>
      page === 'front-wave' ? { kind: 'fallback' } : whole(page),
    );
    await expect(store.list('synthwave')).resolves.toEqual(
      PAGES.filter((page) => page !== 'front-wave'),
    );
  });

  it('draws what is kept with nobody signed in, and asks for nothing', async () => {
    const { store, asked, kept } = storeWith(whole, { signedIn: false });
    await expect(store.read('synthwave', 'master')).resolves.toBeNull();
    kept.set(fileOf('master').sha256, bytesOf('master'));
    await expect(store.read('synthwave', 'master')).resolves.toMatchObject({
      code: 'master',
    });
    expect(asked).toEqual([]);
  });

  it('has none for a look that names none or is not theirs to wear', async () => {
    await expect(
      storeWith(whole, { named: false }).store.list('synthwave'),
    ).resolves.toEqual([]);
    await expect(storeWith(whole).store.list('arcade')).resolves.toEqual([]);
    await expect(
      storeWith(whole).store.read('synthwave', 'constructor'),
    ).resolves.toBeNull();
  });
});
