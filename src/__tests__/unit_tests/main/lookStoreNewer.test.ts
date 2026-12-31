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

import type { ILookStoreRecord } from '../../../main/plus/keptLooks';
import { createLookStore } from '../../../main/plus/lookStore';
import lookFilesInMemory from '../../utils/lookFilesInMemory';
import type { IDefaultLook } from '../../../main/plus/defaultLook';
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
  isDefault?: boolean;
}

const listingOf = (looks: IListed[]) =>
  looks.map(({ id, owned, inPlus, isDefault }) => ({
    ...(isDefault ? { default: true } : {}),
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
  files = lookFilesInMemory(),
  looks = NEWER,
  plus = membership('none'),
  online = { up: true },
  asked = [] as string[],
  media = 'bytes' as 'bytes' | 'paused',
  warned = [] as string[],
  defaultLook = undefined as Pick<IDefaultLook, 'has' | 'keep'> | undefined,
} = {}) =>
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
    entitlement: plus,
    store,
    files,
    defaultLook,
    verify: (envelope) =>
      FILES[Buffer.from(envelope.payload, 'base64').toString('utf8')],
    media: async (_auth, item) => {
      const id = 'lookPack' in item ? item.lookPack : '';
      asked.push(id);
      if (media === 'paused') {
        return {
          kind: 'paused',
          paused: { reason: 'daily', resetsAt: new Date().toISOString() },
        } as never;
      }
      return {
        kind: 'bytes',
        bytes: new Uint8Array(Buffer.from(JSON.stringify(envelopeOf(id)))),
      };
    },
    logger: { warn: (message: string) => warned.push(message) },
    fetchImpl: (async (url: string | URL) => {
      if (!online.up) {
        throw new TypeError('offline');
      }
      return String(url).endsWith('/rpc/look_packs')
        ? new Response(JSON.stringify(listingOf(looks)), { status: 200 })
        : new Response('{"code":"PGRST202"}', { status: 404 });
    }) as typeof fetch,
  });

/** The looks the window is told are here, and that each of them can be read. */
const worn = async (looks: ReturnType<typeof makeStore>) => {
  const ids = (looks.known()?.here ?? []).map((key) => key.split('@')[0]);
  const packs = await Promise.all(ids.map((id) => looks.pack(id)));
  expect(packs.map((pack) => pack?.id)).toEqual(ids);
  return ids.sort();
};

/** Brings each look's file, as a page opened or Wear pressed does. */
const bringAll = async (
  looks: ReturnType<typeof makeStore>,
  ids: readonly string[],
) => Promise.all(ids.map((id) => looks.fetchPack(id)));

describe("main's Store answers at once, and brings a file when it is wanted", () => {
  it('answers the listing without fetching any file, then brings the one asked for', async () => {
    // Ivan, 2026-12-16: an account with every look waited minutes on an
    // empty Store while every file came, and past the server's daily fence
    // none did, so each page said "Coming to this computer" for good.
    const asked: string[] = [];
    const looks = makeStore({ asked });
    const outcome = await looks.refreshNow();
    expect(outcome.ok && outcome.store.listing).toHaveLength(4);
    expect(asked).toEqual([]);
    expect(await looks.fetchPack('plain-theme')).toEqual({ ok: true });
    expect(asked).toEqual(['plain-theme']);
    expect(await worn(looks)).toEqual(['plain-theme']);
    // Asked again with the file here: nothing fetched twice.
    expect(await looks.fetchPack('plain-theme')).toEqual({ ok: true });
    expect(asked).toEqual(['plain-theme']);
  });

  it('says the server paused downloads, and tells the log, rather than waiting', async () => {
    const warned: string[] = [];
    const looks = makeStore({ media: 'paused', warned });
    await looks.refreshNow();
    expect(await looks.fetchPack('plain-theme')).toEqual({
      ok: false,
      reason: 'paused',
    });
    expect(warned).toEqual([
      'Look pack plain-theme did not come to this computer: paused',
    ]);
    expect(await worn(looks)).toEqual([]);
  });

  it('renews, after answering, a file kept here that the server has a newer version of', async () => {
    const store = memoryStore();
    store.value = {
      userId: ME,
      listing: [],
      files: { 'plain-theme': { version: 0, text: FILES['plain-theme'] } },
    };
    const asked: string[] = [];
    const looks = makeStore({ store, asked });
    const renewed = new Promise<void>((resolve) => {
      looks.subscribe(() => {
        if (store.value?.files['plain-theme']?.version === 1) {
          resolve();
        }
      });
    });
    await looks.refreshNow();
    await renewed;
    // Only the kept one: the looks never brought here stay unasked.
    expect(asked).toEqual(['plain-theme']);
  });
});

