/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Main's Store (`main/plus/lookStore.ts`) with what an account may wear.
 * A look published after this app was built: its signed file is fetched and
 * kept, the window is told the look needs a newer FluidEQ, and it is never
 * handed over as a pack to wear. A look that has joined Plus (premium
 * 0158, on its date): fetched and worn while the account has Plus, gone the moment Plus
 * ends, connected or not, while what was bought stays. Each beside a look
 * this app draws and the account owns: the positive control. Only the server,
 * the signature and the subscription are stand-ins.
 */

import {
  createLookStore,
  type ILookStoreRecord,
} from '../../../main/plus/lookStore';
import type { IEncryptedJsonStore } from '../../../main/encryptedJsonStore';
import type {
  IEntitlementStatus,
  TEntitlementState,
} from '../../../main/account/entitlement';

const ME = '00000000-0000-4000-8000-000000000001';
const DAY = 24 * 60 * 60 * 1000;

const packText = (id: string, change: Record<string, unknown> = {}) =>
  JSON.stringify({
    format: 'fluideq-look-pack',
    schema: 1,
    id,
    kind: 'theme',
    version: 1,
    names: { en: id },
    pictures: {},
    theme: { shade: 20 },
    ...change,
  });

const FILES: Record<string, string> = {
  'plain-theme': packText('plain-theme'),
  'future-theme': packText('future-theme', { schema: 2 }),
  'future-kind': packText('future-kind', { kind: 'app-sounds' }),
  // Signed, but another pack's file: never kept, whatever it says.
  'wrong-file': packText('somebody-else', { schema: 2 }),
  'plus-theme': packText('plus-theme'),
  'sold-theme': packText('sold-theme'),
};

interface IListed {
  id: string;
  owned: boolean;
  inPlus?: boolean;
}

const listingOf = (looks: IListed[]) =>
  looks.map(({ id, owned, inPlus }) => ({
    id,
    kind: id === 'future-kind' ? 'app-sounds' : 'theme',
    version: 1,
    price: 3,
    names: { en: id },
    previews: [],
    owned,
    onSale: true,
    soldSince: new Date(Date.now() - 40 * DAY).toISOString(),
    // In Plus since yesterday, or (a look that waits) in a week.
    plusFrom: new Date(Date.now() + (inPlus ? -1 : 7) * DAY).toISOString(),
  }));

const NEWER: IListed[] = [
  { id: 'plain-theme', owned: true },
  { id: 'future-theme', owned: true },
  { id: 'future-kind', owned: true },
  { id: 'wrong-file', owned: true },
];
const PLUS: IListed[] = [
  { id: 'plain-theme', owned: true },
  { id: 'plus-theme', owned: false, inPlus: true },
  { id: 'sold-theme', owned: false },
];

// The envelope is a stand-in: verify() below reads the pack's id from it.
const envelopeOf = (id: string) => ({
  schema: 1,
  keyId: 'test-key',
  algorithm: 'ed25519',
  payload: Buffer.from(id).toString('base64'),
  signature: Buffer.from('signed').toString('base64'),
});

const memoryStore = (): IEncryptedJsonStore<ILookStoreRecord> & {
  value?: ILookStoreRecord;
} => {
  const box: { value?: ILookStoreRecord } = {};
  return Object.assign(box, {
    available: () => true,
    clear: () => {
      box.value = undefined;
    },
    read: () => box.value,
    write: (value: ILookStoreRecord) => {
      box.value = value;
    },
  });
};

