/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Likes in main's Store (`plus/lookStore.ts`, premium 0216): the counts come
 * with the listing, which are this account's beside it, and a like that only
 * moves a count is kept here but never dresses the window again.
 */

import lookFilesInMemory from '../../utils/lookFilesInMemory';
import type { ILookStoreRecord } from '../../../main/plus/keptLooks';
import { createLookStore } from '../../../main/plus/lookStore';

const ME = '00000000-0000-4000-8000-000000000001';
const row = (id: string, more: Record<string, unknown> = {}) => ({
  id,
  kind: 'knob',
  version: 1,
  price: 1,
  names: { en: id },
  previews: [],
  parts: ['knob'],
  owned: false,
  onSale: true,
  ...more,
});

type TAnswer = { status?: number; body?: unknown } | Promise<never>;

/** Main's Store before a server that answers each question by its name. */
const world = (answers: Record<string, () => TAnswer | Promise<TAnswer>>) => {
  let record: ILookStoreRecord | undefined;
  let account: string | undefined = ME;
  const write = jest.fn((next: ILookStoreRecord) => {
    record = next;
  });
  const asked: [string, unknown][] = [];
  const fetchImpl = (async (url: string | URL, init?: RequestInit) => {
    const name = String(url).split('/rpc/')[1];
    asked.push([name, JSON.parse(String(init?.body))]);
    // As the server says of a function it does not have.
    const answer =
      answers[name] ?? (() => ({ status: 404, body: { code: 'PGRST202' } }));
    const { status = 200, body = null } = await answer();
    return new Response(JSON.stringify(body), { status });
  }) as typeof fetch;
  const config = {
    supabaseUrl: 'https://looks.test',
    supabaseAnonKey: 'anon',
    apiUrl: 'https://looks.test/functions/v1',
  };
  const store = createLookStore({
    appVersion: '3.2.0',
    config,
    session: {
      state: () =>
        ({ identity: account ? { id: account } : undefined }) as never,
      accessToken: async () => 'token',
    },
    entitlement: {
      status: () => ({ state: 'none' }) as never,
      subscribe: () => () => undefined,
    },
    store: {
      available: () => true,
      clear: () => undefined,
      read: () => record,
      write,
    },
    files: lookFilesInMemory(),
    verify: () => undefined,
    media: async () => ({ kind: 'refused' }) as never,
    fetchImpl,
  });
  const told = jest.fn();
  store.subscribe(told);
  return {
    store,
    write,
    told,
    asked,
    signOut: () => {
      account = undefined;
    },
  };
};

const listingOf = async (made: ReturnType<typeof world>) => {
  const outcome = await made.store.refreshNow();
  if (!outcome.ok) {
    throw new Error(outcome.reason);
  }
  return Object.fromEntries(
    outcome.store.listing.map(({ id, likes, recentLikes, liked }) => [
      id,
      [likes, recentLikes, liked === true],
    ]),
  );
};
const LOOKS = () => ({
  body: [
    row('knob-a', { likes: 5, recent: 2 }),
    row('knob-b', { likes: 0, recent: 0 }),
  ],
});

it('lists each look with its likes, lit where they are this account’s', async () => {
  const made = world({
    look_packs: LOOKS,
    my_look_likes: () => ({ body: ['knob-a', 'gone', 7] }),
  });
  expect(await listingOf(made)).toEqual({
    'knob-a': [5, 2, true],
    'knob-b': [0, 0, false],
  });
});

it('lists them with none, and unlit, against a server from before likes', async () => {
  const made = world({ look_packs: () => ({ body: [row('knob-a')] }) });
  expect(await listingOf(made)).toEqual({
    'knob-a': [undefined, undefined, false],
  });
});

it('keeps the hearts lit as they were when only that question fails', async () => {
  let isUp = true;
  const made = world({
    look_packs: LOOKS,
    my_look_likes: () => (isUp ? { body: ['knob-b'] } : { status: 500 }),
  });
  await made.store.refreshNow();
  isUp = false;
  expect((await listingOf(made))['knob-b']).toEqual([0, 0, true]);
});

