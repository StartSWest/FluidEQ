/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { watchTitlebarRoom } from 'renderer/utils/useTitlebarRoom';
import { compileStylesheet, styleRules } from '../../utils/stylesheetRules';

/**
 * The theme show's key on a title bar with no room to spare: it stands on the
 * camera's place, without its arrow, and nothing else goes for it. jsdom lays
 * nothing out, so every box is answered from these widths, as in
 * `titlebarPlaces.test.tsx`.
 */
const NAME = 120;
const TABS = 400;
const MENU = 32;
const HELP = 34;
const SWITCH = 60;
const CAMERA = 34;
const KEY = 34;
const ARROW = 14;
const KEYS = 102;
const WAVE_FLOOR = 200;

const stub = (
  element: HTMLElement,
  box: () => { width: number; right?: number },
) => {
  Object.defineProperty(element, 'offsetWidth', {
    configurable: true,
    get: () => box().width,
  });
  // eslint-disable-next-line no-param-reassign -- a stand-in for layout jsdom does not do
  element.getBoundingClientRect = () => {
    const { width, right = width } = box();
    return { width, right, left: right - width } as DOMRect;
  };
};

const mount = (width: number) => {
  const make = (className: string, parent: HTMLElement) => {
    const element = document.createElement('span');
    element.className = className;
    parent.append(element);
    return element;
  };
  const bar = document.createElement('header');
  document.body.append(bar);
  const left = make('left', bar);
  const meter = make('titlebar-nav', bar);
  const right = make('right', bar);
  const identity = make('identity', left);
  const strip = make('strip', right);
  const instrument = make('titlebar-instrument', right);
  const camera = make('capture-key', instrument);
  const help = make('help-menu', instrument);
  const modeSwitch = make('window-mode-switch', instrument);
  const keys = make('keys', right);
  const has = (name: string) => bar.hasAttribute(name);
  const key = () => instrument.querySelector<HTMLElement>('.theme-show');

  const tools = () => (has('data-shed-tools') ? 0 : 1);
  const arrow = () =>
    key()?.querySelector('.theme-show__more') && !has('data-show-tight')
      ? ARROW
      : 0;
  const showWidth = () => (key() ? tools() * (KEY + arrow()) : 0);
  const cameraWidth = () => (has('data-show-tight') ? 0 : tools() * CAMERA);
  const instrumentWidth = () =>
    MENU + tools() * (HELP + SWITCH) + cameraWidth() + showWidth();
  const rightWidth = () => TABS + instrumentWidth() + KEYS;
  const wave = () => (has('data-shed-meter') ? 0 : WAVE_FLOOR);
  const over = () => NAME + wave() + rightWidth() - width;

  stub(bar, () => ({ width }));
  stub(left, () => ({ width: NAME + Math.max(0, -over()) / 2 }));
  stub(right, () => ({
    width: rightWidth() + Math.max(0, -over()) / 2,
    right: width + Math.max(0, over()),
  }));
  stub(meter, () => ({ width: wave() }));
  stub(identity, () => ({ width: NAME }));
  stub(strip, () => ({ width: TABS }));
  stub(instrument, () => ({ width: instrumentWidth() }));
  stub(camera, () => ({ width: cameraWidth() }));
  stub(help, () => ({ width: HELP * tools() }));
  stub(modeSwitch, () => ({ width: SWITCH * tools() }));
  stub(keys, () => ({ width: KEYS }));
  return {
    bar,
    left,
    right,
    addArrow: async () => {
      make('theme-show__more', key() as HTMLElement);
      await new Promise<void>((resolve) => {
        queueMicrotask(resolve);
      });
    },
    addKey: async (hasArrow = true) => {
      const show = document.createElement('span');
      show.className = 'theme-show';
      stub(show, () => ({ width: showWidth() }));
      if (hasArrow) {
        make('theme-show__more', show);
      }
      instrument.append(show);
      // The watch hears of it as a change to the bar's end.
      await new Promise<void>((resolve) => {
        queueMicrotask(resolve);
      });
    },
  };
};

/** The bar with everything but the wave, and not a pixel over. */
const FULL = NAME + TABS + MENU + HELP + SWITCH + CAMERA + KEYS;

// Ivan, 2026-12-22, a 2K window at 125%: "and the theme show dropdown menu???"
describe('the arrow of the show’s panel, on the camera’s place', () => {
  const rules = styleRules(compileStylesheet('ThemeShow.scss'));
  const width = (selector: string, isTight: boolean) =>
    rules
      .filter((rule) =>
        rule.selectors.some(
          (each) =>
            each.endsWith(selector) &&
            each.includes('[data-show-tight]') === isTight,
        ),
      )
      .map((rule) => rule.declarations.get('width'))
      .filter((value) => value !== undefined)
      .map((value) => Number.parseFloat(value ?? ''))
      .pop() ?? Number.NaN;

  it('shares the key’s own width, so it takes nothing from the bar', () => {
    const key = width('.theme-show__play', false);
    expect(key).toBe(32);
    expect(
      width('.theme-show__play', true) + width('.theme-show__more', true),
    ).toBe(key);
  });

  it('is never taken out of the bar by itself', () => {
    const gone = styleRules(compileStylesheet('App.scss')).filter(
      (rule) => rule.declarations.get('display') === 'none',
    );
    const hides = (part: string) =>
      gone.some((rule) => rule.selectors.some((each) => each.includes(part)));
    // POSITIVE CONTROL: the camera is, where the key stands on its place.
    expect(hides('[data-show-tight] .titlebar-instrument > .capture-key')).toBe(
      true,
    );
    expect(hides('.theme-show__more')).toBe(false);
  });
});

describe('the theme show’s key on the title bar', () => {
  beforeAll(() => {
    window.ResizeObserver = jest.fn(() => ({
      observe: jest.fn(),
      unobserve: jest.fn(),
      disconnect: jest.fn(),
    })) as unknown as typeof ResizeObserver;
  });
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('takes the camera’s place in a full bar, and Help stays', async () => {
    const { bar, left, right, addKey } = mount(FULL);
    const stop = watchTitlebarRoom(bar, left, right);
    expect(bar.hasAttribute('data-shed-tools')).toBe(false);
    await addKey();
    expect(bar.hasAttribute('data-show-tight')).toBe(true);
    expect(bar.hasAttribute('data-shed-tools')).toBe(false);
    stop();
  });

  it('stands beside the camera, arrow and all, where there is room', async () => {
    const { bar, left, right, addKey } = mount(FULL + 600);
    const stop = watchTitlebarRoom(bar, left, right);
    await addKey();
    expect(bar.hasAttribute('data-show-tight')).toBe(false);
    stop();
  });

  it('is measured again when its arrow comes with the second theme', async () => {
    // Room for the key beside the camera, and not for its arrow too.
    const { bar, left, right, addKey, addArrow } = mount(FULL + KEY + 4);
    const stop = watchTitlebarRoom(bar, left, right);
    await addKey(false);
    expect(bar.hasAttribute('data-show-tight')).toBe(false);
    await addArrow();
    expect(bar.hasAttribute('data-show-tight')).toBe(true);
    expect(bar.hasAttribute('data-shed-tools')).toBe(false);
    stop();
  });
});
