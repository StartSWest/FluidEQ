/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Each place of the window wears the drawing of the look its control was
 * chosen from (`wornDrawings.ts`). The sliders, the wave and the left column
 * were asked of the theme whatever was chosen: with Blueprint worn, Cork
 * board's sliders, wave and meter put on over it changed nothing on screen,
 * and a slider chosen alone never showed its drawing (2026-12-24).
 */

import { act, renderHook, waitFor } from '@testing-library/react';
import type { IMeterRecipe, IWaveRecipe } from 'common/instrumentPack';
import type { ILookPack } from 'common/lookPack';
import {
  COMING,
  useWornDevice,
  type TWornDevice,
} from 'renderer/device/wornDevices';
import { ownedLookPack, watchLookStore } from 'renderer/store/lookStoreState';
import 'renderer/store/wornDrawings';
import { wearInstrument } from 'renderer/store/wornInstruments';
import { takeOffWindowTheme, wearWindowTheme } from 'renderer/store/wornLooks';
import { packChoice } from 'renderer/utils/controlPack';
import {
  applyKnobDesignScope,
  setKnobDesign,
  setKnobDesignInBothWindows,
} from 'renderer/utils/knobDesign';
import {
  applySliderHandleScope,
  setSliderHandle,
  setSliderHandleInBothWindows,
} from 'renderer/utils/sliderHandle';
import { controlsPack } from '../../utils/controlsPackKit';

jest.mock('renderer/store/lookStoreState', () => ({
  defaultThemeId: () => 'blued-steel',
  ownedLookPack: jest.fn(),
  ownedLookPacks: jest.fn(() => []),
  useLookStore: jest.fn(() => ({ packs: [] })),
  watchLookStore: jest.fn(() => () => {}),
  isLookStoreSettled: jest.fn(() => false),
  isBundledLook: jest.fn(() => false),
  isLookStorePlusMember: jest.fn(() => false),
  listedLook: jest.fn(),
}));

const FACE = {
  stops: [
    { colour: '#5a3410', at: 0 },
    { colour: '#ffd9a0', at: 1 },
  ],
  light: '#ffffff',
  unlit: '#202020',
  body: 0.2,
};
const WAVE: IWaveRecipe = {
  style: 'ribbon',
  dark: FACE,
  light: FACE,
  glow: 10,
};
const INKS = {
  safe: '#3cf07a',
  hot: '#ffc23a',
  over: '#ff9d4a',
  clip: '#ff4b3a',
  well: '#0b1a12',
  unlit: '#16301f',
};
const METER: IMeterRecipe = { style: 'leds', dark: INKS, light: INKS, glow: 0 };

const wholeTheme = (id: string): ILookPack => ({
  ...controlsPack(id),
  kind: 'theme',
  theme: { shade: 30 },
  wave: WAVE,
  meter: METER,
});

const PACKS: ILookPack[] = [
  wholeTheme('blueprint'),
  wholeTheme('walnut'),
  controlsPack('cork-sliders', { knob: undefined, power: undefined }),
  controlsPack('plain-sliders', { knob: undefined, power: undefined }),
  controlsPack('cork-knob', { slider: undefined }),
  { ...controlsPack('cork-wave'), kind: 'wave', wave: WAVE },
  { ...controlsPack('cork-meter'), kind: 'meter', meter: METER },
];
const OWNED: Record<string, ILookPack> = Object.fromEntries(
  PACKS.map((pack) => [pack.id, pack]),
);

const THEMES_PAGES = [
  'window',
  'front-column',
  'front-wave',
  'main-eq',
  'graph-eq',
];
const PAGES: Record<string, string[]> = {
  blueprint: THEMES_PAGES,
  walnut: THEMES_PAGES,
  'cork-sliders': ['main-eq', 'graph-eq'],
  'cork-wave': ['front-wave'],
  'cork-meter': ['front-column'],
};
const getLookDevices = jest.fn(async (id: string) => PAGES[id] ?? []);

/** Main’s word that a look being worn has to be fetched first. */
let sayAway: (id: string) => void = () => undefined;

/** Whose drawing it is; every one says so in its code. */
const whose = (worn: TWornDevice) =>
  worn === undefined || worn === COMING ? worn : worn.code;