it('gives a like and takes it back, with the server’s own count', async () => {
  const made = world({
    look_packs: LOOKS,
    my_look_likes: () => ({ body: [] }),
    like_look: () => ({ body: { likes: 9, recent: 4, liked: true } }),
    unlike_look: () => ({ body: { likes: 8, recent: 3, liked: false } }),
  });
  await made.store.refreshNow();
  expect(await made.store.like('knob-a', true)).toEqual({
    likes: 9,
    recent: 4,
    liked: true,
  });
  expect(made.asked[made.asked.length - 1]).toEqual([
    'like_look',
    { p_pack: 'knob-a' },
  ]);
  expect(made.store.known()?.listing[0]).toMatchObject({
    likes: 9,
    recentLikes: 4,
    liked: true,
  });
  await made.store.like('knob-a', false);
  expect(made.asked[made.asked.length - 1]).toEqual([
    'unlike_look',
    { p_pack: 'knob-a' },
  ]);
  expect(made.store.known()?.listing[0]).not.toHaveProperty('liked');
});

it('keeps likes alone and tells no window, and does for a price', async () => {
  let likes = 5;
  let price = 1;
  const made = world({
    look_packs: () => ({ body: [row('knob-a', { likes, recent: 1, price })] }),
    my_look_likes: () => ({ body: [] }),
    like_look: () => ({ body: { likes: 6, recent: 2, liked: true } }),
  });
  await made.store.refreshNow();
  expect(made.write).toHaveBeenCalledTimes(1);
  expect(made.told).toHaveBeenCalledTimes(1);
  likes = 90;
  expect((await listingOf(made))['knob-a'][0]).toBe(90);
  await made.store.like('knob-a', true);
  expect(made.write).toHaveBeenCalledTimes(3);
  expect(made.write.mock.lastCall?.[0].listing[0]).toMatchObject({
    likes: 6,
    liked: true,
  });
  expect(made.told).toHaveBeenCalledTimes(1);
  // The control: what is sold differently is news.
  price = 2;
  await made.store.refreshNow();
  expect(made.told).toHaveBeenCalledTimes(2);
});

it('keeps a heart pressed while the listing was on its way', async () => {
  let answerListing: (() => void) | undefined;
  let isHeld = false;
  const made = world({
    look_packs: async () => {
      if (isHeld) {
        await new Promise<void>((resolve) => {
          answerListing = resolve;
        });
      }
      return LOOKS();
    },
    my_look_likes: () => ({ body: [] }),
    like_look: () => ({ body: { likes: 6, recent: 3, liked: true } }),
  });
  await made.store.refreshNow();
  isHeld = true;
  const late = listingOf(made);
  // Counted by the server before the like, and answered after it.
  while (!answerListing) {
    // eslint-disable-next-line no-await-in-loop -- until the question is out
    await Promise.resolve();
  }
  await made.store.like('knob-a', true);
  answerListing();
  expect((await late)['knob-a']).toEqual([6, 3, true]);
});

it('says a like did not take: refused, not reached, or nobody signed in', async () => {
  let answer: () => TAnswer = () => ({ status: 400 });
  const made = world({
    look_packs: LOOKS,
    my_look_likes: () => ({ body: [] }),
    like_look: () => answer(),
  });
  await made.store.refreshNow();
  expect(await made.store.like('knob-a', true)).toBeUndefined();
  answer = () => Promise.reject(new Error('offline'));
  expect(await made.store.like('knob-a', true)).toBeUndefined();
  expect(made.store.known()?.listing[0]).toMatchObject({ likes: 5 });
  const count = made.asked.length;
  made.signOut();
  expect(await made.store.like('knob-a', true)).toBeUndefined();
  expect(made.asked).toHaveLength(count);
});
