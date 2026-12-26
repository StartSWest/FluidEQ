/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A window theme's second Tint colour (Ivan, 2026-12-16: "themes are not
 * setting the sec color, I hope at least they're setting primary"). The
 * gradients run from the first colour to the second: the graph's curves,
 * the faders, the meters, the wave. A theme brought the first alone, so the
 * second stayed the window's own. It brings both now, puts both back, and
 * takes its second away with it. The real Tint is worn and read here; only
 * the account's packs are stood in for.
 */

import { act, renderHook } from '@testing-library/react';
import { readLookPack, type ILookPack } from 'common/lookPack';
import { ownedLookPack, watchLookStore } from 'renderer/store/lookStoreState';
import useThemeOwnColours from 'renderer/store/themeOwnColours';
import { writePutOn } from 'renderer/store/themePutOn';
import { takeOffWindowTheme, wearWindowTheme } from 'renderer/store/wornLooks';
import {
  clearWindowTintSecondary,
  DEFAULT_SECOND_COLOUR,
  getWindowTintSecondary,
  setWindowTintSecondary,
  windowTintStops,
} from 'renderer/utils/windowTint';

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

const SECOND = '#f2c84a';

const theme = (tintSecond?: string, version = 1): ILookPack => ({
  id: 'bauhaus',
  kind: 'theme',
  version,
  names: { en: 'Bauhaus' },
  pictures: {},
  theme: { shade: 92, tint: '#d8342a', ...(tintSecond ? { tintSecond } : {}) },
});

const stand = (pack: ILookPack) =>
  jest
    .mocked(ownedLookPack)
    .mockImplementation((id) => (id === pack.id ? pack : undefined));

const wear = (pack: ILookPack) => {
  stand(pack);
  act(() => wearWindowTheme(pack.id));
};

beforeEach(() => {
  act(() => takeOffWindowTheme());
  window.localStorage.clear();
  // Nothing chosen: the default a new window has.
  act(() => clearWindowTintSecondary());
});

describe('a theme’s second Tint colour, in its pack', () => {
  const read = (tintSecond: unknown) => {
    const outcome = readLookPack(
      JSON.stringify({
        format: 'fluideq-look-pack',
        schema: 1,
        id: 'bauhaus',
        kind: 'theme',
        version: 1,
        names: { en: 'Bauhaus' },
        pictures: {},
        theme: { shade: 92, tint: '#D8342A', tintSecond },
      }),
    );
    if (!outcome.ok) {
      throw new Error(outcome.reason);
    }
    return outcome.pack.theme;
  };

  it('reads a colour, and leaves out anything else, the pack still read', () => {
    expect(read('#F2C84A')?.tintSecond).toBe(SECOND);
    [undefined, 'yellow', '#f2c8', 7].forEach((value) => {
      const recipe = read(value);
      expect(recipe?.tint).toBe('#d8342a');
      expect(recipe?.tintSecond).toBeUndefined();
    });
  });
});

describe('wearing a theme’s second colour', () => {
  it('runs the window’s gradients to it, and takes it away with the theme', () => {
    // Positive control: the window's own second colour first.
    expect(getWindowTintSecondary()).toBe(DEFAULT_SECOND_COLOUR);
    wear(theme(SECOND));
    expect(getWindowTintSecondary()).toBe(SECOND);
    const stops = windowTintStops('#d8342a', getWindowTintSecondary());
    expect(stops[stops.length - 1]).toBe(SECOND);
    act(() => takeOffWindowTheme());
    expect(getWindowTintSecondary()).toBe(DEFAULT_SECOND_COLOUR);
  });

  it('keeps a second colour chosen by hand since, when the theme comes off', () => {
    wear(theme(SECOND));
    act(() => setWindowTintSecondary('#2a50b0'));
    act(() => takeOffWindowTheme());
    expect(getWindowTintSecondary()).toBe('#2a50b0');
  });

  it('leaves the window’s own second colour as it is for a theme that brings none', () => {
    act(() => setWindowTintSecondary('#2a50b0'));
    wear(theme());
    expect(getWindowTintSecondary()).toBe('#2a50b0');
    act(() => takeOffWindowTheme());
    expect(getWindowTintSecondary()).toBe('#2a50b0');
  });

  it('counts it as the theme’s own Tint, and brings it back with the first', () => {
    wear(theme(SECOND));
    const { result } = renderHook(() => useThemeOwnColours());
    expect(result.current?.isOwnTint).toBe(true);
    act(() => setWindowTintSecondary('#2a50b0'));
    expect(result.current?.isOwnTint).toBe(false);
    act(() => result.current?.restoreTint());
    expect(getWindowTintSecondary()).toBe(SECOND);
    expect(result.current?.isOwnTint).toBe(true);
  });

  it('goes on once when the Store raises a worn theme with one it did not bring', () => {
    wear(theme(undefined, 1));
    expect(getWindowTintSecondary()).toBe(DEFAULT_SECOND_COLOUR);
    // The theme as worn before, its parts kept; then the Store raises it.
    writePutOn(['colours', 'tint']);
    stand(theme(SECOND, 2));
    const watchers = jest
      .mocked(watchLookStore)
      .mock.calls.map(([listener]) => listener);
    act(() => watchers.forEach((listener) => listener()));
    expect(getWindowTintSecondary()).toBe(SECOND);
    // Once: moved by hand after, it is not put back on the next read.
    act(() => setWindowTintSecondary('#2a50b0'));
    act(() => watchers.forEach((listener) => listener()));
    expect(getWindowTintSecondary()).toBe('#2a50b0');
  });
});