/** A subscription the test turns on and off, telling whoever listens. */
const membership = (state: TEntitlementState) => {
  const listeners = new Set<(status: IEntitlementStatus) => void>();
  const box = { state };
  return {
    status: (): IEntitlementStatus => ({ state: box.state }),
    subscribe: (listener: (status: IEntitlementStatus) => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    set: (next: TEntitlementState) => {
      box.state = next;
      listeners.forEach((listener) => listener({ state: next }));
    },
  };
};

const makeStore = ({
  store = memoryStore(),
  looks = NEWER,
  plus = membership('none'),
  online = { up: true },
  asked = [] as string[],
} = {}) =>
  createLookStore({
    config: {
      supabaseUrl: 'https://looks.test',
      supabaseAnonKey: 'anon',
      apiUrl: 'https://looks.test/functions/v1',
    },
    session: {
      state: () => ({ identity: { id: ME } }) as never,
      accessToken: () => Promise.resolve('access-token'),
    },
    entitlement: plus,
    store,
    verify: (envelope) =>
      FILES[Buffer.from(envelope.payload, 'base64').toString('utf8')],
    media: async (_auth, item) => {
      const id = 'lookPack' in item ? item.lookPack : '';
      asked.push(id);
      return {
        kind: 'bytes',
        bytes: new Uint8Array(Buffer.from(JSON.stringify(envelopeOf(id)))),
      };
    },
    fetchImpl: (async (url: string | URL) => {
      if (!online.up) {
        throw new TypeError('offline');
      }
      return String(url).endsWith('/rpc/look_packs')
        ? new Response(JSON.stringify(listingOf(looks)), { status: 200 })
        : new Response('{}', { status: 404 });
    }) as typeof fetch,
  });

const worn = (ids: { id: string }[] | undefined) =>
  (ids ?? []).map(({ id }) => id).sort();

describe("main's Store with a look newer than this app", () => {
  it('keeps its signed file, names it, and wears only what it can draw', async () => {
    const store = memoryStore();
    const outcome = await makeStore({ store }).refreshNow();
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) {
      return;
    }
    // The positive control: the look this app draws comes as a pack.
    expect(outcome.store.packs.map(({ id }) => id)).toEqual(['plain-theme']);
    expect([...outcome.store.newer].sort()).toEqual([
      'future-kind',
      'future-theme',
    ]);
    // Kept on the computer for a newer FluidEQ; the mismatched file is not.
    expect(Object.keys(store.value?.files ?? {}).sort()).toEqual([
      'future-kind',
      'future-theme',
      'plain-theme',
    ]);
    // And the listing keeps the newer kind as the account's.
    expect(
      outcome.store.listing.find(({ id }) => id === 'future-kind')?.kind,
    ).toBe('newer');
  });

  it('says the same from what it kept, with no connection', async () => {
    const store = memoryStore();
    await makeStore({ store }).refreshNow();
    const later = makeStore({ store });
    expect(later.known()?.newer.sort()).toEqual([
      'future-kind',
      'future-theme',
    ]);
    expect(later.known()?.packs.map(({ id }) => id)).toEqual(['plain-theme']);
  });
});

describe("main's Store with looks in Plus", () => {
  it('a Plus member is handed a look in Plus, never one that is only sold', async () => {
    const asked: string[] = [];
    const outcome = await makeStore({
      looks: PLUS,
      plus: membership('active'),
      asked,
    }).refreshNow();
    expect(outcome.ok && worn(outcome.store.packs)).toEqual([
      'plain-theme',
      'plus-theme',
    ]);
    expect(outcome.ok && outcome.store.plusMember).toBe(true);
    expect(asked.sort()).toEqual(['plain-theme', 'plus-theme']);
  });

  it('without Plus, a look in Plus is neither fetched nor worn', async () => {
    const asked: string[] = [];
    const outcome = await makeStore({ looks: PLUS, asked }).refreshNow();
    expect(outcome.ok && worn(outcome.store.packs)).toEqual(['plain-theme']);
    expect(outcome.ok && outcome.store.plusMember).toBe(false);
    expect(asked).toEqual(['plain-theme']);
  });

  it('Plus ending takes the look back at once, with no connection; what was bought stays', async () => {
    const plus = membership('active');
    const online = { up: true };
    const store = memoryStore();
    const looks = makeStore({ store, looks: PLUS, plus, online });
    await looks.refreshNow();
    const told = jest.fn();
    looks.subscribe(told);
    online.up = false;
    plus.set('none');
    expect(told).toHaveBeenCalled();
    expect(worn(looks.known()?.packs)).toEqual(['plain-theme']);
    expect(looks.known()?.plusMember).toBe(false);
    // And its file is gone from the computer, as the terms say.
    expect(Object.keys(store.value?.files ?? {})).toEqual(['plain-theme']);
  });

  it('Plus starting asks the server again for the looks it opens', async () => {
    const plus = membership('none');
    const asked: string[] = [];
    const looks = makeStore({ looks: PLUS, plus, asked });
    await looks.refreshNow();
    expect(worn(looks.known()?.packs)).toEqual(['plain-theme']);
    const refreshed = new Promise<void>((resolve) => {
      looks.subscribe(() => {
        if (worn(looks.known()?.packs).includes('plus-theme')) {
          resolve();
        }
      });
    });
    plus.set('active');
    await refreshed;
    expect(asked).toContain('plus-theme');
  });
});
