/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The window opens in what it was left wearing (`looksAtHand.ts`), which its
 * first render waits for. The looks came with the Store's answer, which waits
 * for the server: every launch drew FluidEQ's own look and then the theme,
 * and one with no connection never drew the theme (2026-12-24).
 */

import type { ILookPack } from 'common/lookPack';
import type { ILookStore, TLookStoreOutcome } from 'common/lookStore';
import type * as LookStoreState from 'renderer/store/lookStoreState';
import type * as LooksAtHand from 'renderer/store/looksAtHand';

const pack = (id: string, version = 1): ILookPack => ({
  id,
  kind: 'theme',
  version,
  names: { en: id },
  pictures: {},
  theme: { shade: 30 },
});
const STEEL = pack('blued-steel');

const storeOf = (...packs: ILookPack[]): ILookStore => ({
  listing: packs.map(({ id, kind, version, names }) => ({
    id,
    kind,
    version,
    price: 3,
    names,
    previews: [],
    parts: [],
    owned: true,
    onSale: true,
  })),
  packs,
  newer: [],
  plusMember: true,
});

/** What a window was left wearing: seven looks, one of them in two places. */
const LEFT_WEARING = {
  'fluideq.windowTheme': 'cork',
  'fluideq.rackSkin': 'cork',
  'fluideq-graph-style': 'store-look:aurora',
  'fluideq.wornWave': 'neon-wave',
  'fluideq.wornMeter': 'brass-meter',
  'fluideq.sliderHandle': 'pack:cork-handle',
  'fluideq.sliderHandle.player': 'round',
  'fluideq.knobDesign': 'pack:brass-knob',
  'fluideq.knobDesign.player': 'pack:steel-knob',
};

/**
 * A window opened on that storage, its Store answering when the test says so
 * and this computer having the files of `kept`.
 */
const open = async ({
  stored = LEFT_WEARING,
  kept = [pack('cork')],
}: {
  stored?: Record<string, string>;
  kept?: ILookPack[];
} = {}) => {
  window.localStorage.clear();
  Object.entries(stored).forEach(([key, value]) =>
    window.localStorage.setItem(key, value),
  );
  let answer: (outcome: TLookStoreOutcome) => void = () => undefined;
  let push: (store: ILookStore | null) => void = () => undefined;
  const getKeptLooks = jest.fn(async (ids: string[]) =>
    kept.filter(({ id }) => ids.includes(id)),
  );
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        getLookStore: () =>
          new Promise<TLookStoreOutcome>((resolve) => {
            answer = resolve;
          }),
        getKeptLooks,
        getBundledLooks: async () => [STEEL],
        getDefaultLookId: async () => null,
        getLookDevices: async () => [],
        onLookStoreChanged: (listener: typeof push) => {
          push = listener;
          return () => undefined;
        },
      },
    },
  });
  jest.resetModules();
  const state: typeof LookStoreState =
    await import('renderer/store/lookStoreState');
  const { default: looksAtHand }: typeof LooksAtHand =
    await import('renderer/store/looksAtHand');
  return {
    state,
    looksAtHand,
    getKeptLooks,
    push: (store: ILookStore | null) => push(store),
    /** The server's word, heard to the end. */
    server: async (outcome: TLookStoreOutcome) => {
      answer(outcome);
      await Promise.resolve();
      await Promise.resolve();
    },
  };
};

it('knows the theme it was left in before the server has said anything', async () => {
  const { state, looksAtHand } = await open();
  // The control: nothing is known as the window's script ends.
  expect(state.ownedLookPack('cork')).toBeUndefined();
  await looksAtHand();
  expect(state.ownedLookPack('cork')?.version).toBe(1);
  expect(state.areBundledLooksKnown()).toBe(true);
  expect(state.isDefaultThemeKnown()).toBe(true);
  expect(state.ownedLookPack('blued-steel')).toBe(STEEL);
  // The listing is still to come: no shelf is empty and no look is gone.
  expect(state.isLookStoreSettled()).toBe(false);
});

it('asks for each look it was left wearing, in both its modes, once', async () => {
  const { looksAtHand, getKeptLooks } = await open();
  await looksAtHand();
  expect(getKeptLooks).toHaveBeenCalledTimes(1);
  expect([...getKeptLooks.mock.calls[0][0]].sort()).toEqual([
    'aurora',
    'brass-knob',
    'brass-meter',
    'cork',
    'cork-handle',
    'neon-wave',
    'steel-knob',
  ]);
});

it('keeps wearing them with no connection, and takes the server’s once it answers', async () => {
  const offline = await open();
  await offline.looksAtHand();
  await offline.server({ ok: false, reason: 'offline' });
  expect(offline.state.ownedLookPack('cork')?.version).toBe(1);

  const online = await open();
  await online.looksAtHand();
  await online.server({ ok: true, store: storeOf(pack('cork', 2)) });
  expect(online.state.ownedLookPack('cork')?.version).toBe(2);
  expect(online.state.isLookStoreSettled()).toBe(true);
});

it('never puts them over a server that answered first, nor on another account', async () => {
  const quick = await open();
  await quick.server({ ok: true, store: storeOf(pack('cork', 2)) });
  await quick.looksAtHand();
  expect(quick.state.ownedLookPack('cork')?.version).toBe(2);

  const other = await open();
  const known = other.looksAtHand();
  other.push(null);
  await known;
  expect(other.state.ownedLookPack('cork')).toBeUndefined();
});

it('opens a window that wears nothing, and one whose main has no such answer', async () => {
  const bare = await open({ stored: {}, kept: [pack('cork')] });
  await bare.looksAtHand();
  expect(bare.state.ownedLookPack('cork')).toBeUndefined();

  const old = await open();
  Reflect.deleteProperty(window.electron.ipcRenderer, 'getKeptLooks');
  await old.looksAtHand();
  expect(old.state.ownedLookPack('blued-steel')).toBe(STEEL);
});