/** The places as the window asks for them. */
const usePlaces = () => ({
  window: whose(useWornDevice('theme', 'window')),
  column: whose(useWornDevice('column', 'front-column')),
  wave: whose(useWornDevice('wave', 'front-wave')),
  sliders: whose(useWornDevice('sliders', 'main-eq')),
  graph: whose(useWornDevice('sliders', 'graph-eq')),
});

const ALL_BLUEPRINT = {
  window: 'blueprint',
  column: 'blueprint',
  wave: 'blueprint',
  sliders: 'blueprint',
  graph: 'blueprint',
};
const NONE = {
  window: undefined,
  column: undefined,
  wave: undefined,
  sliders: undefined,
  graph: undefined,
};

const wearBlueprint = async () => {
  const { result } = renderHook(usePlaces);
  act(() => wearWindowTheme('blueprint'));
  await waitFor(() => expect(result.current).toEqual(ALL_BLUEPRINT));
  return result;
};

beforeAll(() => {
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        getLookDevices,
        onLookDevicesAway: (listener: typeof sayAway) => {
          sayAway = listener;
          return () => undefined;
        },
        readLookDevice: async (id: string) => ({ code: id, pictures: {} }),
      },
    },
  });
  jest
    .mocked(ownedLookPack)
    .mockImplementation((id) => (id === undefined ? undefined : OWNED[id]));
});

beforeEach(() => {
  act(() => {
    takeOffWindowTheme();
    applySliderHandleScope('app');
    applyKnobDesignScope('app');
    setSliderHandleInBothWindows('rect');
    setKnobDesignInBothWindows('classic');
    wearInstrument('wave', undefined);
    wearInstrument('meter', undefined);
  });
  getLookDevices.mockClear();
});

