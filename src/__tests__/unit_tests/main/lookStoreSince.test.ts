/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The Store's looks from a server that says what is new: main's own Store, its
 * line and what joins them (`plus/serverListings.ts`), on a pretend server
 * that keeps the rows, their tags and the list's mark as the real one does.
 * What the window would show is read from what it is told.
 */

import type { IAccountState } from '../../../main/account/session';
import type { ILookStoreRecord } from '../../../main/plus/keptLooks';
import {
  LOOKS_ANYWHERE_MS,
  LOOKS_SINCE_MS,
} from '../../../main/plus/lookListingAge';
import { createLookStore } from '../../../main/plus/lookStore';
import { createServerListings } from '../../../main/plus/serverListings';
import lookFilesInMemory from '../../utils/lookFilesInMemory';

const ME = '00000000-0000-4000-8000-000000000001';
const YOU = '00000000-0000-4000-8000-000000000002';
const CONFIG = {
  supabaseUrl: 'https://looks.test',
  supabaseAnonKey: 'anon',
  apiUrl: 'https://looks.test/functions/v1',
};

type TRow = Record<string, unknown> & { id: string };
const row = (id: string, more: Record<string, unknown> = {}): TRow => ({
  id,
  place: 10,
  kind: 'knob',
  version: 1,
  price: 1,
  names: { en: id },
  previews: [],
  parts: ['knob'],
  onSale: true,
  ...more,
});

class FakeSocket extends EventTarget {
  close(code = 1000) {
    this.dispatchEvent(Object.assign(new Event('close'), { code }));
  }

  says(word: unknown) {
    this.dispatchEvent(
      Object.assign(new Event('message'), { data: JSON.stringify(word) }),
    );
  }
}

/** Past every answer on its way: each is a promise already kept. */
const settled = () =>
  new Promise<void>((resolve) => {
    setImmediate(resolve);
  });

const computer = () => {
  const box = {
    record: undefined as string | undefined,
    at: Date.parse('2026-12-28T12:00:00Z'),
    account: ME as string | undefined,
    plus: false,
    rev: 1,
    rows: [row('knob-a'), row('knob-b')],
    likes: {} as Record<string, [number, number]>,
    status: 200,
    /** Refuses whatever it is told is held, but nothing held. */
    isPicky: false,
    hasLine: true,
    asked: [] as { name: string; body: Record<string, unknown> }[],
    /** The ids of the rows it sent, by answer. */
    sent: [] as string[][],
  };
  const tagOf = (one: TRow) => `t:${JSON.stringify(one)}`;
  const since = (body: Record<string, unknown>) => {
    const have = body.p_have as Record<string, string>;
    if (box.isPicky && Object.keys(have).length > 0) {
      return Response.json({ message: 'have_not_valid' }, { status: 400 });
    }
    const rows = box.rows.filter((one) => have[one.id] !== tagOf(one));
    box.sent.push(rows.map(({ id }) => id));
    const likes = JSON.stringify(box.likes);
    return Response.json({
      rev: box.rev,
      rows: rows.map((one) => ({ ...one, tag: tagOf(one) })),
      gone: Object.keys(have).filter(
        (id) => !box.rows.some((one) => one.id === id),
      ),
      ...(body.p_likes === likes
        ? {}
        : { likes: { tag: likes, of: box.likes } }),
    });
  };
  const launch = () => {
    const sockets: FakeSocket[] = [];
    const ofPlus = new Set<() => void>();
    const ofIdentity = new Set<() => void>();
    const fetchImpl = (async (url: string | URL, init: RequestInit) => {
      const name = String(url).split('/rpc/')[1];
      const body = JSON.parse(String(init.body)) as Record<string, unknown>;
      box.asked.push({ name, body });
      if (box.status !== 200) {
        return new Response('{}', { status: box.status });
      }
      switch (name) {
        case 'look_packs_since':
          return since(body);
        case 'listing_line':
          return Response.json(
            box.hasLine
              ? { url: 'wss://line.test', ticket: 't', expiresIn: 86_400 }
              : null,
          );
        case 'my_look_likes':
          return Response.json([]);
        case 'like_look':
          return Response.json({ likes: 6, recent: 6, liked: true });
        case 'buy_look_pack':
          return Response.json({ balance: 4 });
        default:
          throw new Error(`Nobody should ask for ${name}`);
      }
    }) as typeof fetch;
    const session = {
      state: () =>
        ({
          identity: box.account ? { id: box.account } : undefined,
        }) as unknown as IAccountState,
      accessToken: async () => 'token',
    };
    const store = createLookStore({
      config: CONFIG,
      session,
      entitlement: {
        status: () => ({ state: box.plus ? 'active' : 'none' }) as never,
        subscribe: (listener) => {
          const hear = () => listener(undefined as never);
          ofPlus.add(hear);
          return () => ofPlus.delete(hear);
        },
      },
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
      appVersion: '3.2.0',
      isTold: () => listings.isTold('looks'),
      now: () => box.at,
      fetchImpl,
    });
    const listings = createServerListings({
      isConfigured: true,
      session,
      auth: store.auth,
      isWindowShown: () => true,
      onIdentityChange: (listener) => {
        ofIdentity.add(listener);
        return () => ofIdentity.delete(listener);
      },
      looks: store,
      gallery: { renew: async () => true },
      createSocket: () => {
        const socket = new FakeSocket();
        sockets.push(socket);
        return socket as unknown as WebSocket;
      },
      now: () => box.at,
    });
    /** What the window is showing, and how many times it was told. */
    const shown = { ids: [] as string[], told: 0 };
    store.subscribe(() => {
      shown.ids = store.known()?.listing.map(({ id }) => id) ?? [];
      shown.told += 1;
    });
    return {
      store,
      listings,
      sockets,
      shown,
      setPlus: (plus: boolean) => {
        box.plus = plus;
        ofPlus.forEach((hear) => hear());
      },
      signIn: (id: string | undefined) => {
        box.account = id;
        ofIdentity.forEach((hear) => hear());
        return store.current();
      },
      /** The window opens: the first question, and the line with its word. */
      open: async () => {
        await store.current();
        await listings.refreshIfDue('window shown');
        await settled();
        sockets[0]?.says({ looks: box.rev, again: 'n', againFor: 86_400 });
        await settled();
      },
    };
  };
  const questions = () =>
    box.asked.filter(({ name }) => name === 'look_packs_since');
  return { box, launch, questions };
};

