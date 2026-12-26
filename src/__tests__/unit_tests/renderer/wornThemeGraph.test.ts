/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A window theme puts on the graph's look it brings when it is worn (Ivan,
 * 2026-12-13: "windows theme needs to bring also standard viz with them so
 * the entire look comes with them"), under the theme's own Store id, so the
 * graph goes back to the look before it if the theme is ever gone. One this
 * app does not draw, or a theme that brings none, leaves the graph alone.
 */

import type { ILookPack } from 'common/lookPack';
import {
  chooseGraphLook,
  setGraphLook,
  showGraphLook,
} from 'renderer/utils/graphStyle';
import { takeOffKnobDesignWhereWorn } from 'renderer/utils/knobDesign';
import {
  setSliderHandleInBothWindows,
  takeOffSliderHandleWhereWorn,
} from 'renderer/utils/sliderHandle';
import { setThemeShadeInBothWindows } from 'renderer/utils/theme';
import { ownedLookPack, watchLookStore } from 'renderer/store/lookStoreState';
import { takeOffWindowTheme, wearWindowTheme } from 'renderer/store/wornLooks';

/** What the module watches the account's packs with, as the store would ring it. */
const storeChanged = () =>
  jest.mocked(watchLookStore).mock.calls.forEach(([listener]) => listener());

jest.mock('renderer/utils/graphStyle', () => ({
  chooseGraphLook: jest.fn(),
  getGraphLookId: jest.fn(),
  setGraphLook: jest.fn(),
  showGraphLook: jest.fn(),
  takeOffStoreGraphLook: jest.fn(),
}));
jest.mock('renderer/store/lookStoreState', () => ({
  defaultThemeId: () => 'blued-steel',
  ownedLookPack: jest.fn(),
  ownedLookPacks: jest.fn(() => []),
  useLookStore: jest.fn(() => ({ packs: [] })),
  watchLookStore: jest.fn(() => () => {}),
  // Whether a worn theme is still the account's (`letGoOfLostTheme`).
  isLookStoreSettled: jest.fn(() => false),
  isBundledLook: jest.fn(() => false),
  isLookStorePlusMember: jest.fn(() => false),
  listedLook: jest.fn(),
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
  SLIDER_HANDLES: ['round', 'rect'],
  setSliderHandleInBothWindows: jest.fn(),
  takeOffSliderHandleWhereWorn: jest.fn(),
}));

const theme = (graph?: ILookPack['graph']): ILookPack => ({
  id: 'walnut-study',
  kind: 'theme',
  version: 2,
  names: { en: 'Walnut study' },
  pictures: {},
  theme: { shade: 30, tint: '#c0803c' },
  ...(graph ? { graph } : {}),
});

const AFTERGLOW: NonNullable<ILookPack['graph']> = {
  style: 'afterglow',
  palette: 'level',
  stops: [
    { colour: '#5a3410', at: 0 },
    { colour: '#ffd9a0', at: 1 },
  ],
  tuning: { glow: 0.5 },
};

const wear = (pack: ILookPack) => {
  jest
    .mocked(ownedLookPack)
    .mockImplementation((id) => (id === pack.id ? pack : undefined));
  wearWindowTheme(pack.id);
};

