/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { act, renderHook } from '@testing-library/react';
import type { ILookPack } from 'common/lookPack';
import useReportWornLooks from 'renderer/store/wornLooksReport';
import {
  WINDOW_BEFORE_KEY,
  readWindowBeforeAgain,
} from 'renderer/themeShow/windowBefore';

/**
 * What the theme show puts on is nobody's choice: the account's record of
 * worn looks stays on the window its owner left, and hears nothing of the
 * show's own changes.
 */

const mock = { theme: 'aa' };
const theme = (id: string) => ({ id, theme: { shade: 5 } }) as ILookPack;
const STORE = {
  known: true,
  listing: [],
  newer: [],
  plusMember: true,
  packs: [theme('aa'), theme('bb'), theme('cc')],
};
jest.mock('renderer/store/lookStoreState', () => ({
  ...jest.requireActual('renderer/store/lookStoreState'),
  areBundledLooksKnown: () => true,
  useLookStore: () => STORE,
}));
jest.mock('renderer/store/wornLooks', () => ({
  ...jest.requireActual('renderer/store/wornLooks'),
  useWornLooks: () => ({ theme: mock.theme, rack: undefined }),
}));

const said = jest.fn();
const themesSaid = () => said.mock.calls.map(([worn]) => worn.theme);
const keep = (worn: string | undefined) =>
  act(() => {
    if (worn === undefined) {
      window.localStorage.removeItem(WINDOW_BEFORE_KEY);
    } else {
      window.localStorage.setItem(
        WINDOW_BEFORE_KEY,
        JSON.stringify({
          worn: {
            theme: worn,
            graph: 'bars',
            slider: 'round',
            knob: 'classic',
          },
          both: {
            shade: { app: 5, player: 5 },
            slider: { app: 'round', player: 'round' },
            knob: { app: 'classic', player: 'classic' },
          },
          tint: {},
        }),
      );
    }
    readWindowBeforeAgain();
  });

beforeEach(() => {
  window.localStorage.clear();
  readWindowBeforeAgain();
  mock.theme = 'aa';
  said.mockClear();
  window.electron = {
    ipcRenderer: { reportWornLooks: said },
  } as unknown as typeof window.electron;
});

it('says nothing of the themes a show puts on, and speaks again after it', () => {
  const { rerender } = renderHook(() => useReportWornLooks());
  expect(themesSaid()).toEqual(['aa']);
  keep('aa');
  mock.theme = 'bb';
  rerender();
  mock.theme = 'cc';
  rerender();
  expect(themesSaid()).toEqual(['aa']);
  // The control: with no show, the same change is told.
  keep(undefined);
  rerender();
  expect(themesSaid()).toEqual(['aa', 'cc']);
});
