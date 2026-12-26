/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The show meeting what else dresses the window, through the real stores: the
 * account losing a theme, signing out, the settings reset, the compact player
 * and a hand on the window. What is asked each time is the same: that its
 * owner has their own window back, as they left it.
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
const STEEL = pack('blued-steel', 30, '#335577');
const CATHEDRAL = pack('cathedral', 20, '#aa3322');
const WALNUT = pack('walnut-study', 25, '#886633');
const JADE = pack('jade-temple', 40, '#22aa66');

// Each case reads the stores afresh, the first of them from cold.
jest.setTimeout(60_000);

beforeAll(() => {
  Object.defineProperty(HTMLImageElement.prototype, 'decode', {
    configurable: true,
    value: () => Promise.resolve(),
  });
});

const frame = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });

/**
 * Every answer already on its way has landed. A theme is drawn out of sight
 * before it goes on (`lookRehearsal.ts`), which begins with the page's next
 * frame and is let go by the one after it.
 */
const settled = () =>
  act(async () => {
    await frame();
    await frame();
  });

interface IAccount {
  plus: boolean;
  /** Bought for good, by id. */
  bought: string[];
  signedIn: boolean;
}

/** A window whose files of Plus are all here, its stores read afresh. */
const open = async (
  account: Partial<IAccount> = {},
  isFresh = true,
  own: string | null = STEEL.id,
) => {
  jest.resetModules();
  if (isFresh) {
    window.localStorage.clear();
    window.localStorage.setItem('fluideq.windowTheme.default', 'offered');
    if (own !== null) {
      window.localStorage.setItem('fluideq.windowTheme', own);
    }
  }
  const now: IAccount = { plus: true, bought: [], signedIn: true, ...account };
  let push: (store: unknown) => void = () => undefined;
  const isTheirs = (id: string) => now.plus || now.bought.includes(id);
  const store = () => ({
    listing: [STEEL, CATHEDRAL, WALNUT, JADE].map(
      ({ id }): Partial<ILookListing> => ({
        id,
        kind: 'theme',
        version: 1,
        names: { en: id },
        price: 5,
        previews: [],
        parts: [],
        owned: now.bought.includes(id),
        onSale: true,
        soldSince: 1,
        plusFrom: 1,
      }),
    ),
    newer: [],
    plusMember: now.plus,
    packs: [CATHEDRAL, WALNUT, JADE].filter(({ id }) => isTheirs(id)),
  });
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        // As main answers: with nobody signed in there is no Store to read.
        getLookStore: async () =>
          now.signedIn
            ? { ok: true, store: store() }
            : { ok: false, reason: 'signed-out' },
        getBundledLooks: async () => [STEEL],
        getDefaultLookId: async () => null,
        fetchLookPack: async () => ({ ok: false, reason: 'failed' }),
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
  const graph = await import('renderer/utils/graphStyle');
  const player = await import('renderer/themeShow/showPlayer');
  const show = await import('renderer/themeShow/showStore');
  const before = await import('renderer/themeShow/windowBefore');
  const reset = await import('renderer/utils/settingsReset');
  await settled();
  let end: (() => void) | undefined;
  const stop = player.startThemeShow((_ms, onEnd) => {
    end = onEnd;
    return {
      drop: () => {
        end = undefined;
      },
    };
  });
  return {
    worn,
    theme,
    tint,
    slider,
    graph,
    player,
    show,
    before,
    reset,
    stop,
    look: () => ({
      theme: worn.wornWindowTheme(),
      shade: theme.getThemeShade(),
      colour: tint.windowTintSnapshot().colour,
    }),
    colour: () => {
      theme.setThemeShade(62);
      tint.setWindowTintColour('#22cc88', 150);
    },
    put: (...ids: string[]) =>
      ids.forEach((id) => show.addToShow({ id, names: { en: id } })),
    /** The wait under way comes to its end. */
    change: async () => {
      jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 60_000);
      const ended = end;
      end = undefined;
      ended?.();
      await settled();
    },
    account: async (next: Partial<IAccount>) => {
      Object.assign(now, next);
      push(now.signedIn ? store() : null);
      await settled();
    },
  };
};
type TOpen = Awaited<ReturnType<typeof open>>;
let shown: TOpen;
afterEach(() => {
  shown.stop();
  jest.restoreAllMocks();
});

const OWN = { theme: STEEL.id, shade: 62, colour: '#22cc88' };

