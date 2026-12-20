/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A Brightness that crosses the line where the window's words change side
 * while a cross-fade is still on screen turns the words at once
 * (`repaintShade`, `sceneTintStore.ts`). They waited for the fade to end:
 * the theme's rule had crossed already, and the grounds a theme brings with
 * it stood under the other side's words for the rest of the fade, for good
 * on a capture whose clock stood still (Washi, 2026-12-19: near-white names
 * on its paper-white rails in the theme film).
 */

import '@testing-library/jest-dom';
import type * as Theme from 'renderer/utils/theme';
import type * as Painter from 'renderer/utils/sceneTintStore';
import type * as OwnWindow from 'renderer/utils/ownWindow';
import { DARK_END_SHADE } from 'renderer/utils/themeShade';

const root = document.documentElement;

/** Every cross-fade asked for, its update kept and not run: a fade on screen. */
const held: (() => void)[] = [];

const load = (brightness: number) => {
  window.localStorage.setItem('fluideq.themeScale', '2');
  window.localStorage.setItem('fluideq.theme', String(brightness));
  let theme: typeof Theme | undefined;
  let painter: typeof Painter | undefined;
  let own: typeof OwnWindow | undefined;
  jest.isolateModules(() => {
    /* eslint-disable global-require -- a fresh window for this case */
    theme = require('renderer/utils/theme') as typeof Theme;
    painter = require('renderer/utils/sceneTintStore') as typeof Painter;
    own = require('renderer/utils/ownWindow') as typeof OwnWindow;
    /* eslint-enable global-require */
  });
  if (!theme || !painter || !own) {
    throw new Error('the window did not load');
  }
  return { theme, painter, own };
};

beforeEach(() => {
  held.length = 0;
  const never = new Promise<void>(() => {
    // Never settles: the fade stays on screen.
  });
  Object.defineProperty(document, 'startViewTransition', {
    configurable: true,
    value: (asked: { update: () => void }) => {
      held.push(asked.update);
      return {
        ready: never,
        finished: never,
        updateCallbackDone: never,
        skipTransition: () => undefined,
      };
    },
  });
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: () => ({ matches: false }),
  });
});

afterEach(() => {
  Reflect.deleteProperty(document, 'startViewTransition');
  Reflect.deleteProperty(window, 'matchMedia');
  root.removeAttribute('data-window-ink');
  root.removeAttribute('style');
  window.localStorage.clear();
});

describe('the words’ side while a fade is on screen', () => {
  it('turns with a light theme’s side, stepped at once past a fade already running', () => {
    const { theme } = load(20);
    // The step to the light side, as a light theme is put on: a cross-fade,
    // held on screen, the window still the dark one under it.
    const grounds = jest.fn();
    theme.setThemeShadeSide('light', { alongside: grounds });
    expect(held).toHaveLength(1);
    expect(grounds).not.toHaveBeenCalled();
    expect(root).not.toHaveAttribute('data-window-ink');
    // Lifted while that fade is still on screen: the step goes on at once.
    theme.setThemeShadeSide('both');
    expect(theme.getThemeShade()).toBe(DARK_END_SHADE + 1);
    // The grounds went on with it, and the words are the light window's.
    expect(grounds).toHaveBeenCalledTimes(1);
    expect(root).toHaveAttribute('data-window-ink', 'dark');
  });

  it('turns with a Brightness set across the line while the window’s colours fade', () => {
    const { theme, painter, own } = load(20);
    // The window's own colours changing: a fade, held on screen.
    painter.showWindowRequest(
      own.ownWindowRequest({ tint: 220, colour: '#3a6ad0', second: undefined }),
      true,
    );
    expect(held).toHaveLength(1);
    // Control: a step on the same side waits for the fade, as it always has.
    theme.setThemeShadeInBothWindows(40);
    expect(root).not.toHaveAttribute('data-window-ink');
    // A theme of both sides worn from a dark window, its Brightness light.
    theme.setThemeShadeInBothWindows(86);
    expect(root).toHaveAttribute('data-window-ink', 'dark');
  });
});
