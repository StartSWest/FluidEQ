/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The window's side of a default theme that is kept up to date
 * (`lookStoreState.ts`, `main/plus/defaultLook.ts`): the one an account
 * brings is everybody's on this computer, signing out included.
 */

import type { ILookPack } from 'common/lookPack';
import type { ILookStore } from 'common/lookStore';

const theme = (id: string, version: number): ILookPack => ({
  id,
  kind: 'theme',
  version,
  names: { en: id },
  pictures: {},
  theme: { shade: 20 },
});

const storeOf = (pack: ILookPack, isDefault: boolean): ILookStore => ({
  listing: [
    {
      id: pack.id,
      kind: 'theme',
      version: pack.version,
      price: 1,
      names: pack.names,
      previews: [],
      parts: [],
      owned: false,
      onSale: true,
      ...(isDefault ? { isDefault: true } : {}),
    },
  ],
  packs: [pack],
  newer: [],
  plusMember: false,
});

const open = async (toldId: string | null = null) => {
  let push: (store: ILookStore | null) => void = () => undefined;
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        getLookStore: async () => ({ ok: false, reason: 'signed-out' }),
        getBundledLooks: async () => [theme('blued-steel', 7)],
        getDefaultLookId: async () => toldId,
        onLookStoreChanged: (listener: typeof push) => {
          push = listener;
          return () => undefined;
        },
      },
    },
  });
  jest.resetModules();
  const state = await import('renderer/store/lookStoreState');
  state.watchLookStore(() => undefined);
  await state.learnDefaultTheme();
  return { state, push: (store: ILookStore | null) => push(store) };
};

describe('the default theme in the window', () => {
  it('is the edition the app brings while the Store still has an older one', async () => {
    const { state, push } = await open();
    await state.learnBundledLooks();
    push(storeOf(theme('blued-steel', 6), true));
    expect(state.ownedLookPack('blued-steel')?.version).toBe(7);
    // Given to the account and not as the default, the same.
    push(storeOf(theme('blued-steel', 5), false));
    expect(state.ownedLookPack('blued-steel')?.version).toBe(7);
    // And the Store's as soon as it is the newer one.
    push(storeOf(theme('blued-steel', 8), true));
    expect(state.ownedLookPack('blued-steel')?.version).toBe(8);
  });

  it('is the app’s own until an account brings one, and then that one for good', async () => {
    const { state, push } = await open();
    expect(state.defaultThemeId()).toBe('blued-steel');
    push(storeOf(theme('jade', 2), true));
    expect(state.defaultThemeId()).toBe('jade');
    // Signed out: nobody's looks, and the default is still here to be worn.
    push(null);
    expect(state.defaultThemeId()).toBe('jade');
    expect(state.isBundledLook('jade')).toBe(true);
    expect(state.ownedLookPack('jade')?.version).toBe(2);
    expect(state.isBundledLook('blued-steel')).toBe(true);
  });

  it('takes the place of the app’s own version of the same theme', async () => {
    const { state, push } = await open();
    push(storeOf(theme('blued-steel', 8), true));
    push(null);
    expect(state.ownedLookPack('blued-steel')?.version).toBe(8);
  });

  it('is what main kept, with nobody signed in', async () => {
    const { state } = await open('jade');
    expect(state.defaultThemeId()).toBe('jade');
  });

  it('is not a look the account merely has', async () => {
    const { state, push } = await open();
    push(storeOf(theme('jade', 2), false));
    expect(state.defaultThemeId()).toBe('blued-steel');
    push(null);
    expect(state.ownedLookPack('jade')).toBeUndefined();
  });
});
