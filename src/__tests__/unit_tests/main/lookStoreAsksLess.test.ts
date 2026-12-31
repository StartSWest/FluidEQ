/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * How often main's Store asks the server for its whole listing
 * (`plus/lookStore.ts`). It was asked at every launch, at every return to an
 * open Store and twice for a buy, nearly always to hear the same. The copy kept
 * here answers now, and each case has its control beside it: a listing that did
 * change is still asked for and shown.
 *
 * This server is one from before it could say what is new; one that can is in
 * `lookStoreSince.test.ts`.
 */

import { ipcMain, ipcRenderer } from 'electron';
import { registerLookStoreIpc } from '../../../main/ipc/lookStore';
import { lookStoreBridge } from '../../../main/lookStoreBridge';

import type { ILookStoreRecord } from '../../../main/plus/keptLooks';
import {
  LOOKS_ANYWHERE_MS,
  LOOKS_FOR_MAKER_MS,
  LOOKS_IN_STORE_MS,
} from '../../../main/plus/lookListingAge';
import { createLookStore } from '../../../main/plus/lookStore';
import lookFilesInMemory from '../../utils/lookFilesInMemory';

jest.mock('electron', () => ({
  ipcMain: { handle: jest.fn(), removeHandler: jest.fn(), on: jest.fn() },
  ipcRenderer: { invoke: jest.fn() },
}));

const ME = '00000000-0000-4000-8000-000000000001';
const YOU = '00000000-0000-4000-8000-000000000002';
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
  likes: 0,
  recent: 0,
  ...more,
});

/** One computer and one server: `launch` opens FluidEQ on them again. */
const computer = () => {
  const box = {
    record: undefined as string | undefined,
    at: Date.parse('2026-12-28T12:00:00Z'),
    account: ME as string | undefined,
    plus: false,
    isMaker: false,
    version: '3.2.0',
    rows: [row('knob-a')],
    isUp: true,
    /** What the server answers a buy with. */
    buy: { status: 200, body: { balance: 4 } as unknown },
    asked: [] as string[],
  };
  const onAsked: (() => void)[] = [];
  /** Holds each listing on its way until it is let go. */
  let held: Promise<void> | undefined;
  const launch = () => {
    const listeners = new Set<() => void>();
    const store = createLookStore({
      config: {
        supabaseUrl: 'https://looks.test',
        supabaseAnonKey: 'anon',
        apiUrl: 'https://looks.test/functions/v1',
      },
      session: {
        state: () =>
          ({
            identity: box.account ? { id: box.account } : undefined,
          }) as never,
        accessToken: async () => 'token',
      },
      entitlement: {
        status: () => ({ state: box.plus ? 'active' : 'none' }) as never,
        subscribe: (listener) => {
          const hear = () => listener(undefined as never);
          listeners.add(hear);
          return () => {
            listeners.delete(hear);
          };
        },
      },
      // Through JSON, as the file on disk is.
      store: {
        available: () => true,
        clear: () => undefined,
        read: () =>
          box.record === undefined
            ? undefined
            : (JSON.parse(box.record) as ILookStoreRecord),
        write: (next: ILookStoreRecord) => {
          box.record = JSON.stringify(next);
        },
      },
      files: lookFilesInMemory(),
      verify: () => undefined,
      media: async () => ({ kind: 'refused' }) as never,
      appVersion: box.version,
      isMaker: () => box.isMaker,
      now: () => box.at,
      fetchImpl: (async (url: string | URL) => {
        const name = String(url).split('/rpc/')[1];
        box.asked.push(name);
        onAsked.forEach((hear) => hear());
        if (!box.isUp) {
          return new Response('{}', { status: 402 });
        }
        if (name === 'look_packs_since') {
          return Response.json({ code: 'PGRST202' }, { status: 404 });
        }
        if (name === 'look_packs') {
          const said = JSON.stringify(box.rows);
          await held;
          return new Response(said, { status: 200 });
        }
        if (name === 'my_look_likes') {
          return new Response('[]', { status: 200 });
        }
        if (name === 'like_look') {
          return new Response('{"likes":1,"recent":1,"liked":true}');
        }
        return new Response(JSON.stringify(box.buy.body), {
          status: box.buy.status,
        });
      }) as typeof fetch,
    });
    return {
      store,
      /** Plus begins or ends, and whoever listens hears it. */
      setPlus: (plus: boolean) => {
        box.plus = plus;
        listeners.forEach((listener) => listener());
      },
    };
  };
  const lists = () => box.asked.filter((name) => name === 'look_packs').length;
  return {
    box,
    launch,
    lists,
    /** Until the listing has been asked for this many times. */
    isOut: (times: number) =>
      new Promise<void>((resolve) => {
        const look = () => {
          if (lists() >= times) {
            resolve();
          }
        };
        onAsked.push(look);
        look();
      }),
    pass: (ms: number) => {
      box.at += ms;
    },
    /** Listings asked for from here on wait for the function returned. */
    hold: () => {
      let release: () => void = () => undefined;
      held = new Promise((resolve) => {
        release = resolve;
      });
      return () => {
        held = undefined;
        release();
      };
    },
  };
};

