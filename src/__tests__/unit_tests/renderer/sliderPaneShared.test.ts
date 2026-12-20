/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The sliders' pane is one choice for the app and the compact player.
 *
 * Each window kept its own, so the app's own pane chosen in the main window
 * left the compact player on the Store slider's texture (Ivan, 2026-12-18:
 * "fix also amp UI, when the slider bg setting is using own app we don't
 * show it"). The compact player is the same document in another mode, so
 * what it wears is what the root says when the module loads and after a
 * choice: one stored name, read once, for both.
 */

type TPaneModule = typeof import('../../../renderer/utils/sliderPane');

const load = (): TPaneModule => {
  let loaded: TPaneModule | undefined;
  jest.isolateModules(() => {
    // eslint-disable-next-line global-require -- a fresh module per case, so its load-time read of storage is the case's
    loaded = require('../../../renderer/utils/sliderPane');
  });
  if (!loaded) {
    throw new Error('sliderPane did not load');
  }
  return loaded;
};

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.sliderPane;
});

describe('the sliders’ pane', () => {
  it('wears the app’s own wherever it was chosen, from the one stored name', () => {
    window.localStorage.setItem('fluideq.sliderPane', 'app');
    const pane = load();
    expect(document.documentElement.dataset.sliderPane).toBe('app');
    // Nothing turns the window to another one's choice as it becomes the
    // compact player: the switch that did is gone.
    expect(Object.keys(pane)).not.toContain('applySliderPaneScope');
  });

  it('keeps the slider’s own pane when nothing was chosen', () => {
    // Control: the root says nothing new for a window that never chose.
    load();
    expect(document.documentElement.dataset.sliderPane).toBeUndefined();
  });

  it('stores a choice under the one name, with no second one for the player', () => {
    const { setSliderPane } = load();
    setSliderPane('app');
    expect(window.localStorage.getItem('fluideq.sliderPane')).toBe('app');
    expect(window.localStorage.getItem('fluideq.sliderPane.player')).toBeNull();
    expect(document.documentElement.dataset.sliderPane).toBe('app');
  });
});
