/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The plate under the equaliser's and the rack's pages is the worn window
 * theme's, and a DSP skin is a stage's own (Ivan, 2026-12-14: "those skins
 * are from the window's theme; what I want with DSP is the UI format and
 * possibly a skin inside the DSP's own card", "otherwise there is no point
 * in having a DSP skin"). So the theme draws the plate for as long as it is
 * worn, whatever skin the stage wears, and the root says when that skin is
 * the theme's own, which is when the stage lies on the plate with no card.
 */

import type { ILookPack, IPlate } from 'common/lookPack';
import { ownedLookPack } from 'renderer/store/lookStoreState';
import {
  takeOffWindowTheme,
  wearRackSkin,
  wearWindowTheme,
} from 'renderer/store/wornLooks';

jest.mock('renderer/utils/graphStyle', () => ({
  getGraphLookId: jest.fn(),
  setGraphLook: jest.fn(),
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
  SLIDER_HANDLES: [],
  setSliderHandleInBothWindows: jest.fn(),
  takeOffSliderHandleWhereWorn: jest.fn(),
}));

const plate = (base: string): IPlate => ({
  base,
  panel: '#202020',
  inkMuted: '#d0d0d0',
  inkFaint: '#e0e0e0',
  edge: '#808080',
  skin: [],
});

const rack = (base: string): NonNullable<ILookPack['rack']> => ({
  dark: plate(base),
  light: plate('#f0f0f0'),
});

const WALNUT: ILookPack = {
  id: 'walnut-study',
  kind: 'theme',
  version: 3,
  names: { en: 'Walnut study' },
  pictures: {},
  theme: { shade: 30 },
  rack: rack('#3a2414'),
};

const CARBON: ILookPack = {
  id: 'carbon-console',
  kind: 'rack',
  version: 3,
  names: { en: 'Carbon console' },
  pictures: {},
  rack: rack('#0c0d0f'),
};

/** A theme of colours alone, as the first ones were. */
const PLAIN: ILookPack = {
  id: 'ocean',
  kind: 'theme',
  version: 1,
  names: { en: 'Ocean' },
  pictures: {},
  theme: { shade: 57 },
};

/** A theme whose window is cut from a plate and whose DSP is the app's own. */
const STEEL: ILookPack = {
  id: 'steel-plate',
  kind: 'theme',
  version: 12,
  names: { en: 'Steel plate' },
  pictures: {},
  theme: { shade: 7, plate: rack('#11141c') },
};

const PACKS = [WALNUT, CARBON, PLAIN, STEEL];

const root = () => document.documentElement.dataset;
const plateSheet = () =>
  document.getElementById('look-pack-theme-plate')?.textContent ?? null;

beforeAll(() => {
  jest
    .mocked(ownedLookPack)
    .mockImplementation((id) => PACKS.find((pack) => pack.id === id));
});

describe("the window theme's plate and the stage's own skin", () => {
  it('draws the plate from the worn theme, which wears its own skin', () => {
    wearWindowTheme('walnut-study');
    expect(root().themePlate).toBe('walnut-study');
    expect(plateSheet()).toContain('--plate-base: #3a2414;');
    // A skin like any other: the stage is its card, and nothing on the root
    // tells it from a skin chosen by hand.
    expect(root().rackSkin).toBe('walnut-study');
    expect(root().rackOfTheme).toBeUndefined();
  });

  it('keeps the plate under another DSP skin, which is a device of its own', () => {
    wearRackSkin('carbon-console');
    expect(root().themePlate).toBe('walnut-study');
    expect(plateSheet()).toContain('--plate-base: #3a2414;');
    expect(plateSheet()).not.toContain('#0c0d0f');
    expect(root().rackSkin).toBe('carbon-console');
  });

  it('keeps the plate with no DSP skin at all', () => {
    wearRackSkin(undefined);
    expect(root().themePlate).toBe('walnut-study');
    expect(root().rackSkin).toBeUndefined();
  });

  it("wears the theme's own skin again when it is put back on", () => {
    wearRackSkin('walnut-study');
    expect(root().themePlate).toBe('walnut-study');
    expect(root().rackSkin).toBe('walnut-study');
  });

  it('takes the plate off with the theme', () => {
    wearRackSkin('carbon-console');
    takeOffWindowTheme();
    expect(root().themePlate).toBeUndefined();
    expect(plateSheet()).toBeNull();
    // The skin chosen by hand is that choice, and stays a device.
    expect(root().rackSkin).toBe('carbon-console');
  });

  it('draws a plate of the theme’s own and leaves the DSP the app’s', () => {
    wearRackSkin(undefined);
    wearWindowTheme('steel-plate');
    expect(root().themePlate).toBe('steel-plate');
    expect(plateSheet()).toContain('--plate-base: #11141c;');
    expect(root().rackSkin).toBeUndefined();
  });

  it('draws no plate for a theme of colours alone, nor for a DSP skin', () => {
    wearWindowTheme('ocean');
    expect(root().themePlate).toBeUndefined();
    expect(plateSheet()).toBeNull();
    wearRackSkin('carbon-console');
    expect(root().themePlate).toBeUndefined();
  });
});
