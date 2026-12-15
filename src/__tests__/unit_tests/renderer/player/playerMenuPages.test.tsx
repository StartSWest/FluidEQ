/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The amp's menu offers the app's pages as the title bar does, so a part
 * switched off in the main menu is not offered there either (Ivan,
 * 2026-12-15: "fix amp ui to not show those modules in the menu").
 */

import '@testing-library/jest-dom';
import type * as TestingLibrary from '@testing-library/react';
import type { ReactElement } from 'react';
import { FEATURES_OFF_KEY } from 'common/features';
import en from 'common/i18n/en';
// Transformed while the file is collected, outside any test's time budget.
import '@testing-library/react/pure';
import 'renderer/player/PlayerMarkMenu';

// The window's mode, as main would answer it: the menu's Always on top reads
// it, and no bridge here can.
jest.mock('renderer/player/windowModeStore', () => ({
  ...jest.requireActual('renderer/player/windowModeStore'),
  useWindowMode: () => ({ mode: 'player', isPinned: false }),
  setWindowMode: jest.fn(() => Promise.resolve()),
  setWindowPinned: jest.fn(() => Promise.resolve()),
}));

let library: typeof TestingLibrary | undefined;

beforeEach(() => {
  window.localStorage.clear();
  window.electron = {
    platform: 'win32',
    ipcRenderer: {},
  } as unknown as typeof window.electron;
});

afterEach(() => {
  library?.cleanup();
  library = undefined;
});

/** The menu's items from a fresh registry: the switches are read at load. */
const pagesShown = () => {
  let Items:
    | ((props: {
        onFold: () => void;
        onOpenPage: () => void;
        onClose: () => void;
      }) => ReactElement)
    | undefined;
  jest.isolateModules(() => {
    /* eslint-disable global-require -- a fresh module registry is the point */
    library = require('@testing-library/react/pure');
    Items = require('renderer/player/PlayerMarkMenu').PlayerMarkMenuItems;
    /* eslint-enable global-require */
  });
  if (!Items || !library) {
    throw new Error('PlayerMarkMenu did not load');
  }
  library.render(
    <Items onFold={jest.fn()} onOpenPage={jest.fn()} onClose={jest.fn()} />,
  );
  const group = library.screen.getByRole('group', {
    name: en['player.menu.openIn'],
  });
  return library
    .within(group)
    .getAllByRole('menuitem')
    .map((item) => item.textContent);
};

it('offers every page while every part is on', () => {
  expect(pagesShown()).toEqual([
    en['tabs.media'],
    en['tabs.share'],
    en['tabs.eq'],
    en['tabs.dsp'],
    en['tabs.library'],
    en['tabs.karaoke'],
    en['tabs.plusTab'],
  ]);
});

it('leaves out the pages of the parts switched off, never the EQ or Plus', () => {
  window.localStorage.setItem(
    FEATURES_OFF_KEY,
    JSON.stringify(['video', 'share', 'karaoke', 'dsp', 'library']),
  );
  expect(pagesShown()).toEqual([en['tabs.eq'], en['tabs.plusTab']]);
});

// Ivan, 2026-12-15, of the amp's menu: "que la quites del amp ... quita
// quita". The sliders' handles and the knobs are Look's in the full app
// since the main menu dropped its Controls row; the amp has none either.
it('offers no Controls row', () => {
  pagesShown();
  const menu = library?.screen;
  expect(menu?.queryByText(en['controls.title'])).toBeNull();
  expect(menu?.queryByLabelText(en['controls.open'])).toBeNull();
  expect(menu?.queryByText(en['controls.open'])).toBeNull();
});
