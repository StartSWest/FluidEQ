/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A worn theme the account no longer has comes off, its Brightness and Tint
 * back to FluidEQ's own (Ivan, 2026-12-14: "if user logout from store or
 * their trial ended go back to default fluideq theme so they dont have
 * access anymore unless the current theme that they had set is theirs since
 * they purchased it"). A bought one stays on, signed out included; nothing
 * happens before the listing is read or while the server cannot be reached.
 */

import type { ILookPack } from 'common/lookPack';
import type { ILookListing } from 'common/lookStore';
import {
  isBundledLook,
  isLookStorePlusMember,
  isLookStoreSettled,
  listedLook,
  ownedLookPack,
  watchLookStore,
} from 'renderer/store/lookStoreState';
import { wearWindowTheme } from 'renderer/store/wornLooks';
import { setThemeShadeInBothWindows } from 'renderer/utils/theme';
import { setWindowTint } from 'renderer/utils/windowTint';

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
  isLookStoreSettled: jest.fn(),
  isBundledLook: jest.fn(() => false),
  isLookStorePlusMember: jest.fn(),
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

const PACK: ILookPack = {
  id: 'night-glass',
  kind: 'theme',
  version: 3,
  names: { en: 'Night glass' },
  pictures: {},
  theme: { shade: 20, tint: '#3a6cff' },
};

const listing = (look: Partial<ILookListing>): ILookListing => ({
  id: PACK.id,
  kind: 'theme',
  version: 3,
  price: 4,
  names: PACK.names,
  previews: [],
  parts: [],
  owned: false,
  onSale: true,
  plusFrom: 0,
  ...look,
});

/** The account as the Store says now: what it lists, Plus, its packs. */
const account = (
  listed: ILookListing | undefined,
  plus: boolean,
  settled = true,
) => {
  jest.mocked(isLookStoreSettled).mockReturnValue(settled);
  jest.mocked(isLookStorePlusMember).mockReturnValue(plus);
  jest.mocked(listedLook).mockReturnValue(listed);
  const theirs = listed && (listed.owned || plus);
  jest
    .mocked(ownedLookPack)
    .mockImplementation((id) => (theirs && id === PACK.id ? PACK : undefined));
};

/** What the module watches the account's packs with, rung as the store would. */
const storeChanged = () =>
  jest.mocked(watchLookStore).mock.calls.forEach(([listener]) => listener());

const wearIt = (listed: ILookListing, plus: boolean) => {
  account(listed, plus);
  wearWindowTheme(PACK.id);
  jest.mocked(setThemeShadeInBothWindows).mockClear();
  jest.mocked(setWindowTint).mockClear();
};

beforeEach(() => {
  window.localStorage.clear();
});

describe('a worn theme the account stops having', () => {
  it('comes off, back to FluidEQ’s colours, when Plus or a trial ends', () => {
    wearIt(listing({}), true);
    account(listing({}), false);
    storeChanged();
    expect(setThemeShadeInBothWindows).toHaveBeenCalledWith(40);
    expect(setWindowTint).toHaveBeenCalledWith(undefined);
    expect(window.localStorage.getItem('fluideq.windowTheme')).toBeNull();
  });

  it('comes off when a Plus member signs out', () => {
    wearIt(listing({}), true);
    account(undefined, false);
    storeChanged();
    expect(setThemeShadeInBothWindows).toHaveBeenCalledWith(40);
    expect(window.localStorage.getItem('fluideq.windowTheme')).toBeNull();
  });

  it('stays on, signed out included, when it was bought (the control)', () => {
    wearIt(listing({ owned: true }), false);
    account(undefined, false);
    storeChanged();
    expect(setThemeShadeInBothWindows).not.toHaveBeenCalled();
    expect(window.localStorage.getItem('fluideq.windowTheme')).toBe(PACK.id);
  });

  it('stays on while Plus lasts', () => {
    wearIt(listing({}), true);
    storeChanged();
    expect(setThemeShadeInBothWindows).not.toHaveBeenCalled();
    expect(window.localStorage.getItem('fluideq.windowTheme')).toBe(PACK.id);
  });

  it('stays on, signed out and listed nowhere, when it comes with the app', () => {
    wearIt(listing({}), true);
    jest.mocked(isBundledLook).mockImplementation((id) => id === PACK.id);
    account(undefined, false);
    jest
      .mocked(ownedLookPack)
      .mockImplementation((id) => (id === PACK.id ? PACK : undefined));
    storeChanged();
    jest.mocked(isBundledLook).mockImplementation(() => false);
    expect(setThemeShadeInBothWindows).not.toHaveBeenCalled();
    expect(window.localStorage.getItem('fluideq.windowTheme')).toBe(PACK.id);
  });

  it('stays on while the server cannot be reached', () => {
    wearIt(listing({}), true);
    account(undefined, false, false);
    storeChanged();
    expect(setThemeShadeInBothWindows).not.toHaveBeenCalled();
    expect(window.localStorage.getItem('fluideq.windowTheme')).toBe(PACK.id);
  });
});
