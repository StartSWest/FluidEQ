/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The slide from one theme to the next (`ThemeShow.scss`): the window that
 * comes is captured under a name of its own, so that it moves apart from the
 * one that leaves, and gives the name back when the slide is over. Left on, the
 * next slide would capture the old window under it, and both would move as one.
 */

import '@testing-library/jest-dom';
import {
  THEME_SHOW_BACK_TRANSITION,
  THEME_SHOW_TRANSITION,
  fadeWindow,
} from 'renderer/utils/sceneTintStore';

const root = document.documentElement;
const NAME = 'data-theme-comes';
let types: string[] = [];
let capture: () => void = () => undefined;
let finish: () => void = () => undefined;

beforeEach(() => {
  Object.defineProperty(document, 'startViewTransition', {
    configurable: true,
    value: (asked: { update: () => void; types: string[] }) => {
      types = asked.types;
      capture = asked.update;
      return {
        ready: Promise.resolve(),
        finished: new Promise<void>((resolve) => {
          finish = resolve;
        }),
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
});

const over = async () => {
  finish();
  await new Promise(process.nextTick);
};

it('names the window that comes, and not the one that leaves', async () => {
  const update = jest.fn();
  fadeWindow(update, THEME_SHOW_TRANSITION);
  // The old window is captured now, before the update.
  expect(root).not.toHaveAttribute(NAME);
  expect(update).not.toHaveBeenCalled();
  capture();
  expect(update).toHaveBeenCalledTimes(1);
  expect(root).toHaveAttribute(NAME);
  expect(types).toContain(THEME_SHOW_TRANSITION);
  expect(types).not.toContain(THEME_SHOW_BACK_TRANSITION);
  await over();
  expect(root).not.toHaveAttribute(NAME);
});

it('says when it goes back, and is the same slide', async () => {
  fadeWindow(jest.fn(), THEME_SHOW_BACK_TRANSITION);
  expect(types).toEqual([THEME_SHOW_TRANSITION, THEME_SHOW_BACK_TRANSITION]);
  capture();
  await over();
});

// The control: a change of the window's colours is a fade, and names nothing.
it('leaves an ordinary fade as it was', async () => {
  fadeWindow(jest.fn());
  capture();
  expect(root).not.toHaveAttribute(NAME);
  expect(types).not.toContain(THEME_SHOW_TRANSITION);
  await over();
});
