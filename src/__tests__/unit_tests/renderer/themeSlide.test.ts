/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The slide from one theme to the next (`ThemeShow.scss`): the window that
 * comes is captured under a name of its own, so that it moves apart from the
 * one that leaves, and gives the name back when the slide is over. Left on, the
 * next slide would capture the old window under it, and both would move as one.
 */

import '@testing-library/jest-dom';
import { standsWhen } from 'renderer/crossing/standing';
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
  // None of a slide's own here: this page draws nothing.
  Object.assign(document, { getAnimations: () => [] });
});
afterEach(() => {
  Reflect.deleteProperty(document, 'startViewTransition');
  Reflect.deleteProperty(document, 'getAnimations');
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

describe('the slide itself', () => {
  const half = (pseudoElement: string) => ({
    effect: Object.assign(Object.create(KeyframeEffect.prototype), {
      pseudoElement,
    }),
    startTime: null as number | null,
    pause: jest.fn(),
  });
  const frames = async (count: number) => {
    for (let at = 0; at < count; at += 1) {
      // eslint-disable-next-line no-await-in-loop -- one frame after another is what is counted
      await new Promise((resolve) => {
        requestAnimationFrame(resolve);
      });
    }
  };

  beforeEach(() => {
    class FakeEffect {}
    Object.assign(window, { KeyframeEffect: FakeEffect });
    Object.defineProperty(document, 'timeline', {
      configurable: true,
      value: { currentTime: 1_234 },
    });
  });
  afterEach(() => {
    Reflect.deleteProperty(window, 'KeyframeEffect');
    Reflect.deleteProperty(document, 'timeline');
  });

  it('waits until the window that comes stands, and sets off as one', async () => {
    let isThere = false;
    const forget = standsWhen(() => isThere);
    const edge = half('::view-transition-group(theme-comes)');
    const held = half('::view-transition-image-pair(theme-comes)');
    const other = half('::view-transition-old(root)');
    Object.assign(document, { getAnimations: () => [edge, held, other] });

    fadeWindow(jest.fn(), THEME_SHOW_TRANSITION);
    capture();
    await frames(6);
    expect(edge.pause).toHaveBeenCalledTimes(1);
    expect(held.pause).toHaveBeenCalledTimes(1);
    expect(other.pause).not.toHaveBeenCalled();
    expect([edge.startTime, held.startTime]).toEqual([null, null]);

    isThere = true;
    await frames(5);
    expect([edge.startTime, held.startTime]).toEqual([1_234, 1_234]);
    expect(other.startTime).toBeNull();
    await over();
    forget();
  });
});

// The control: a change of the window's colours is a fade, and names nothing.
it('leaves an ordinary fade as it was', async () => {
  fadeWindow(jest.fn());
  capture();
  expect(root).not.toHaveAttribute(NAME);
  expect(types).not.toContain(THEME_SHOW_TRANSITION);
  await over();
});
