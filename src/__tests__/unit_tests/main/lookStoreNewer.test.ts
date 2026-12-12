/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Main's Store (`main/plus/lookStore.ts`) with a look published after this
 * app was built: its signed file is fetched and kept, the window is told the
 * look needs a newer FluidEQ, and it is never handed over as a pack to wear.
 * Beside it a look this app draws, which comes through as a pack: the
 * positive control. Only the server and the signature are stand-ins.
 */

import {
  createLookStore,
  type ILookStoreRecord,
} from '../../../main/plus/lookStore';
import type { IEncryptedJsonStore } from '../../../main/encryptedJsonStore';

const ME = '00000000-0000-4000-8000-000000000001';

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
};

const listing = Object.keys(FILES).map((id) => ({
  id,
  kind: id === 'future-kind' ? 'app-sounds' : 'theme',
  version: 1,
  price: 3,
  names: { en: id },
  previews: [],
  owned: true,
  onSale: true,
}));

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

const makeStore = (store = memoryStore()) =>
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
    store,
    verify: (envelope) =>
      FILES[Buffer.from(envelope.payload, 'base64').toString('utf8')],
    media: async (_auth, item) => {
      const id = 'lookPack' in item ? item.lookPack : '';
      return {
        kind: 'bytes',
        bytes: new Uint8Array(Buffer.from(JSON.stringify(envelopeOf(id)))),
      };
    },
    fetchImpl: (async (url: string | URL) =>
      String(url).endsWith('/rpc/look_packs')
        ? new Response(JSON.stringify(listing), { status: 200 })
        : new Response('{}', { status: 404 })) as typeof fetch,
  });

describe("main's Store with a look newer than this app", () => {
  it('keeps its signed file, names it, and wears only what it can draw', async () => {
    const store = memoryStore();
    const outcome = await makeStore(store).refreshNow();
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
    await makeStore(store).refreshNow();
    const later = makeStore(store);
    expect(later.known()?.newer.sort()).toEqual([
      'future-kind',
      'future-theme',
    ]);
    expect(later.known()?.packs.map(({ id }) => id)).toEqual(['plain-theme']);
  });
});