describe('a window theme worn with the graph look it brings', () => {
  beforeEach(() => {
    jest.mocked(chooseGraphLook).mockClear();
  });

  // Chosen with the theme, so seen: wave and all (`chooseGraphLookIsSeen`).
  it('puts its graph look on, under the theme’s Store id', () => {
    wear(theme(AFTERGLOW));
    expect(chooseGraphLook).toHaveBeenCalledWith('store-look:walnut-study');
  });

  // The default theme at a first launch: seen as well, and nobody's choice
  // (`chosenGraphLook.ts`).
  it('puts it on as the app’s own when the app put the theme on', () => {
    const pack = theme(AFTERGLOW);
    jest.mocked(ownedLookPack).mockReturnValue(pack);
    wearWindowTheme(pack.id, 'store');
    expect(showGraphLook).toHaveBeenCalledWith('store-look:walnut-study');
    expect(chooseGraphLook).not.toHaveBeenCalled();
  });

  it('leaves the graph as it is when the form is one this app does not draw', () => {
    wear(theme({ ...AFTERGLOW, style: 'a-form-from-later' }));
    expect(chooseGraphLook).not.toHaveBeenCalled();
  });

  it('leaves the graph as it is when the theme brings none', () => {
    wear(theme());
    expect(chooseGraphLook).not.toHaveBeenCalled();
  });

  // The compact player too (Ivan, 2026-12-13: "each look need to come with
  // the amp version too"): its Brightness and controls in both windows.
  it('sets its Brightness and its slider in both windows', () => {
    const pack = theme(AFTERGLOW);
    wear({ ...pack, theme: { shade: 30, tint: '#c0803c', handle: 'round' } });
    expect(setThemeShadeInBothWindows).toHaveBeenCalledWith(30);
    expect(setSliderHandleInBothWindows).toHaveBeenCalledWith('round');
  });

  // Taken off, in both windows as it was worn in both: the Brightness of a
  // first launch, and its knob and slider wherever they are still its own.
  it('takes its Brightness, knob and slider off in both windows', () => {
    wear(theme(AFTERGLOW));
    jest.mocked(setThemeShadeInBothWindows).mockClear();
    takeOffWindowTheme();
    expect(setThemeShadeInBothWindows).toHaveBeenCalledWith(40);
    expect(takeOffSliderHandleWhereWorn).toHaveBeenCalledWith(
      'pack:walnut-study',
    );
    expect(takeOffKnobDesignWhereWorn).toHaveBeenCalledWith(
      'pack:walnut-study',
    );
  });
});

/**
 * A theme is put on once, when chosen; a pack the Store raised later with a
 * graph look never showed it (Ivan, 2026-12-14: "fix the themes so the
 * include a viz": Walnut study, worn on 12-13, kept the graph's own look).
 */
describe('a worn theme whose pack comes back with a graph look', () => {
  const arrives = (pack: ILookPack) => {
    jest
      .mocked(ownedLookPack)
      .mockImplementation((id) => (id === pack.id ? pack : undefined));
    storeChanged();
  };

  beforeEach(() => {
    window.localStorage.clear();
    jest.mocked(setGraphLook).mockClear();
    jest.mocked(chooseGraphLook).mockClear();
    jest.mocked(setThemeShadeInBothWindows).mockClear();
  });

  it('puts the new graph look on, and nothing it had already set', () => {
    wear({ ...theme(), version: 1 });
    jest.mocked(setThemeShadeInBothWindows).mockClear();
    arrives(theme(AFTERGLOW));
    expect(setGraphLook).toHaveBeenCalledWith('store-look:walnut-study');
    // Nobody chose it now: the wave stays as the listener left it.
    expect(chooseGraphLook).not.toHaveBeenCalled();
    // Its Brightness was set when it was worn and may have been moved since.
    expect(setThemeShadeInBothWindows).not.toHaveBeenCalled();
  });

  it('puts it on once: a look chosen afterwards stays', () => {
    wear({ ...theme(), version: 1 });
    arrives(theme(AFTERGLOW));
    jest.mocked(setGraphLook).mockClear();
    arrives(theme(AFTERGLOW));
    expect(setGraphLook).not.toHaveBeenCalled();
  });

  it('catches up a theme worn before what it put on was kept', () => {
    wear({ ...theme(), version: 1 });
    window.localStorage.removeItem('fluideq.windowTheme.parts');
    jest.mocked(setThemeShadeInBothWindows).mockClear();
    arrives(theme(AFTERGLOW));
    expect(setGraphLook).toHaveBeenCalledWith('store-look:walnut-study');
    expect(setThemeShadeInBothWindows).not.toHaveBeenCalled();
  });

  it('leaves the graph alone while the pack still brings none', () => {
    wear(theme());
    arrives(theme());
    expect(setGraphLook).not.toHaveBeenCalled();
  });

  it('leaves the graph alone once the theme is taken off', () => {
    wear({ ...theme(), version: 1 });
    takeOffWindowTheme();
    jest.mocked(setGraphLook).mockClear();
    arrives(theme(AFTERGLOW));
    expect(setGraphLook).not.toHaveBeenCalled();
  });
});
