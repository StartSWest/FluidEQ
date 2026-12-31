/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A look's pack crosses from main to the window once. All the account's
 * together are tens of megabytes, and they came again whole for every look
 * brought to the computer and each time the window came back to the Store
 * (`ILookStore.here`).
 */

import type { ILookPack } from '../../../common/lookPack';
import type { ILookStore } from '../../../common/lookStore';

const pack = (id: string, version = 1): ILookPack => ({
  id,
  kind: 'theme',
  version,
  names: { en: id },
  pictures: {},
});

const said = (here: string[], packs: ILookPack[] = []): ILookStore => ({
  listing: [],
  packs,
  here,
  newer: [],
  plusMember: true,
});

const HARBOUR = pack('harbour');
const MEADOW = pack('meadow');

/** The window's store, on a bridge whose answers and words the test gives. */
const open = async (answers: ILookStore[]) => {
  let push: (store: ILookStore | null) => void = () => undefined;
  const getLookStore = jest.fn(async (_have: string[], _isIn: boolean) => ({
    ok: true as const,
    store: answers.shift() ?? said([]),
  }));
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        getLookStore,
        onLookStoreChanged: (listener: typeof push) => {
          push = listener;
          return () => undefined;
        },
      },
    },
  });
  jest.resetModules();
  const store = await import('../../../renderer/store/lookStoreState');
  store.watchLookStore(() => undefined);
  await store.refreshLookStore();
  return {
    store,
    getLookStore,
    push: (next: ILookStore | null) => push(next),
    ids: () => store.ownedLookPacks().map(({ id }) => id),
  };
};

it('says which it has when it asks, and keeps them when they do not come', async () => {
  const all = said(['harbour@1', 'meadow@1'], [HARBOUR, MEADOW]);
  const { store, getLookStore, ids } = await open([
    all,
    all,
    said(['harbour@1', 'meadow@1']),
  ]);
  const before = store.ownedLookPack('harbour');
  await store.refreshLookStore();
  expect(getLookStore).toHaveBeenLastCalledWith(
    ['harbour@1', 'meadow@1'],
    false,
  );
  expect(ids()).toEqual(['harbour', 'meadow']);
  expect(store.ownedLookPack('harbour')).toBe(before);
});

it('takes in the one that came, and lets go of one that is no longer here', async () => {
  const { push, ids, store } = await open([
    said(['harbour@1'], [HARBOUR]),
    said(['harbour@1'], [HARBOUR]),
  ]);
  push(said(['harbour@1', 'meadow@1'], [MEADOW]));
  expect(ids()).toEqual(['harbour', 'meadow']);
  push(said(['meadow@2'], [pack('meadow', 2)]));
  expect(ids()).toEqual(['meadow']);
  expect(store.ownedLookPack('meadow')?.version).toBe(2);
});

it('takes no look for lost while its pack is still on its way', async () => {
  const both = said(['harbour@1', 'meadow@1'], [MEADOW]);
  const { push, ids, getLookStore } = await open([
    said(['harbour@1'], [HARBOUR]),
    said(['harbour@1'], [HARBOUR]),
    both,
  ]);
  const asked = getLookStore.mock.calls.length;
  // Main says the list changed before it has read the file.
  push(said(['harbour@1', 'meadow@1']));
  expect(ids()).toEqual(['harbour']);
  expect(getLookStore).toHaveBeenCalledTimes(asked + 1);
  await getLookStore.mock.results[asked].value;
  await Promise.resolve();
  expect(ids()).toEqual(['harbour', 'meadow']);
});

it('is whole as it comes from a main that names none', async () => {
  const { here: _none, ...whole } = said([], [HARBOUR]);
  const { push, ids } = await open([whole, whole]);
  expect(ids()).toEqual(['harbour']);
  push({ ...whole, packs: [MEADOW] });
  expect(ids()).toEqual(['meadow']);
});