type TStore = ReturnType<ReturnType<typeof computer>['launch']>['store'];
const idsOf = async (answer: ReturnType<TStore['current']>) => {
  const outcome = await answer;
  if (!outcome.ok) {
    throw new Error(outcome.reason);
  }
  return outcome.store.listing.map(({ id }) => id);
};

it('is asked once for a day of launches, which show the copy kept here', async () => {
  const pc = computer();
  expect(await idsOf(pc.launch().store.current())).toEqual(['knob-a']);
  for (let hour = 0; hour < 23; hour += 1) {
    pc.pass(60 * 60_000);
    // eslint-disable-next-line no-await-in-loop -- one launch after another
    expect(await idsOf(pc.launch().store.current())).toEqual(['knob-a']);
  }
  expect(pc.lists()).toBe(1);

  // The control: a new look is there at the first launch past the day.
  pc.box.rows = [row('knob-a'), row('knob-b')];
  pc.pass(LOOKS_ANYWHERE_MS);
  expect(await idsOf(pc.launch().store.current())).toEqual([
    'knob-a',
    'knob-b',
  ]);
  expect(pc.lists()).toBe(2);
});

it('is asked at most hourly by the Store on the screen, however often it comes back', async () => {
  const pc = computer();
  const { store } = pc.launch();
  await store.current();
  for (let back = 0; back < 20; back += 1) {
    pc.pass(2 * 60_000);
    // eslint-disable-next-line no-await-in-loop -- one return after another
    await store.current([], true);
  }
  expect(pc.lists()).toBe(1);

  // The control: put on sale meanwhile, it is on the shelf within the hour.
  pc.box.rows = [row('knob-a'), row('knob-b')];
  expect(await idsOf(store.current([], true))).toEqual(['knob-a']);
  pc.pass(LOOKS_IN_STORE_MS - 40 * 60_000);
  expect(await idsOf(store.current([], true))).toEqual(['knob-a', 'knob-b']);
  expect(pc.lists()).toBe(2);
});

it('shows FluidEQ’s maker what was just put in the Store after a minute', async () => {
  const pc = computer();
  const { store } = pc.launch();
  await store.current([], true);
  pc.box.rows = [row('knob-b')];
  pc.pass(LOOKS_FOR_MAKER_MS);
  expect(await idsOf(store.current([], true))).toEqual(['knob-a']);
  pc.box.isMaker = true;
  expect(await idsOf(store.current([], true))).toEqual(['knob-b']);
  // The Store alone: a launch of theirs asks no more than anybody's.
  pc.pass(LOOKS_FOR_MAKER_MS);
  await store.current();
  expect(pc.lists()).toBe(2);
});

it('is asked for another account, another FluidEQ and a clock put right, whatever its age', async () => {
  const pc = computer();
  await pc.launch().store.current();
  pc.box.version = '3.3.0';
  await pc.launch().store.current();
  expect(pc.lists()).toBe(2);
  pc.box.account = YOU;
  await pc.launch().store.current();
  expect(pc.lists()).toBe(3);
  pc.pass(-60_000);
  await pc.launch().store.current();
  expect(pc.lists()).toBe(4);
  // The control: none of the three, and nobody is asked.
  await pc.launch().store.current();
  expect(pc.lists()).toBe(4);
});

it('is asked when Plus begins or ends, also while FluidEQ was closed', async () => {
  const pc = computer();
  const first = pc.launch();
  await first.store.current();
  first.setPlus(true);
  await first.store.current();
  expect(pc.lists()).toBe(2);
  // Heard again with nothing changed: a launch with Plus asks nothing.
  const second = pc.launch();
  second.setPlus(true);
  await second.store.current();
  expect(pc.lists()).toBe(2);
  pc.box.plus = false;
  await pc.launch().store.current();
  expect(pc.lists()).toBe(3);
});

it('asks again when Plus began while the listing was on its way', async () => {
  const pc = computer();
  const { store, setPlus } = pc.launch();
  const release = pc.hold();
  const before = store.current();
  await pc.isOut(1);
  setPlus(true);
  const after = store.current();
  release();
  await Promise.all([before, after]);
  expect(pc.lists()).toBe(2);
  await store.current();
  expect(pc.lists()).toBe(2);
});

it('is asked once for a buy, and shows it bought', async () => {
  const pc = computer();
  const { store } = pc.launch();
  await store.current([], true);
  pc.box.rows = [row('knob-a', { owned: true })];
  expect(await store.buy('knob-a', 1)).toEqual({ ok: true, balance: 4 });
  // The window asks after a buy too: from the copy.
  await store.current();
  expect(store.known()?.listing[0].owned).toBe(true);
  expect(pc.lists()).toBe(2);
});

