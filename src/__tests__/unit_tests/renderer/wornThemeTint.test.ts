/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A window theme's tint is put on with it, and a theme with none wears the
 * window's own. Walnut workshop and Night glass were sold with a Brightness
 * and no tint: worn after Synthwave the window stayed pink, and once their
 * packs came back with a tint it never went on, since the tint and the
 * Brightness were one part already put on (Ivan, 2026-12-14: "los themas ya
 * no estan cambiando el color de la app").
 */

import type { ILookPack } from 'common/lookPack';
import { setThemeShadeInBothWindows } from 'renderer/utils/theme';
import { setWindowTint, setWindowTintColour } from 'renderer/utils/windowTint';
import { ownedLookPack, watchLookStore } from 'renderer/store/lookStoreState';
import { wearWindowTheme } from 'renderer/store/wornLooks';

/** What the module watches the account's packs with, as the store would ring it. */
const storeChanged = () =>
  jest.mocked(watchLookStore).mock.calls.forEach(([listener]) => listener());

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

const PARTS_KEY = 'fluideq.windowTheme.parts';

const workshop = (tint?: string, version = 3): ILookPack => ({
  id: 'walnut-workshop',
  kind: 'theme',
  version,
  names: { en: 'Walnut workshop' },
  pictures: {},
  theme: { shade: 38, ...(tint ? { tint } : {}) },
});

const owned = (pack: ILookPack) =>
  jest
    .mocked(ownedLookPack)
    .mockImplementation((id) => (id === pack.id ? pack : undefined));

const wear = (pack: ILookPack) => {
  owned(pack);
  wearWindowTheme(pack.id);
};

const arrives = (pack: ILookPack) => {
  owned(pack);
  storeChanged();
};

beforeEach(() => {
  window.localStorage.clear();
  jest.mocked(setWindowTint).mockClear();
  jest.mocked(setWindowTintColour).mockClear();
  jest.mocked(setThemeShadeInBothWindows).mockClear();
});

describe('a window theme worn', () => {
  it('puts its tint on with its Brightness', () => {
    wear(workshop('#b0702e'));
    expect(setThemeShadeInBothWindows).toHaveBeenCalledWith(38);
    expect(setWindowTintColour).toHaveBeenCalledWith(
      '#b0702e',
      expect.any(Number),
    );
    expect(setWindowTint).not.toHaveBeenCalled();
  });

  it('wears the window’s own tint when it brings none, not the last theme’s', () => {
    wear(workshop());
    expect(setWindowTint).toHaveBeenCalledWith(undefined);
    expect(setWindowTintColour).not.toHaveBeenCalled();
  });

  it('takes a tint it cannot read as none', () => {
    wear(workshop('not-a-colour'));
    expect(setWindowTint).toHaveBeenCalledWith(undefined);
    expect(setWindowTintColour).not.toHaveBeenCalled();
  });
});

describe('a worn theme whose pack comes back with its tint', () => {
  it('puts the tint on, and leaves its Brightness as it is now', () => {
    wear(workshop());
    jest.mocked(setThemeShadeInBothWindows).mockClear();
    arrives(workshop('#b0702e', 4));
    expect(setWindowTintColour).toHaveBeenCalledWith(
      '#b0702e',
      expect.any(Number),
    );
    expect(setThemeShadeInBothWindows).not.toHaveBeenCalled();
  });

  it('puts it on once: a tint chosen afterwards stays', () => {
    wear(workshop());
    arrives(workshop('#b0702e', 4));
    jest.mocked(setWindowTintColour).mockClear();
    arrives(workshop('#b0702e', 4));
    expect(setWindowTintColour).not.toHaveBeenCalled();
  });

  it('puts it on from a record kept before the tint was its own', () => {
    wear(workshop());
    window.localStorage.setItem(PARTS_KEY, JSON.stringify(['colours']));
    arrives(workshop('#b0702e', 4));
    expect(setWindowTintColour).toHaveBeenCalledTimes(1);
    expect(setThemeShadeInBothWindows).toHaveBeenCalledTimes(1);
  });

  it('leaves a tint it put on alone when the pack comes back with another part', () => {
    wear(workshop('#b0702e'));
    jest.mocked(setWindowTintColour).mockClear();
    arrives({
      ...workshop('#b0702e', 4),
      graph: {
        style: 'afterglow',
        palette: 'level',
        stops: [
          { colour: '#5a3410', at: 0 },
          { colour: '#ffd9a0', at: 1 },
        ],
        tuning: {},
      },
    });
    expect(setWindowTintColour).not.toHaveBeenCalled();
    expect(setWindowTint).not.toHaveBeenCalled();
  });

  it('leaves the tint alone while the pack still brings none', () => {
    wear(workshop());
    jest.mocked(setWindowTint).mockClear();
    arrives(workshop(undefined, 4));
    expect(setWindowTint).not.toHaveBeenCalled();
    expect(setWindowTintColour).not.toHaveBeenCalled();
  });
});