describe('whose drawing a place wears', () => {
  it('is the theme’s everywhere while all its controls are on, and nobody’s with none', async () => {
    const { result } = renderHook(usePlaces);
    expect(result.current).toEqual(NONE);
    act(() => wearWindowTheme('blueprint'));
    await waitFor(() => expect(result.current).toEqual(ALL_BLUEPRINT));
    act(() => takeOffWindowTheme());
    expect(result.current).toEqual(NONE);
  });

  it('changes with the sliders chosen over the theme, on the graph too, and nowhere else', async () => {
    const places = await wearBlueprint();
    act(() => setSliderHandle(packChoice('cork-sliders')));
    // Its place is kept while it comes: never the app's own in between.
    expect(places.current.sliders).toBe(COMING);
    await waitFor(() =>
      expect(places.current).toEqual({
        ...ALL_BLUEPRINT,
        sliders: 'cork-sliders',
        graph: 'cork-sliders',
      }),
    );
  });

  it('is nobody’s for sliders that bring no drawing, or the app’s own: the recipe is seen', async () => {
    const places = await wearBlueprint();
    const recipe = { ...ALL_BLUEPRINT, sliders: undefined, graph: undefined };
    act(() => setSliderHandle(packChoice('plain-sliders')));
    await waitFor(() => expect(places.current).toEqual(recipe));
    act(() => setSliderHandle(packChoice('blueprint')));
    await waitFor(() => expect(places.current).toEqual(ALL_BLUEPRINT));
    act(() => setSliderHandle('round'));
    expect(places.current).toEqual(recipe);
  });

  it('changes with the wave chosen over the theme', async () => {
    const places = await wearBlueprint();
    act(() => wearInstrument('wave', 'cork-wave'));
    await waitFor(() =>
      expect(places.current).toEqual({ ...ALL_BLUEPRINT, wave: 'cork-wave' }),
    );
    act(() => wearInstrument('wave', undefined));
    expect(places.current).toEqual({ ...ALL_BLUEPRINT, wave: undefined });
  });

  it('leaves the left column whole only while its knob and its meter are the theme’s', async () => {
    const places = await wearBlueprint();
    const own = { ...ALL_BLUEPRINT, column: undefined };
    act(() => setKnobDesign(packChoice('cork-knob')));
    expect(places.current).toEqual(own);
    act(() => setKnobDesign(packChoice('blueprint')));
    await waitFor(() => expect(places.current).toEqual(ALL_BLUEPRINT));
    act(() => wearInstrument('meter', 'cork-meter'));
    expect(places.current).toEqual(own);
    act(() => wearInstrument('meter', 'blueprint'));
    await waitFor(() => expect(places.current).toEqual(ALL_BLUEPRINT));
  });

  it('is, for the meter by itself, that of the look the meter was chosen from', async () => {
    const { result } = renderHook(() =>
      whose(useWornDevice('meter', 'front-column')),
    );
    expect(result.current).toBeUndefined();
    // Bought alone, over no theme.
    act(() => wearInstrument('meter', 'cork-meter'));
    await waitFor(() => expect(result.current).toBe('cork-meter'));
    // A theme's stands in the theme's own whole column, and not twice.
    await wearBlueprint();
    expect(result.current).toBeUndefined();
    // Another knob, and the column is FluidEQ's: the meter is still the theme's.
    act(() => setKnobDesign(packChoice('cork-knob')));
    await waitFor(() => expect(result.current).toBe('blueprint'));
    act(() => wearInstrument('meter', undefined));
    expect(result.current).toBeUndefined();
  });

  it('is FluidEQ’s own while the look’s files are being fetched, and never an empty place', async () => {
    let comes: (pages: string[]) => void = () => undefined;
    getLookDevices.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          comes = resolve;
        }),
    );
    const { result } = renderHook(() =>
      whose(useWornDevice('wave', 'front-wave')),
    );
    act(() => wearInstrument('wave', 'cork-wave'));
    // The control: on its way from this computer, the place is kept for it.
    expect(result.current).toBe(COMING);
    act(() => sayAway('cork-wave'));
    expect(result.current).toBeUndefined();
    await act(async () => comes(['front-wave']));
    await waitFor(() => expect(result.current).toBe('cork-wave'));
  });

  it('is that of a piece worn alone, with no theme', async () => {
    const { result } = renderHook(usePlaces);
    act(() => setSliderHandle(packChoice('cork-sliders')));
    act(() => wearInstrument('wave', 'cork-wave'));
    await waitFor(() =>
      expect(result.current).toEqual({
        ...NONE,
        sliders: 'cork-sliders',
        graph: 'cork-sliders',
        wave: 'cork-wave',
      }),
    );
  });

  it('is the compact player’s own choice there, and leaves the column be', async () => {
    const places = await wearBlueprint();
    act(() => {
      applySliderHandleScope('player');
      applyKnobDesignScope('player');
    });
    // The control: the theme dressed both windows, so nothing is fetched again.
    expect(places.current).toEqual(ALL_BLUEPRINT);
    act(() => {
      setSliderHandle(packChoice('cork-sliders'));
      setKnobDesign(packChoice('cork-knob'));
    });
    await waitFor(() =>
      expect(places.current).toEqual({
        ...ALL_BLUEPRINT,
        sliders: 'cork-sliders',
        graph: 'cork-sliders',
      }),
    );
    act(() => {
      applySliderHandleScope('app');
      applyKnobDesignScope('app');
    });
    await waitFor(() => expect(places.current).toEqual(ALL_BLUEPRINT));
  });

  it('goes with the account’s packs, and is asked for once a place', async () => {
    const places = await wearBlueprint();
    const storeChanged = () =>
      jest
        .mocked(watchLookStore)
        .mock.calls.forEach(([listener]) => listener());
    act(storeChanged);
    // The window, the column, the wave and the sliders: one ask each, though
    // the theme goes on control by control and the store has rung since.
    expect(getLookDevices.mock.calls).toEqual(
      Array.from({ length: 4 }, () => ['blueprint']),
    );
    const { blueprint } = OWNED;
    delete OWNED.blueprint;
    act(storeChanged);
    expect(places.current).toEqual(NONE);
    OWNED.blueprint = blueprint;
    act(storeChanged);
    await waitFor(() => expect(places.current).toEqual(ALL_BLUEPRINT));
  });

  it('goes from one theme to another without a place of the app’s own between', async () => {
    const places = await wearBlueprint();
    const seen: string[] = [];
    const { rerender } = renderHook(() => {
      const now = usePlaces();
      seen.push(...Object.values(now).map((one) => one ?? 'the app’s own'));
    });
    rerender();
    act(() => wearWindowTheme('walnut'));
    await waitFor(() => expect(places.current.column).toBe('walnut'));
    expect(seen).toContain(COMING);
    expect(seen).not.toContain('the app’s own');
  });
});