it('asks for all of it with nothing kept, once', async () => {
  const pc = computer();
  const app = pc.launch();
  await app.open();
  expect(app.shown.ids).toEqual(['knob-a', 'knob-b']);
  expect(pc.box.sent).toEqual([['knob-a', 'knob-b']]);
  expect(pc.questions()[0].body).toEqual({ p_have: {} });
});

it('shows a look pushed while it is open, having fetched that one alone', async () => {
  const pc = computer();
  const app = pc.launch();
  await app.open();
  pc.box.rows = [
    row('knob-a'),
    row('knob-b', { price: 5 }),
    row('knob-c', { place: 5 }),
  ];
  pc.box.rev = 2;
  app.sockets[0].says({ looks: 2 });
  await settled();
  // In the server's order, with nobody having touched anything.
  expect(app.shown.ids).toEqual(['knob-c', 'knob-a', 'knob-b']);
  expect(app.store.known()?.listing[2].price).toBe(5);
  expect(pc.box.sent[1]).toEqual(['knob-b', 'knob-c']);

  pc.box.rows = [row('knob-b', { price: 5 })];
  pc.box.rev = 3;
  app.sockets[0].says({ looks: 3 });
  await settled();
  expect(app.shown.ids).toEqual(['knob-b']);
  expect(pc.box.sent[2]).toEqual([]);
});

it('asks nothing more while nothing changed, however often and long it is used', async () => {
  const pc = computer();
  const app = pc.launch();
  await app.open();
  const { told } = app.shown;
  for (let day = 0; day < 3; day += 1) {
    pc.box.at += LOOKS_ANYWHERE_MS;
    /* eslint-disable no-await-in-loop -- one day after another */
    await app.store.current([], true);
    await app.listings.refreshIfDue('window focused');
    await settled();
    app.sockets[app.sockets.length - 1].says({ looks: 1 });
    await settled();
    /* eslint-enable no-await-in-loop */
  }
  expect(pc.questions()).toHaveLength(1);
  expect(app.shown.told).toBe(told);

  // The control: the same days with no line are asked about, by age.
  app.listings.windowHidden();
  await app.store.current([], true);
  expect(pc.questions()).toHaveLength(2);
  expect(pc.box.sent[1]).toEqual([]);
});

it('finds at the next start what was pushed while it was closed', async () => {
  const pc = computer();
  await pc.launch().open();
  pc.box.rows = [row('knob-a'), row('knob-b'), row('knob-c')];
  pc.box.rev = 2;
  pc.box.at += 60_000;
  const again = pc.launch();
  await again.open();
  expect(again.shown.ids).toEqual(['knob-a', 'knob-b', 'knob-c']);
  expect(pc.box.sent[1]).toEqual(['knob-c']);
  expect(pc.questions()).toHaveLength(2);

  // And with nothing pushed, a start is one question with an empty answer.
  await pc.launch().open();
  expect(pc.box.sent[2]).toEqual([]);
  expect(pc.questions()).toHaveLength(3);
});

