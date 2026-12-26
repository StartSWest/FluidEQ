/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A worn theme's own Brightness and Tint, to go back to (Ivan, 2026-12-15,
 * the main menu's look column with a theme worn, Brightness and Tint circled:
 * "allow to restore tint and brightness from original applied theme").
 * Wearing a theme sets both; moved, the theme's own were gone until it was
 * taken off and put on again. The real Brightness and Tint are worn and
 * moved here; only the account's packs are stood in for.
 */

import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ILookPack } from 'common/lookPack';
import ThemeColourReset from 'renderer/components/ThemeColourReset';
import { ownedLookPack } from 'renderer/store/lookStoreState';
import useThemeOwnColours from 'renderer/store/themeOwnColours';
import { takeOffWindowTheme, wearWindowTheme } from 'renderer/store/wornLooks';
import { getThemeShade, setThemeShade } from 'renderer/utils/theme';
import {
  setWindowTint,
  setWindowTintColour,
  windowTintSnapshot,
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

const theme = (tint?: string): ILookPack => ({
  id: 'saddle-leather',
  kind: 'theme',
  version: 1,
  names: { en: 'Saddle leather' },
  pictures: {},
  theme: { shade: 34, ...(tint ? { tint } : {}) },
});

const wear = (pack: ILookPack) => {
  jest
    .mocked(ownedLookPack)
    .mockImplementation((id) => (id === pack.id ? pack : undefined));
  act(() => wearWindowTheme(pack.id));
};

/** The two resets as the look column lays them out. */
function Resets() {
  const own = useThemeOwnColours();
  if (!own) {
    return <p>no theme</p>;
  }
  return (
    <>
      <ThemeColourReset
        isOwn={own.isOwnShade}
        label={`Brightness of ${own.name}`}
        onRestore={own.restoreShade}
      />
      <ThemeColourReset
        isOwn={own.isOwnTint}
        label={`Tint of ${own.name}`}
        onRestore={own.restoreTint}
      />
    </>
  );
}

// By its title: unseen, it is hidden from the accessibility tree too.
const reset = (name: string) => screen.getByTitle(name);

beforeEach(() => {
  act(() => takeOffWindowTheme());
  window.localStorage.clear();
});

describe('the way back to a worn theme’s Brightness and Tint', () => {
  it('is not there with no theme worn', () => {
    render(<Resets />);
    expect(screen.getByText('no theme')).toBeTruthy();
  });

  it('keeps its place unseen while the window wears the theme’s own', () => {
    wear(theme('#c47a36'));
    render(<Resets />);
    ['Brightness of Saddle leather', 'Tint of Saddle leather'].forEach(
      (name) => {
        const button = reset(name);
        expect(button.className).toContain('is-own');
        expect(button).toHaveProperty('disabled', true);
      },
    );
  });

  it('brings the theme’s Brightness back once it was moved, and only that', () => {
    wear(theme('#c47a36'));
    render(<Resets />);
    act(() => setThemeShade(80));
    const tintBefore = windowTintSnapshot();
    const button = reset('Brightness of Saddle leather');
    expect(button.className).not.toContain('is-own');
    fireEvent.click(button);
    expect(getThemeShade()).toBe(34);
    expect(windowTintSnapshot()).toEqual(tintBefore);
    expect(reset('Brightness of Saddle leather').className).toContain('is-own');
  });

  it('brings the theme’s Tint back, its own colour, once it was moved', () => {
    wear(theme('#c47a36'));
    render(<Resets />);
    act(() => setWindowTintColour('#3a8fd0', 205));
    // Positive control: the window wears the colour it was moved to.
    expect(windowTintSnapshot().colour).toBe('#3a8fd0');
    fireEvent.click(reset('Tint of Saddle leather'));
    expect(windowTintSnapshot().colour).toBe('#c47a36');
    expect(getThemeShade()).toBe(34);
    expect(reset('Tint of Saddle leather').className).toContain('is-own');
  });

  it('brings back the window’s own Tint for a theme that brings none', () => {
    wear(theme());
    render(<Resets />);
    expect(reset('Tint of Saddle leather').className).toContain('is-own');
    act(() => setWindowTint(120));
    fireEvent.click(reset('Tint of Saddle leather'));
    expect(windowTintSnapshot()).toMatchObject({
      tint: undefined,
      colour: undefined,
    });
  });
});