it('never takes for a buy’s answer a listing asked for before it', async () => {
  const pc = computer();
  const { store } = pc.launch();
  await store.current();
  pc.pass(LOOKS_IN_STORE_MS);
  const release = pc.hold();
  const before = store.current([], true);
  await pc.isOut(2);
  const bought = store.buy('knob-a', 1);
  pc.box.rows = [row('knob-a', { owned: true })];
  release();
  await Promise.all([before, bought]);
  expect(store.known()?.listing[0].owned).toBe(true);
  expect(pc.lists()).toBe(3);
});

it('keeps a look bought though the listing could not be asked for, and asks at the next event', async () => {
  const pc = computer();
  const { store } = pc.launch();
  await store.current();
  // Up for the buy and no further.
  Object.defineProperty(pc.box, 'isUp', {
    get: () => pc.box.asked[pc.box.asked.length - 1] === 'buy_look_pack',
    configurable: true,
  });
  expect((await store.buy('knob-a', 1)).ok).toBe(true);
  expect(store.known()?.listing[0].owned).toBe(true);
  const asked = pc.lists();
  Object.defineProperty(pc.box, 'isUp', { value: true });
  pc.box.rows = [row('knob-a', { owned: true })];
  await store.current();
  expect(pc.lists()).toBe(asked + 1);
});

it('is asked again when the server refuses a buy for what this computer shows', async () => {
  const pc = computer();
  const { store } = pc.launch();
  await store.current([], true);
  pc.box.rows = [row('knob-a', { price: 3 })];
  pc.box.buy = { status: 400, body: { message: 'price_changed' } };
  expect(await store.buy('knob-a', 1)).toEqual({
    ok: false,
    reason: 'price-changed',
  });
  expect(store.known()?.listing[0].price).toBe(3);
  expect(pc.lists()).toBe(2);
  // The control: short of credits says nothing of the listing.
  pc.box.buy = { status: 400, body: { message: 'no_credits' } };
  await store.buy('knob-a', 3);
  expect(pc.lists()).toBe(2);
});

it('a server that does not answer is asked at the next event, and its silence is no listing', async () => {
  const pc = computer();
  pc.box.isUp = false;
  const { store } = pc.launch();
  expect(await store.current()).toEqual({ ok: false, reason: 'server' });
  pc.box.isUp = true;
  expect(await idsOf(store.current())).toEqual(['knob-a']);
  // With a copy young enough, a server cut off is not even noticed.
  pc.box.isUp = false;
  expect(await idsOf(pc.launch().store.current())).toEqual(['knob-a']);
});

it('keeps a heart pressed through a launch that asks nothing', async () => {
  const pc = computer();
  const { store } = pc.launch();
  await store.current();
  await store.like('knob-a', true);
  const again = await pc.launch().store.current();
  expect(again.ok && again.store.listing[0]).toMatchObject({
    likes: 1,
    liked: true,
  });
  expect(pc.lists()).toBe(1);
});

it('is told by the window’s question whether the Store is on the screen, and by a new account that it is not', async () => {
  const pc = computer();
  const { store } = pc.launch();
  const ofAccounts: (() => void)[] = [];
  registerLookStoreIpc({
    getMainWindow: () => null,
    config: {
      supabaseUrl: 'https://looks.test',
      supabaseAnonKey: 'anon',
      apiUrl: 'https://looks.test/functions/v1',
    },
    looks: store,
    pages: {} as never,
    everybodys: {} as never,
    onIdentityChange: (listener) => {
      ofAccounts.push(listener);
      return () => undefined;
    },
    worn: { forgetWindow: () => undefined } as never,
  });
  const answers = jest
    .mocked(ipcMain.handle)
    .mock.calls.find(([channel]) => channel === 'look-store-get')?.[1];
  // The window's own bridge, to main's own answer.
  jest
    .mocked(ipcRenderer.invoke)
    .mockImplementation(async (_channel, ...said) =>
      answers?.({} as never, ...said),
    );
  await lookStoreBridge.getLookStore([], false);
  pc.pass(LOOKS_IN_STORE_MS);
  await lookStoreBridge.getLookStore([], false);
  expect(pc.lists()).toBe(1);
  await lookStoreBridge.getLookStore([], true);
  expect(pc.lists()).toBe(2);
  // A session found again at launch is no reason to ask; somebody else is.
  ofAccounts.forEach((hear) => hear());
  await store.current();
  expect(pc.lists()).toBe(2);
  pc.box.account = YOU;
  ofAccounts.forEach((hear) => hear());
  await store.current();
  expect(pc.lists()).toBe(3);
});