it('finds by the first word of a line what was pushed while there was none', async () => {
  const pc = computer();
  const app = pc.launch();
  await app.open();
  app.listings.windowHidden();
  pc.box.rows = [row('knob-c')];
  pc.box.rev = 2;
  await app.listings.refreshIfDue('window shown');
  await settled();
  expect(pc.questions()).toHaveLength(1);
  app.sockets[1].says({ looks: 2 });
  await settled();
  expect(app.shown.ids).toEqual(['knob-c']);
});

it('goes by the age of its copy with no line to be had', async () => {
  const pc = computer();
  pc.box.hasLine = false;
  const app = pc.launch();
  await app.open();
  expect(app.sockets).toEqual([]);
  pc.box.rows = [row('knob-c')];
  pc.box.rev = 2;
  pc.box.at += LOOKS_SINCE_MS - 1;
  await app.listings.refreshIfDue('window focused');
  expect(app.shown.ids).toEqual(['knob-a', 'knob-b']);
  pc.box.at += 1;
  await app.listings.refreshIfDue('window focused');
  expect(app.shown.ids).toEqual(['knob-c']);
  expect(pc.questions()).toHaveLength(2);
});

it.each([402, 429, 503, 404])(
  'keeps what it holds through a %i, and never asks for the whole list instead',
  async (status) => {
    const pc = computer();
    await pc.launch().open();
    pc.box.status = status;
    pc.box.asked.length = 0;
    const app = pc.launch();
    const outcome = await app.store.current();
    expect(outcome.ok && outcome.store.listing.map(({ id }) => id)).toEqual([
      'knob-a',
      'knob-b',
    ]);
    expect(pc.box.asked.some(({ name }) => name === 'look_packs')).toBe(false);
    // The control: up again, the next event has the news.
    pc.box.status = 200;
    pc.box.rows = [row('knob-c')];
    pc.box.rev = 2;
    await app.listings.refreshIfDue('window focused');
    expect(app.shown.ids).toEqual(['knob-c']);
  },
);

it('has a change it could not fetch at the next event', async () => {
  const pc = computer();
  const app = pc.launch();
  await app.open();
  pc.box.rows = [row('knob-c')];
  pc.box.rev = 2;
  pc.box.status = 503;
  pc.box.at += LOOKS_SINCE_MS;
  app.sockets[0].says({ looks: 2 });
  await settled();
  expect(app.shown.ids).toEqual(['knob-a', 'knob-b']);
  pc.box.status = 200;
  await app.listings.refreshIfDue('window focused');
  expect(app.shown.ids).toEqual(['knob-c']);
});

it('starts over when the server will not take what it holds, or the file lost its rows', async () => {
  const pc = computer();
  await pc.launch().open();
  pc.box.isPicky = true;
  pc.box.rows = [row('knob-c')];
  const picky = pc.launch();
  await picky.store.current();
  expect(picky.shown.ids).toEqual(['knob-c']);

  pc.box.isPicky = false;
  const record = JSON.parse(pc.box.record ?? '') as ILookStoreRecord;
  pc.box.record = JSON.stringify({ ...record, rows: { rev: 1, rows: 'cut' } });
  pc.box.asked.length = 0;
  const cut = pc.launch();
  await cut.store.current();
  expect(pc.questions()[0].body).toEqual({ p_have: {} });
  expect(cut.store.known()?.listing.map(({ id }) => id)).toEqual(['knob-c']);
});

it('never takes one account’s rows for another’s, and asks at every sign-in', async () => {
  const pc = computer();
  const app = pc.launch();
  await app.open();
  pc.box.rows = [row('knob-z')];
  await app.signIn(YOU);
  expect(pc.questions()[1].body).toEqual({ p_have: {} });
  expect(app.store.known()?.listing.map(({ id }) => id)).toEqual(['knob-z']);
  await app.signIn(undefined);
  await app.signIn(YOU);
  expect(pc.questions()).toHaveLength(3);
  expect(pc.box.sent[2]).toEqual([]);
});

it('asks after a buy and when Plus begins, with the line open', async () => {
  const pc = computer();
  const app = pc.launch();
  await app.open();
  pc.box.rows = [row('knob-a', { owned: true }), row('knob-b')];
  await app.store.buy('knob-a', 1);
  expect(pc.box.sent[1]).toEqual(['knob-a']);
  expect(app.store.known()?.listing[0].owned).toBe(true);
  app.setPlus(true);
  await settled();
  expect(pc.questions()).toHaveLength(3);
});

it('keeps a heart pressed through an answer that leaves the likes out', async () => {
  const pc = computer();
  pc.box.likes = { 'knob-a': [5, 5] };
  const app = pc.launch();
  await app.open();
  expect(app.store.known()?.listing[0]).toMatchObject({ likes: 5 });
  await app.store.like('knob-a', true);
  pc.box.rev = 2;
  app.sockets[0].says({ looks: 2 });
  await settled();
  expect(pc.questions()).toHaveLength(2);
  expect(app.store.known()?.listing[0]).toMatchObject({
    likes: 6,
    recentLikes: 6,
  });
});