// An administrator is listed a look in review ahead of everybody; when the
// review is given up, the listing goes back to the version everybody has
// (premium 0173). The file kept must be the one listed, lower or not.
describe("main's Store keeps the version it lists, not the highest it has seen", () => {
  const keptAt = (version: number) => {
    const store = memoryStore();
    store.value = {
      userId: ME,
      listing: [],
      files: { 'plain-theme': { version, text: FILES['plain-theme'] } },
    };
    return store;
  };

  it('renews a kept file whose version is above the one listed', async () => {
    const store = keptAt(5);
    const asked: string[] = [];
    const looks = makeStore({ store, asked });
    const renewed = new Promise<void>((resolve) => {
      looks.subscribe(() => {
        if (store.value?.files['plain-theme']?.version === 1) {
          resolve();
        }
      });
    });
    await looks.refreshNow();
    await renewed;
    expect(asked).toEqual(['plain-theme']);
  });

  it('brings the listed file when the one kept is above it', async () => {
    // The listing kept from an earlier answer, and a file above it: a new
    // store reads both and is asked for the look without asking the server
    // for the listing, so no renewal runs and `fetchPack` alone decides.
    const store = memoryStore();
    await makeStore({ store }).refreshNow();
    if (!store.value) {
      throw new Error('no record kept');
    }
    store.value = {
      ...store.value,
      files: { 'plain-theme': { version: 5, text: FILES['plain-theme'] } },
    };
    const asked: string[] = [];
    const looks = makeStore({ store, asked });
    expect(await looks.fetchPack('plain-theme')).toEqual({ ok: true });
    expect(asked).toEqual(['plain-theme']);
    expect(store.value?.files['plain-theme']?.version).toBe(1);
  });

  it('the control: a file kept at the listed version is never asked for again', async () => {
    const store = keptAt(1);
    const asked: string[] = [];
    const looks = makeStore({ store, asked });
    await looks.refreshNow();
    expect(await looks.fetchPack('plain-theme')).toEqual({ ok: true });
    expect(asked).toEqual([]);
  });
});

