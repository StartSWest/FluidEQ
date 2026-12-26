/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What tells Cover Flow to paint its covers again: a theme put on or taken off,
 * or its other side, and nothing of a window with no theme.
 */
import { act, renderHook } from '@testing-library/react';
import useSheetSide from 'renderer/library/coverFlow/useSheetSide';

const root = document.documentElement;
/** The marks are told in a microtask, as the browser tells them. */
const mark = (name: 'themeSheet' | 'windowInk', value: string | undefined) =>
  act(async () => {
    if (value === undefined) {
      delete root.dataset[name];
    } else {
      root.dataset[name] = value;
    }
    await Promise.resolve();
  });

describe('the side of the sheet the window wears', () => {
  afterEach(() => {
    delete root.dataset.themeSheet;
    delete root.dataset.windowInk;
  });

  it('changes with the theme and its side, and with nothing else', async () => {
    const { result } = renderHook(() => useSheetSide());
    expect(result.current).toBe('');
    await mark('windowInk', 'dark');
    expect(result.current).toBe('');
    await mark('themeSheet', 'vellum');
    expect(result.current).toBe('vellum dark');
    await mark('windowInk', undefined);
    expect(result.current).toBe('vellum ');
    await mark('themeSheet', undefined);
    expect(result.current).toBe('');
  });
});
