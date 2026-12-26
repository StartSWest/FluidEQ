/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Another theme made the default, through the real stores: it goes on a
 * window wearing the last one, and what its member chose over the last one
 * stays. A window as the default dressed it changes whole.
 */

import { act } from '@testing-library/react';
import type { ILookListing } from 'common/lookStore';

const pack = (id: string, shade: number, tint: string) => ({
  schema: 1,
  id,
  kind: 'theme',
  version: 1,
  names: { en: id },
  pictures: {},
  theme: { shade, tint, handle: 'rect', knob: 'classic' },
});
const FIRST = pack('blued-steel', 30, '#335577');
const SECOND = pack('jade-temple', 20, '#22aa66');
const THIRD = pack('walnut-study', 25, '#886633');

beforeAll(() => {
  Object.defineProperty(HTMLImageElement.prototype, 'decode', {
    configurable: true,
    value: () => Promise.resolve(),
  });
});

/** Every answer already on its way has landed: they are promises only. */
const settled = () => act(async () => undefined);

const open = async () => {
  jest.resetModules();
  window.localStorage.clear();
  let push: (store: unknown) => void = () => undefined;
  const store = (standing: typeof FIRST) => ({
    listing: [FIRST, SECOND, THIRD].map(({ id }): Partial<ILookListing> => ({
      id,
      kind: 'theme',
      version: 1,
      names: { en: id },
      price: 5,
      previews: [],
      parts: [],
      owned: false,
      onSale: true,
      ...(id === standing.id ? { isDefault: true } : {}),
    })),
    newer: [],
    plusMember: false,
    // Only the default's own file is everybody's (`main/plus/defaultLook.ts`).
    packs: standing === FIRST ? [] : [standing],
  });
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        getLookStore: async () => ({ ok: true, store: store(FIRST) }),
        getBundledLooks: async () => [FIRST],
        getDefaultLookId: async () => null,
        onLookStoreChanged: (listener: typeof push) => {
          push = listener;
        },
      },
    },
  });
  const worn = await import('renderer/store/wornLooks');
  await import('renderer/store/defaultTheme');
  const theme = await import('renderer/utils/theme');
  const tint = await import('renderer/utils/windowTint');
  const slider = await import('renderer/utils/sliderHandle');
  await settled();
  return {
    look: () => ({
      theme: worn.wornWindowTheme(),
      shade: theme.getThemeShade(),
      colour: tint.windowTintSnapshot().colour,
      slider: slider.getSliderHandle(),
    }),
    choose: () => {
      theme.setThemeShade(62);
      tint.setWindowTintColour('#22cc88', 150);
      slider.setSliderHandle('round');
    },
    makeDefault: async (next: typeof FIRST) => {
      push(store(next));
      await settled();
    },
  };
};

const asItCame = (each: typeof FIRST) => ({
  theme: each.id,
  shade: each.theme.shade,
  colour: each.theme.tint,
  slider: 'rect',
});

it('changes a window as the default dressed it whole, each time', async () => {
  const shown = await open();
  expect(shown.look()).toEqual(asItCame(FIRST));
  await shown.makeDefault(SECOND);
  expect(shown.look()).toEqual(asItCame(SECOND));
  await shown.makeDefault(THIRD);
  expect(shown.look()).toEqual(asItCame(THIRD));
});

it('keeps what was chosen over the last one', async () => {
  const shown = await open();
  shown.choose();
  await shown.makeDefault(SECOND);
  expect(shown.look()).toEqual({
    theme: SECOND.id,
    shade: 62,
    colour: '#22cc88',
    slider: 'round',
  });
});

it('keeps the colours once the last one’s file is gone from here', async () => {
  const shown = await open();
  await shown.makeDefault(SECOND);
  shown.choose();
  await shown.makeDefault(THIRD);
  expect(shown.look()).toMatchObject({
    theme: THIRD.id,
    shade: 62,
    colour: '#22cc88',
  });
});
