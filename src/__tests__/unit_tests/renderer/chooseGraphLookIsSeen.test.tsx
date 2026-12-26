/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A look the listener chooses is seen (`chooseGraphLook`). Every look is
 * drawn as the wave, so with the wave off (Ctrl+W's "curves only", Clean)
 * a look put on showed nothing of itself: Ivan wore four window themes on
 * 2026-12-15 over a wave hidden before the first, and saw the grid and the
 * curves each time ("not working the graph").
 *
 * The real graph store, the real theme wearing and the real Store card's
 * wear; only the account's packs and the window's colour setters stand in.
 */

import { renderHook } from '@testing-library/react';
import type { ILookPack } from 'common/lookPack';
import type { ILookListing } from 'common/lookStore';
import {
  ownedLookPack,
  ownedLookPacks,
  useLookStore,
  watchLookStore,
} from 'renderer/store/lookStoreState';
import { useLookWear } from 'renderer/store/lookWear';
import { forgetWindowTheme, wearWindowTheme } from 'renderer/store/wornLooks';
import {
  getGraphLookFamily,
  setGraphLookFamily,
} from 'renderer/utils/graphStorage';
import {
  chooseGraphLook,
  cycleGraphLook,
  cycleGraphLookUnattended,
  getGraphContents,
  getGraphLookId,
  getGraphWaveHidden,
  setGraphContents,
  setGraphLook,
  setGraphView,
} from 'renderer/utils/graphStyle';

type TGraphStyle = typeof import('renderer/utils/graphStyle');

jest.mock('renderer/store/lookStoreState', () => ({
  defaultThemeId: () => 'blued-steel',
  ownedLookPack: jest.fn(),
  ownedLookPacks: jest.fn(() => []),
  useLookStore: jest.fn(() => ({ packs: [], newer: [] })),
  watchLookStore: jest.fn(() => () => {}),
  isLookStoreSettled: jest.fn(() => false),
  isBundledLook: jest.fn(() => false),
  isLookStorePlusMember: jest.fn(() => false),
  listedLook: jest.fn(),
  refreshLookStore: jest.fn(),
}));
jest.mock('renderer/store/lookWorn', () => ({
  useLookWorn: jest.fn(() => false),
  useWornControls: jest.fn(() => ({ wear: jest.fn(), takeOff: jest.fn() })),
}));
// The inks of a DSP skin's plate and glass read the whole theme; not asked
// about here.
jest.mock('renderer/store/stageSides', () => ({ setStageSides: jest.fn() }));
jest.mock('renderer/utils/theme', () => ({
  DEFAULT_SHADE: 40,
  setThemeShadeInBothWindows: jest.fn(),
  // A window that never moves: what goes with the side goes on at once.
  setThemeShadeSide: jest.fn(
    (_side: unknown, step?: { alongside?: () => void }) => step?.alongside?.(),
  ),
}));
jest.mock('renderer/utils/windowTint', () => ({
  setWindowTint: jest.fn(),
  setWindowTintColour: jest.fn(),
}));
jest.mock('renderer/utils/knobDesign', () => ({
  KNOB_DESIGNS: [],
  setKnobDesignInBothWindows: jest.fn(),
  takeOffKnobDesignWhereWorn: jest.fn(),
}));
jest.mock('renderer/utils/sliderHandle', () => ({
  SLIDER_HANDLES: [],
  setSliderHandleInBothWindows: jest.fn(),
  takeOffSliderHandleWhereWorn: jest.fn(),
}));

const LEDBARS: NonNullable<ILookPack['graph']> = {
  style: 'ledbars',
  palette: 'level',
  stops: [
    { colour: '#5a0a14', at: 0 },
    { colour: '#e0283c', at: 0.6 },
    { colour: '#ffd0d4', at: 1 },
  ],
  tuning: { glow: 0.5 },
};

const carbon = (graph?: ILookPack['graph'], version = 5): ILookPack => ({
  id: 'carbon-racing',
  kind: 'theme',
  version,
  names: { en: 'Carbon racing' },
  pictures: {},
  theme: { shade: 30, tint: '#e0283c' },
  ...(graph ? { graph } : {}),
});

/** The account has these packs, as the Store's answer would say. */
const own = (packs: ILookPack[]) => {
  jest
    .mocked(ownedLookPack)
    .mockImplementation((id) => packs.find((pack) => pack.id === id));
  jest.mocked(ownedLookPacks).mockImplementation(() => packs);
  jest
    .mocked(useLookStore)
    .mockImplementation(() => ({ packs, newer: [] }) as never);
};

/** What the store rings when the account's packs change. */
const storeChanged = () =>
  jest.mocked(watchLookStore).mock.calls.forEach(([listener]) => listener());

/** The graph as Ivan's window had it: a standard look, its wave hidden. */
const curvesOnly = () => {
  setGraphContents('curves');
  expect(getGraphWaveHidden()).toBe(true);
};

describe('a look chosen is seen, wave and all', () => {
  beforeEach(() => {
    forgetWindowTheme();
    own([]);
    setGraphView('normal');
    // Both families' waves on, the standard family's look on the graph.
    setGraphLook('premium:aurora');
    setGraphContents('everything');
    setGraphLook('analyzer-auto');
    setGraphContents('everything');
  });

  it('a window theme worn over "curves only" shows the graph look it brings', () => {
    curvesOnly();
    own([carbon(LEDBARS)]);
    wearWindowTheme('carbon-racing');
    expect(getGraphLookId()).toBe('store-look:carbon-racing');
    expect(getGraphWaveHidden()).toBe(false);
  });

  it('and over Clean, which took the wave off the paper', () => {
    setGraphContents('clean');
    own([carbon(LEDBARS)]);
    wearWindowTheme('carbon-racing');
    expect(getGraphContents()).not.toBe('clean');
    expect(getGraphWaveHidden()).toBe(false);
  });

  it('stays seen after a restart: the wave shown is stored', () => {
    curvesOnly();
    own([carbon(LEDBARS)]);
    wearWindowTheme('carbon-racing');
    // A fresh graph store over what is stored, which is what a restart is.
    let restarted: TGraphStyle | undefined;
    jest.isolateModules(() => {
      // eslint-disable-next-line global-require -- a fresh copy, read with what is stored now
      restarted = require('renderer/utils/graphStyle');
    });
    if (!restarted) {
      throw new Error('the graph store did not load again');
    }
    restarted.setGraphView('normal');
    expect(restarted.getGraphLookId()).toBe('store-look:carbon-racing');
    expect(restarted.getGraphWaveHidden()).toBe(false);
  });

  // Nobody chose it now: a graph look a theme's pack brings with an update
  // goes on, and the wave stays as the listener set it.
  it('a pack’s update that brings a graph look leaves the wave as it was', () => {
    own([carbon(undefined, 4)]);
    wearWindowTheme('carbon-racing');
    curvesOnly();
    own([carbon(LEDBARS)]);
    storeChanged();
    expect(getGraphLookId()).toBe('store-look:carbon-racing');
    expect(getGraphWaveHidden()).toBe(true);
  });

  it('a Store graph style put on from its card shows itself', () => {
    curvesOnly();
    own([
      {
        id: 'red-line',
        kind: 'graph',
        version: 1,
        names: { en: 'Red line' },
        pictures: {},
        graph: LEDBARS,
      },
    ]);
    const listing: ILookListing = {
      id: 'red-line',
      kind: 'graph',
      version: 1,
      price: 3,
      names: { en: 'Red line' },
      previews: [],
      parts: [],
      owned: true,
      onSale: true,
    };
    const { result } = renderHook(() => useLookWear(listing));
    if (result.current.state !== 'ready') {
      throw new Error(`the card offers ${result.current.state}, not to wear`);
    }
    result.current.wear();
    expect(getGraphLookId()).toBe('store-look:red-line');
    expect(getGraphWaveHidden()).toBe(false);
  });

  // Each family of look keeps its own wave (`lookFamilyOf`): the one shown
  // is the chosen look's, so it is shown after the look is on.
  it('shows the wave of the chosen look’s family, and leaves the other’s', () => {
    curvesOnly();
    setGraphLookFamily('plus');
    setGraphContents('curves');
    setGraphLookFamily('standard');
    chooseGraphLook('premium:aurora');
    expect(getGraphLookFamily()).toBe('plus');
    expect(getGraphWaveHidden()).toBe(false);
    setGraphLookFamily('standard');
    expect(getGraphWaveHidden()).toBe(true);
  });

  // The arrows, Space and the View menu's Next: a step by hand is a choice.
  it('a look stepped to by hand shows itself', () => {
    curvesOnly();
    cycleGraphLook(1);
    expect(getGraphLookId()).not.toBe('analyzer-auto');
    expect(getGraphWaveHidden()).toBe(false);
  });

  it('Auto’s step, with nobody choosing, leaves the wave as it was', () => {
    curvesOnly();
    cycleGraphLookUnattended(1);
    expect(getGraphLookId()).not.toBe('analyzer-auto');
    expect(getGraphWaveHidden()).toBe(true);
  });

  it('shows it again when the look chosen is the one already on', () => {
    curvesOnly();
    chooseGraphLook('analyzer-auto');
    expect(getGraphWaveHidden()).toBe(false);
  });
});
