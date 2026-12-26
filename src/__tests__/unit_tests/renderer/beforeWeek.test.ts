/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The window comes back as it was when the free week ends, as the app says
 * it will: through the real stores a theme is worn and let go by, with the
 * listing pushed as main pushes it.
 */

import { act } from '@testing-library/react';
import type { ILookListing } from 'common/lookStore';
import type { IWornChoices } from 'renderer/store/wornLooksReport';

const ME = '11111111-2222-4333-8444-555555555555';
const pack = (id: string, shade: number, tint: string) => ({
  schema: 1,
  id,
  kind: 'theme',
  version: 1,
  names: { en: id },
  pictures: {},
  theme: { shade, tint, handle: 'rect', knob: 'classic' },
});
const STEEL = pack('blued-steel', 30, '#335577');
const CATHEDRAL = pack('cathedral', 20, '#aa3322');
const WALNUT = pack('walnut-study', 25, '#886633');

type TOwn = 'default' | 'removed' | 'bought';

// jsdom draws no picture; a theme's own are decoded before they show.
beforeAll(() => {
  Object.defineProperty(HTMLImageElement.prototype, 'decode', {
    configurable: true,
    value: () => Promise.resolve(),
  });
});

/** Every answer already on its way has landed: they are promises only. */
const settled = () => act(async () => undefined);

/** The window of somebody whose own theme is `own`, its stores read afresh. */
const open = async (own: TOwn) => {
  jest.resetModules();
  window.localStorage.clear();
  window.localStorage.setItem(
    'fluideq.windowTheme.default',
    own === 'removed' ? 'removed' : 'offered',
  );
  if (own !== 'removed') {
    window.localStorage.setItem(
      'fluideq.windowTheme',
      own === 'bought' ? WALNUT.id : STEEL.id,
    );
  }
  let member = false;
  let push: (store: unknown) => void = () => undefined;
  const look = (id: string, owned: boolean): Partial<ILookListing> => ({
    id,
    kind: 'theme',
    version: 1,
    names: { en: id },
    price: 5,
    previews: [],
    parts: [],
    owned,
    onSale: true,
    soldSince: 1,
    plusFrom: 1,
  });
  const store = () => ({
    listing: [
      look(STEEL.id, false),
      look(CATHEDRAL.id, false),
      look(WALNUT.id, own === 'bought'),
    ],
    newer: [],
    plusMember: member,
    packs: [
      ...(member ? [CATHEDRAL] : []),
      ...(own === 'bought' ? [WALNUT] : []),
    ],
  });
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        getLookStore: async () => ({ ok: true, store: store() }),
        getBundledLooks: async () => [STEEL],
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
  const knob = await import('renderer/utils/knobDesign');
  const graph = await import('renderer/utils/graphStyle');
  const before = await import('renderer/dress/beforeWeek');
  await settled();
  const choices = (): IWornChoices => ({
    theme: worn.wornWindowTheme(),
    rack: undefined,
    graph: graph.getGraphLookId(),
    wave: undefined,
    meter: undefined,
    slider: slider.getSliderHandle(),
    knob: knob.getKnobDesign(),
  });
  return {
    before,
    choices,
    look: () => ({
      ...choices(),
      shade: theme.getThemeShade(),
      tint: tint.windowTintSnapshot(),
    }),
    colour: () => {
      theme.setThemeShade(62);
      tint.setWindowTintColour('#22cc88', 150);
    },
    wear: (id: string) => worn.wearWindowTheme(id),
    plus: async (next: boolean) => {
      member = next;
      push(store());
      await settled();
    },
  };
};

it.each(['default', 'removed', 'bought'] as const)(
  'comes back as it was, colours and all: %s',
  async (own) => {
    const shown = await open(own);
    shown.colour();
    const was = shown.look();
    shown.before.keepBeforeWeek(ME, shown.choices());
    await shown.plus(true);
    shown.wear(CATHEDRAL.id);
    await settled();
    expect(shown.look()).not.toEqual(was);
    shown.before.noteWeekWorn(ME, shown.choices());
    await shown.plus(false);
    // Control: the look going does not bring the window back by itself.
    expect(shown.look()).not.toEqual(was);
    shown.before.putBackBeforeWeek(ME, shown.choices());
    await settled();
    expect(shown.look()).toEqual(was);
    // Once: what they choose from here on is theirs.
    expect(shown.before.readBeforeWeek(ME)).toBeUndefined();
  },
);

it('leaves a window that was in nothing of Plus when the week ended', async () => {
  const shown = await open('default');
  shown.before.keepBeforeWeek(ME, shown.choices());
  await shown.plus(true);
  shown.colour();
  const chosen = shown.look();
  shown.before.noteWeekWorn(ME, shown.choices());
  await shown.plus(false);
  shown.before.putBackBeforeWeek(ME, shown.choices());
  await settled();
  expect(shown.look()).toEqual(chosen);
});

it('gives the compact player what it had, apart from the app’s', async () => {
  const shown = await open('default');
  const slider = await import('renderer/utils/sliderHandle');
  const theme = await import('renderer/utils/theme');
  const inPlayer = <T>(read: () => T): T => {
    slider.applySliderHandleScope('player');
    theme.applyThemeScope('player');
    const had = read();
    slider.applySliderHandleScope('app');
    theme.applyThemeScope('app');
    return had;
  };
  const player = () =>
    inPlayer(() => [slider.getSliderHandle(), theme.getThemeShade()]);
  shown.colour();
  inPlayer(() => {
    slider.setSliderHandle('round');
    theme.setThemeShade(12);
  });
  const was = [shown.look(), player()];
  shown.before.keepBeforeWeek(ME, shown.choices());
  await shown.plus(true);
  shown.wear(CATHEDRAL.id);
  await settled();
  // Control: a theme is the whole look in both.
  expect(player()).toEqual(['rect', 20]);
  shown.before.noteWeekWorn(ME, shown.choices());
  await shown.plus(false);
  shown.before.putBackBeforeWeek(ME, shown.choices());
  await settled();
  expect([shown.look(), player()]).toEqual(was);
});

it('is one account’s, and a file that does not read is none', async () => {
  const shown = await open('default');
  shown.before.keepBeforeWeek(ME, shown.choices());
  expect(shown.before.readBeforeWeek(ME)).toBeDefined();
  expect(shown.before.readBeforeWeek(ME.replace('1', '9'))).toBeUndefined();
  window.localStorage.setItem('fluideq.beforeWeek', '{"account":');
  expect(shown.before.readBeforeWeek(ME)).toBeUndefined();
});
