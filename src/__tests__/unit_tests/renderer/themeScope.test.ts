/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The window's Brightness, one choice for the full app and one for the amp
 * (Ivan, 2026-09-22: "the amp keeps its own"), and a window theme that sets
 * it in both, being the whole look in both windows (Ivan, 2026-12-13: "each
 * look need to come with the amp version too").
 */

import type * as Theme from 'renderer/utils/theme';

// The store reads its choices once, when it is first loaded: each case
// starts from its own storage and its own copy of the module.
const load = (stored: Record<string, string>): typeof Theme => {
  window.localStorage.clear();
  Object.entries(stored).forEach(([key, value]) =>
    window.localStorage.setItem(key, value),
  );
  let loaded: typeof Theme | undefined;
  jest.isolateModules(() => {
    // eslint-disable-next-line global-require -- a copy of the module for this case
    loaded = require('renderer/utils/theme') as typeof Theme;
  });
  if (!loaded) {
    throw new Error('the store did not load');
  }
  return loaded;
};

// Choices already on today's scale (`fluideq.themeScale`), so the move from
// the old one leaves them as they are.
const STORED = {
  'fluideq.themeScale': '2',
  'fluideq.theme': '20',
  'fluideq.theme.player': '40',
};

const onRoot = () =>
  Number(document.documentElement.getAttribute('data-theme-shade'));

describe('the window’s Brightness', () => {
  it('is the app’s alone when it is changed in the app', () => {
    const store = load(STORED);
    store.setThemeShade(60);
    expect(onRoot()).toBe(60);
    store.applyThemeScope('player');
    expect(onRoot()).toBe(40);
  });

  it('is set in both windows by a window theme, and the amp can change its own after', () => {
    const store = load(STORED);
    store.setThemeShadeInBothWindows(86);
    expect(onRoot()).toBe(86);
    expect(window.localStorage.getItem('fluideq.theme')).toBe('86');
    expect(window.localStorage.getItem('fluideq.theme.player')).toBe('86');
    store.applyThemeScope('player');
    expect(onRoot()).toBe(86);
    store.setThemeShade(10);
    store.applyThemeScope('app');
    expect(onRoot()).toBe(86);
  });
});