describe("main's Store with a look newer than this app", () => {
  it('keeps its signed file, names it, and wears only what it can draw', async () => {
    const store = memoryStore();
    const looks = makeStore({ store });
    const outcome = await looks.refreshNow();
    expect(outcome.ok).toBe(true);
    const brought = await bringAll(
      looks,
      NEWER.map(({ id }) => id),
    );
    // The mismatched file is refused; every other comes.
    expect(brought.map((each) => each.ok)).toEqual([true, true, true, false]);
    const known = looks.known();
    // The positive control: the look this app draws comes as a pack.
    expect(await worn(looks)).toEqual(['plain-theme']);
    expect([...(known?.newer ?? [])].sort()).toEqual([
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
    expect(known?.listing.find(({ id }) => id === 'future-kind')?.kind).toBe(
      'newer',
    );
  });

  it('says the same from what it kept, with no connection', async () => {
    const store = memoryStore();
    const files = lookFilesInMemory();
    const first = makeStore({ store, files });
    await first.refreshNow();
    await bringAll(
      first,
      NEWER.map(({ id }) => id),
    );
    const later = makeStore({ store, files });
    expect(later.known()?.newer.sort()).toEqual([
      'future-kind',
      'future-theme',
    ]);
    expect(await worn(later)).toEqual(['plain-theme']);
  });
});

describe("main's Store with looks in Plus", () => {
  it('a Plus member is handed a look in Plus, never one that is only sold', async () => {
    const asked: string[] = [];
    const looks = makeStore({
      looks: PLUS,
      plus: membership('active'),
      asked,
    });
    const outcome = await looks.refreshNow();
    expect(outcome.ok && outcome.store.plusMember).toBe(true);
    const brought = await bringAll(looks, [
      'plain-theme',
      'plus-theme',
      'sold-theme',
    ]);
    expect(brought).toEqual([
      { ok: true },
      { ok: true },
      { ok: false, reason: 'not-theirs' },
    ]);
    expect(await worn(looks)).toEqual(['plain-theme', 'plus-theme']);
    expect(asked.sort()).toEqual(['plain-theme', 'plus-theme']);
  });

  it('without Plus, a look in Plus is neither fetched nor worn', async () => {
    const asked: string[] = [];
    const looks = makeStore({ looks: PLUS, asked });
    const outcome = await looks.refreshNow();
    expect(outcome.ok && outcome.store.plusMember).toBe(false);
    expect(await looks.fetchPack('plus-theme')).toEqual({
      ok: false,
      reason: 'not-theirs',
    });
    await looks.fetchPack('plain-theme');
    expect(await worn(looks)).toEqual(['plain-theme']);
    expect(asked).toEqual(['plain-theme']);
  });

  it('Plus ending takes the look back at once, with no connection; what was bought stays', async () => {
    const plus = membership('active');
    const online = { up: true };
    const store = memoryStore();
    const files = lookFilesInMemory();
    const looks = makeStore({ store, files, looks: PLUS, plus, online });
    await looks.refreshNow();
    await bringAll(looks, ['plain-theme', 'plus-theme']);
    const told = jest.fn();
    looks.subscribe(told);
    online.up = false;
    plus.set('none');
    expect(told).toHaveBeenCalled();
    expect(await worn(looks)).toEqual(['plain-theme']);
    expect(looks.known()?.plusMember).toBe(false);
    // And its file is gone from the computer, as the terms say.
    expect(Object.keys(store.value?.files ?? {})).toEqual(['plain-theme']);
    expect([...files.kept.keys()]).toEqual(['plain-theme']);
  });

  it('Plus starting opens the looks it brings, fetched when wanted', async () => {
    const plus = membership('none');
    const asked: string[] = [];
    const looks = makeStore({ looks: PLUS, plus, asked });
    await looks.refreshNow();
    await looks.fetchPack('plain-theme');
    expect(await worn(looks)).toEqual(['plain-theme']);
    const asksAgain = new Promise<void>((resolve) => {
      looks.subscribe(() => {
        if (looks.known()?.plusMember) {
          resolve();
        }
      });
    });
    plus.set('active');
    await asksAgain;
    expect(await looks.fetchPack('plus-theme')).toEqual({ ok: true });
    expect(await worn(looks)).toEqual(['plain-theme', 'plus-theme']);
    expect(asked).toContain('plus-theme');
  });
});

// Ivan, 2026-12-21: "solo los que tengan cuenta se conectan a la tienda y
// siempre descarga el default y actualiza su base".
describe('the default theme, for an account that never bought it', () => {
  const LOOKS: IListed[] = [
    { id: 'plain-theme', owned: false, isDefault: true },
    { id: 'sold-theme', owned: false },
  ];
  const started = async (hasIt: boolean, store = memoryStore()) => {
    const asked: string[] = [];
    const kept: string[] = [];
    const looks = makeStore({
      asked,
      store,
      looks: LOOKS,
      defaultLook: {
        has: async () => hasIt,
        keep: ({ id, version }) => {
          kept.push(`${id}@${version}`);
        },
      },
    });
    const brought = new Promise<void>((resolve) => {
      looks.subscribe(() => {
        if (kept.length > 0) {
          resolve();
        }
      });
    });
    await looks.refreshNow();
    return { looks, asked, kept, brought };
  };

  it('is brought by itself, is theirs to wear, and becomes the base', async () => {
    const { looks, asked, kept, brought } = await started(false);
    await brought;
    expect(asked).toEqual(['plain-theme']);
    expect(kept).toEqual(['plain-theme@1']);
    expect(await worn(looks)).toEqual(['plain-theme']);
    // The control: the other one is still nobody's.
    expect(await looks.fetchPack('sold-theme')).toEqual({
      ok: false,
      reason: 'not-theirs',
    });
  });

  it('is not brought again where this computer has it', async () => {
    const { looks, asked, kept } = await started(true);
    // Another question, answered: whatever the first one began is over.
    await looks.refreshNow();
    expect(asked).toEqual([]);
    expect(kept).toEqual([]);
  });
});