describe('Plus ends', () => {
  it('while the show plays: their own window is back, colours and all', async () => {
    shown = await open();
    shown.colour();
    shown.put(CATHEDRAL.id, JADE.id);
    shown.player.playShow();
    await settled();
    expect(shown.look()).toMatchObject({ theme: CATHEDRAL.id, shade: 20 });
    await shown.account({ plus: false });
    expect(shown.show.themeShow().playing).toBe(false);
    expect(shown.look()).toEqual(OWN);
    expect(shown.before.windowBefore()).toBeUndefined();
  });

  it('while it is paused on a theme of Plus: the same', async () => {
    shown = await open();
    shown.colour();
    shown.put(CATHEDRAL.id, JADE.id);
    shown.player.playShow();
    await settled();
    shown.player.pauseShow();
    await shown.account({ plus: false });
    expect(shown.look()).toEqual(OWN);
    expect(shown.before.windowBefore()).toBeUndefined();
  });

  it('control: paused on a theme that is still theirs, it stays', async () => {
    shown = await open({ bought: [CATHEDRAL.id] });
    shown.colour();
    shown.put(CATHEDRAL.id, JADE.id);
    shown.player.playShow();
    await settled();
    shown.player.pauseShow();
    await shown.account({ plus: false });
    expect(shown.look()).toMatchObject({ theme: CATHEDRAL.id });
    expect(shown.before.windowBefore()?.worn.theme).toBe(STEEL.id);
  });
});

it('a bought theme asked back while signed out is there to ask for again', async () => {
  shown = await open({ plus: false, bought: [WALNUT.id, JADE.id] });
  shown.worn.wearWindowTheme(WALNUT.id);
  shown.colour();
  shown.put(JADE.id, STEEL.id);
  shown.player.playShow();
  await settled();
  expect(shown.look()).toMatchObject({ theme: JADE.id });
  await shown.account({ signedIn: false });
  shown.player.pauseShow();
  // Its file is the account's: FluidEQ's own stands in, and nothing is lost.
  shown.player.putWindowBack();
  expect(shown.look()).toMatchObject({ theme: STEEL.id });
  await shown.account({ signedIn: true });
  shown.player.putWindowBack();
  await settled();
  expect(shown.look()).toEqual({ ...OWN, theme: WALNUT.id });
});

it('a reset of the settings is not undone as the window goes', async () => {
  shown = await open();
  shown.put(CATHEDRAL.id, JADE.id);
  shown.player.playShow();
  await settled();
  shown.reset.resetSettings(window.localStorage);
  window.dispatchEvent(new Event('pagehide'));
  shown.stop();
  const again = await open({}, false);
  shown = again;
  expect(again.show.themeShow().playing).toBe(false);
  expect(again.show.themeShow().items).toHaveLength(2);
});

it('gives the compact player its own Brightness and slider back', async () => {
  shown = await open();
  const { theme, slider, player } = shown;
  theme.setThemeShade(62);
  slider.setSliderHandle('round');
  theme.applyThemeScope('player');
  slider.applySliderHandleScope('player');
  theme.setThemeShade(12);
  slider.setSliderHandle('rect');
  shown.put(CATHEDRAL.id, JADE.id);
  // Started in the compact player, asked back in the app.
  player.playShow();
  await settled();
  theme.applyThemeScope('app');
  slider.applySliderHandleScope('app');
  player.pauseShow();
  player.putWindowBack();
  await settled();
  expect([theme.getThemeShade(), slider.getSliderHandle()]).toEqual([
    62,
    'round',
  ]);
  theme.applyThemeScope('player');
  slider.applySliderHandleScope('player');
  expect([theme.getThemeShade(), slider.getSliderHandle()]).toEqual([
    12,
    'rect',
  ]);
});

it('goes on after one file that could not come', async () => {
  shown = await open();
  const { show, player } = shown;
  // Both theirs, and the second not on this computer yet.
  shown.put(STEEL.id, 'not-here');
  jest
    .spyOn(await import('renderer/store/lookStoreState'), 'listedLook')
    .mockImplementation((id) => ({ id, owned: true }) as ILookListing);
  player.playShow();
  await shown.change();
  expect(show.themeShow().playing).toBe(true);
  expect(shown.look().theme).toBe(STEEL.id);
});

it('leaves the graph’s wave hidden, as the listener had it', async () => {
  shown = await open();
  const { player } = shown;
  const wave = await import('renderer/utils/graphViewSettings');
  wave.toggleGraphWave();
  expect(wave.getGraphWaveHidden()).toBe(true);
  shown.put(CATHEDRAL.id, JADE.id);
  player.playShow();
  await settled();
  player.pauseShow();
  player.putWindowBack();
  await settled();
  expect(wave.getGraphWaveHidden()).toBe(true);
});

it('is the window they left that the free week gives back, not the show’s', async () => {
  const ME = '11111111-2222-4333-8444-555555555555';
  shown = await open({ bought: [CATHEDRAL.id, JADE.id], plus: false });
  const week = await import('renderer/dress/beforeWeek');
  shown.colour();
  shown.put(CATHEDRAL.id, JADE.id);
  shown.player.playShow();
  await settled();
  const left = shown.before.windowBefore();
  if (!left) {
    throw new Error('the show kept no window');
  }
  week.keepBeforeWeek(ME, left.worn, left);
  expect(week.readBeforeWeek(ME)).toMatchObject({
    worn: { theme: STEEL.id },
    both: { shade: { app: 62 } },
    tint: { colour: '#22cc88' },
  });
});
