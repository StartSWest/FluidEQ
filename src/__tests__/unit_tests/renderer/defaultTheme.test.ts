/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The theme FluidEQ opens wearing (Ivan, 2026-12-17: "I want this as a
 * default theme ... when the users install new app or even after they
 * update", "users can clear it as the other and back to old default"): put
 * on once, on a new install and on the first launch after an update, never
 * over a theme already worn, never again once taken off, and again after
 * "Reset all settings", which forgets that it was put on.
 */

import {
  areBundledLooksKnown,
  defaultThemeId,
  isDefaultThemeKnown,
  ownedLookPack,
  watchLookStore,
} from 'renderer/store/lookStoreState';
import { wearWindowTheme, wornWindowTheme } from 'renderer/store/wornLooks';
import { resetSettings } from 'renderer/utils/settingsReset';

jest.mock('renderer/store/lookStoreState', () => ({
  areBundledLooksKnown: jest.fn(),
  defaultThemeId: jest.fn(),
  isDefaultThemeKnown: jest.fn(() => true),
  learnDefaultTheme: jest.fn(() => Promise.resolve()),
  ownedLookPack: jest.fn(),
  watchLookStore: jest.fn(() => () => {}),
}));
jest.mock('renderer/store/wornLooks', () => ({
  wearRackSkin: jest.fn(),
  wearWindowTheme: jest.fn(),
  wornRackSkin: jest.fn(),
  wornWindowTheme: jest.fn(),
}));

const THEME = 'blued-steel';

/** The app opened: the module read, with the bundled looks known or not yet. */
const launch = ({
  known = true,
  bundled = [THEME],
  worn,
  standing = THEME,
}: {
  known?: boolean;
  bundled?: string[];
  worn?: string;
  standing?: string;
} = {}) => {
  jest.mocked(areBundledLooksKnown).mockReturnValue(known);
  jest.mocked(defaultThemeId).mockReturnValue(standing);
  jest
    .mocked(ownedLookPack)
    .mockImplementation((id) =>
      id !== undefined && bundled.includes(id)
        ? { id, kind: 'theme', version: 1, names: { en: id }, pictures: {} }
        : undefined,
    );
  jest.mocked(wornWindowTheme).mockReturnValue(worn);
  jest.isolateModules(() => {
    // eslint-disable-next-line global-require -- read afresh per launch, as a new window reads it
    require('renderer/store/defaultTheme');
  });
};

/** The bundled looks arriving: the store rings what it watches. */
const looksArrive = () =>
  jest.mocked(watchLookStore).mock.calls.forEach(([listener]) => listener());

beforeEach(() => {
  window.localStorage.clear();
  jest.clearAllMocks();
});

describe('the theme FluidEQ opens wearing', () => {
  it('is put on at a new install’s first launch', () => {
    launch();
    expect(wearWindowTheme).toHaveBeenCalledWith(THEME, 'store');
  });

  it('is put on at the first launch after an update from 2.6, over its own colours', () => {
    window.localStorage.setItem('fluideq.theme', '80');
    window.localStorage.setItem('fluideq.knobDesign', 'neon');
    launch();
    expect(wearWindowTheme).toHaveBeenCalledWith(THEME, 'store');
  });

  it('waits for the app’s own looks to be read, then is put on', () => {
    launch({ known: false });
    expect(wearWindowTheme).not.toHaveBeenCalled();
    jest.mocked(areBundledLooksKnown).mockReturnValue(true);
    looksArrive();
    expect(wearWindowTheme).toHaveBeenCalledTimes(1);
  });

  it('waits to be told which theme it is, then is put on', () => {
    jest.mocked(isDefaultThemeKnown).mockReturnValueOnce(false);
    launch();
    expect(wearWindowTheme).not.toHaveBeenCalled();
    looksArrive();
    expect(wearWindowTheme).toHaveBeenCalledTimes(1);
  });

  it('is never put on over a theme already worn', () => {
    launch({ worn: 'chronograph' });
    expect(wearWindowTheme).not.toHaveBeenCalled();
  });

  it('is never put on again once taken off, at any later launch', () => {
    launch();
    expect(wearWindowTheme).toHaveBeenCalledTimes(1);
    jest.mocked(wearWindowTheme).mockClear();
    // Taken off by its ×: no theme worn, at the next launch and the one after.
    launch();
    looksArrive();
    launch();
    expect(wearWindowTheme).not.toHaveBeenCalled();
  });

  it('is put on again after "Reset all settings"', () => {
    launch();
    jest.mocked(wearWindowTheme).mockClear();
    resetSettings(window.localStorage);
    launch();
    expect(wearWindowTheme).toHaveBeenCalledWith(THEME, 'store');
  });

  it('is not put on by a build without it, and is by the next build that has it', () => {
    launch({ bundled: [] });
    expect(wearWindowTheme).not.toHaveBeenCalled();
    launch();
    expect(wearWindowTheme).toHaveBeenCalledWith(THEME, 'store');
  });

  // Ivan, 2026-12-21: "que lo cambie desde el admin cuando quiera".
  describe('when another theme is made the default', () => {
    const NEXT = 'jade-temple';
    const change = (worn?: string) =>
      launch({ bundled: [THEME, NEXT], standing: NEXT, worn });

    it('is put on a window still wearing the last one, once', () => {
      launch();
      jest.mocked(wearWindowTheme).mockClear();
      change(THEME);
      expect(wearWindowTheme).toHaveBeenCalledWith(NEXT, 'store');
      jest.mocked(wearWindowTheme).mockClear();
      // Back to the old one by hand, from then on: that is a choice.
      change(THEME);
      looksArrive();
      expect(wearWindowTheme).not.toHaveBeenCalled();
    });

    it('leaves another theme, and a window that took the default off', () => {
      launch();
      jest.mocked(wearWindowTheme).mockClear();
      change('chronograph');
      expect(wearWindowTheme).not.toHaveBeenCalled();
      window.localStorage.clear();
      window.localStorage.setItem('fluideq.windowTheme.default', 'removed');
      change(undefined);
      change(THEME);
      expect(wearWindowTheme).not.toHaveBeenCalled();
    });
  });
});
