/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A worn theme keeps the window on its side of Brightness (Ivan, 2026-12-16,
 * Arcade at 100%, the whole window washed light: "some themes shall not
 * allow set light and some dark", then "each theme will decide if it allows
 * it and the app needs to enforce that to the user"). The theme says it in
 * its pack; the app holds the window to it, by the slider and by anything
 * else that sets Brightness, and the slider shows the side it keeps.
 */

import { act, fireEvent, render, screen } from '@testing-library/react';
import { readLookPack, type ILookPack } from 'common/lookPack';
import WindowBrightnessSlider from 'renderer/graph/WindowBrightnessSlider';
import { ownedLookPack, watchLookStore } from 'renderer/store/lookStoreState';
import {
  takeOffWindowTheme,
  wearWindowTheme,
  wornWindowTheme,
} from 'renderer/store/wornLooks';
import type * as Theme from 'renderer/utils/theme';
import {
  getThemeShade,
  getThemeShadeSide,
  setThemeShade,
  stepThemeShadeWith,
} from 'renderer/utils/theme';
import { DARK_END_SHADE, isLightShade } from 'renderer/utils/themeShade';
import { shadeOnSide, shadeSideOf } from 'renderer/utils/themeShadeSide';

jest.mock('renderer/utils/graphStyle', () => ({
  getGraphLookId: jest.fn(),
  setGraphLook: jest.fn(),
  takeOffStoreGraphLook: jest.fn(),
}));
jest.mock('renderer/store/lookStoreState', () => ({
  defaultThemeId: () => 'blued-steel',
  ownedLookPack: jest.fn(),
  ownedLookPacks: jest.fn(() => []),
  useLookStore: jest.fn(() => ({ packs: [] })),
  watchLookStore: jest.fn(() => () => {}),
  isLookStoreSettled: jest.fn(() => false),
  isBundledLook: jest.fn(() => false),
  isLookStorePlusMember: jest.fn(() => false),
  listedLook: jest.fn(),
}));
jest.mock('renderer/utils/knobDesign', () => ({
  KNOB_DESIGNS: [],
  setKnobDesignInBothWindows: jest.fn(),
  takeOffKnobDesignWhereWorn: jest.fn(),
}));
jest.mock('renderer/utils/sliderHandle', () => ({
  SLIDER_HANDLES: [],
  setSliderHandleInBothWindows: jest.fn(),
  takeOffSliderHandleWhereWorn: jest.fn(),
}));

const LIGHT_FIRST = DARK_END_SHADE + 1;

const read = (theme: Record<string, unknown>) => {
  const outcome = readLookPack(
    JSON.stringify({
      format: 'fluideq-look-pack',
      schema: 1,
      id: 'arcade',
      kind: 'theme',
      version: 1,
      names: { en: 'Arcade' },
      pictures: {},
      theme,
    }),
  );
  if (!outcome.ok) {
    throw new Error(`refused: ${outcome.reason}`);
  }
  return outcome.pack.theme;
};

describe('a theme’s side, as its pack says it', () => {
  it('reads dark and light, and nothing else, which is the whole slider', () => {
    expect(read({ shade: 2, brightness: 'dark' })?.brightness).toBe('dark');
    expect(read({ shade: 92, brightness: 'light' })?.brightness).toBe('light');
    // Both, a side this app does not know, or none: the field is left out,
    // and the pack is still read.
    ['both', 'dusk', 3, undefined].forEach((brightness) => {
      const theme = read({ shade: 50, brightness });
      expect(theme).toBeDefined();
      expect(theme?.brightness).toBeUndefined();
    });
  });

  it('keeps none where the theme’s own Brightness stands off it', () => {
    expect(shadeSideOf({ shade: 2, brightness: 'dark' })).toBe('dark');
    expect(shadeSideOf({ shade: 92, brightness: 'light' })).toBe('light');
    // Its own window could never be shown: the pack is mistaken.
    expect(shadeSideOf({ shade: 92, brightness: 'dark' })).toBe('both');
    expect(shadeSideOf({ shade: 10, brightness: 'light' })).toBe('both');
    expect(shadeSideOf({ shade: 10 })).toBe('both');
    expect(shadeSideOf(undefined)).toBe('both');
  });

  it('meets the other side where the window’s words change side', () => {
    expect(shadeOnSide(100, 'dark')).toBe(DARK_END_SHADE);
    expect(shadeOnSide(0, 'light')).toBe(LIGHT_FIRST);
    expect(shadeOnSide(40, 'dark')).toBe(40);
    expect(shadeOnSide(100, 'both')).toBe(100);
  });
});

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

const SCALE = { 'fluideq.themeScale': '2' };

describe('the window, held to a side', () => {
  it('moves both windows’ choices to the side’s nearest end, and sets none off it after', () => {
    const store = load({
      ...SCALE,
      'fluideq.theme': '100',
      'fluideq.theme.player': '90',
    });
    // Positive control: with no side, the whole slider.
    expect(store.getThemeShade()).toBe(100);
    store.setThemeShadeSide('dark');
    expect(store.getThemeShade()).toBe(DARK_END_SHADE);
    expect(window.localStorage.getItem('fluideq.theme')).toBe(
      String(DARK_END_SHADE),
    );
    expect(window.localStorage.getItem('fluideq.theme.player')).toBe(
      String(DARK_END_SHADE),
    );
    store.setThemeShade(100);
    expect(store.getThemeShade()).toBe(DARK_END_SHADE);
    store.setThemeShadeInBothWindows(95);
    expect(store.getThemeShade()).toBe(DARK_END_SHADE);
    store.setThemeShade(30);
    expect(store.getThemeShade()).toBe(30);
    // Lifted, nothing moves, and the whole slider is the member's again.
    store.setThemeShadeSide('both');
    expect(store.getThemeShade()).toBe(30);
    store.setThemeShade(100);
    expect(store.getThemeShade()).toBe(100);
    expect(window.localStorage.getItem('fluideq.themeShadeSide')).toBeNull();
  });

  it('opens on the side kept at the last launch, from the first frame', () => {
    const store = load({
      ...SCALE,
      'fluideq.theme': '100',
      'fluideq.themeShadeSide': 'dark',
    });
    expect(store.getThemeShadeSide()).toBe('dark');
    expect(store.getThemeShade()).toBe(DARK_END_SHADE);
    expect(
      Number(document.documentElement.getAttribute('data-theme-shade')),
    ).toBe(DARK_END_SHADE);
  });

  it('moves the window through the step it is given, reading the choice when the step runs', () => {
    const store = load({ ...SCALE, 'fluideq.theme': '20' });
    let step: (() => void) | undefined;
    store.setThemeShadeSide('light', {
      move: (update) => {
        step = update;
      },
    });
    // Chosen at once, worn when the step runs: the fade's frame.
    expect(store.getThemeShade()).toBe(20);
    store.setThemeShadeInBothWindows(90);
    step?.();
    expect(store.getThemeShade()).toBe(90);
    // Already on the side: no step.
    const steps = jest.fn();
    store.setThemeShadeSide('light', { move: steps });
    store.setThemeShadeSide('both', { move: steps });
    expect(steps).not.toHaveBeenCalled();
  });

  // Washi (2026-12-19): its light grounds went on at once and the step to its
  // light side waited for the fade, and for that whole fade every rail's
  // words stood in the dark window's near-white ink on paper white.
  it('puts on what goes with the side in the step to it, and at once when nothing moves', () => {
    const store = load({ ...SCALE, 'fluideq.theme': '20' });
    let step: (() => void) | undefined;
    const grounds = jest.fn(() => store.getThemeShade());
    store.setThemeShadeSide('light', {
      move: (update) => {
        step = update;
      },
      alongside: grounds,
    });
    // Not ahead of the step: the window is still the dark one.
    expect(grounds).not.toHaveBeenCalled();
    // Asked again before the step has run: the side is kept, the window is
    // not on it yet, so this waits for the step too.
    const again = jest.fn();
    store.setThemeShadeSide('light', { alongside: again });
    expect(again).not.toHaveBeenCalled();
    step?.();
    expect(again).toHaveBeenCalledTimes(1);
    // In it, the Brightness already on the light side.
    expect(grounds).toHaveBeenCalledTimes(1);
    expect(grounds).toHaveLastReturnedWith(LIGHT_FIRST);
    // Already on the side, nothing to step (control): at once.
    const moves = jest.fn();
    store.setThemeShadeSide('light', { move: moves, alongside: grounds });
    expect(grounds).toHaveBeenCalledTimes(2);
    // A new side the Brightness already stands on: at once, and no step.
    store.setThemeShadeSide('both', { move: moves, alongside: grounds });
    store.setThemeShadeSide('light', { move: moves, alongside: grounds });
    expect(grounds).toHaveBeenCalledTimes(4);
    expect(moves).not.toHaveBeenCalled();
  });
});

const pack = (shade: number, brightness?: 'dark' | 'light'): ILookPack => ({
  id: brightness === 'light' ? 'paper-studio' : 'arcade',
  kind: 'theme',
  version: 1,
  names: { en: brightness === 'light' ? 'Paper studio' : 'Arcade' },
  pictures: {},
  theme: { shade, ...(brightness ? { brightness } : {}) },
});

const wear = (worn: ILookPack) => {
  jest
    .mocked(ownedLookPack)
    .mockImplementation((id) => (id === worn.id ? worn : undefined));
  act(() => wearWindowTheme(worn.id));
};

describe('a worn theme’s side', () => {
  beforeEach(() => {
    act(() => takeOffWindowTheme());
    window.localStorage.clear();
  });

  it('holds the window while worn, and goes with the theme', () => {
    wear(pack(2, 'dark'));
    expect(getThemeShadeSide()).toBe('dark');
    act(() => setThemeShade(100));
    expect(getThemeShade()).toBe(DARK_END_SHADE);
    act(() => takeOffWindowTheme());
    expect(getThemeShadeSide()).toBe('both');
    act(() => setThemeShade(100));
    expect(getThemeShade()).toBe(100);
  });

  it('takes the next theme’s side before its Brightness, so a light theme after a dark one opens light', () => {
    wear(pack(2, 'dark'));
    wear(pack(92, 'light'));
    expect(getThemeShadeSide()).toBe('light');
    expect(getThemeShade()).toBe(92);
  });

  it('lays a light theme’s grounds in the step to its light side, never under the dark window’s words', () => {
    wear(pack(2, 'dark'));
    const root = document.documentElement;
    // Positive control: a theme of no surfaces names none on the root.
    expect(root.dataset.themeSurfaces).toBeUndefined();
    let step: (() => void) | undefined;
    // The window's cross-fade, held at its first frame.
    stepThemeShadeWith((update) => {
      step = update;
    });
    try {
      const paper = pack(92, 'light');
      wear({
        ...paper,
        theme: {
          shade: 92,
          brightness: 'light',
          surfaces: {
            cards: {
              strength: 0.1,
              layers: [
                {
                  gradient: {
                    angle: 165,
                    stops: [
                      ['#ffffff', 0],
                      ['#f4eee4', 100],
                    ],
                  },
                },
              ],
            },
          },
        },
      });
      // Worn and named at once; drawn only with its side.
      expect(wornWindowTheme()).toBe('paper-studio');
      expect(isLightShade(getThemeShade())).toBe(false);
      expect(root.dataset.themeSurfaces).toBeUndefined();
      // The Store saying something meanwhile draws nothing ahead of it either.
      act(() =>
        jest
          .mocked(watchLookStore)
          .mock.calls.forEach(([listener]) => listener()),
      );
      expect(root.dataset.themeSurfaces).toBeUndefined();
      act(() => step?.());
      expect(getThemeShade()).toBe(92);
      expect(root.dataset.themeSurfaces).toBe('paper-studio');
    } finally {
      stepThemeShadeWith((update) => update());
    }
  });

  it('bars the other side on the slider and says which theme keeps the window there', () => {
    wear(pack(2, 'dark'));
    const { container } = render(<WindowBrightnessSlider />);
    const barred = container.querySelector<HTMLElement>(
      '.graph-view-menu__barred',
    );
    expect(barred).not.toBeNull();
    // From just past the dark side's end to the track's.
    expect(barred?.className).toContain('is-dark');
    expect(Number(barred?.style.getPropertyValue('--barred-edge'))).toBe(
      (DARK_END_SHADE + 0.5) / 100,
    );
    expect(screen.getByText('Arcade keeps the window dark')).toBeTruthy();
    const slider = screen.getByRole('slider');
    expect(slider.getAttribute('aria-describedby')).toBeTruthy();
    // The hand carries on; the thumb stops at the side's end.
    fireEvent.change(slider, { target: { value: '100' } });
    expect((slider as HTMLInputElement).value).toBe(String(DARK_END_SHADE));
  });

  it('shows the whole track, unbarred, for a theme made for both sides', () => {
    wear(pack(34));
    const { container } = render(<WindowBrightnessSlider />);
    expect(container.querySelector('.graph-view-menu__barred')).toBeNull();
    expect(container.querySelector('.graph-view-menu__limit')).toBeNull();
  });
});
