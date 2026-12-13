/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  isTrayMenuAct,
  isTrayMenuWord,
  isTrayMenuColour,
  isTrayMenuSize,
  isTrayMenuState,
  isTrayMenuSurface,
  placeTrayMenu,
  readTrayMenuLook,
} from 'common/trayMenu';

/**
 * What crosses between the window, main and the tray menu's page
 * (`common/trayMenu.ts`). The page writes the colours into its own
 * stylesheet and shows the words as they come, so what is let through is
 * checked here, each refusal beside something it accepts.
 */

const PICTURE = 'url("data:image/webp;base64,UklGRiAJAABXRUJQ+/=")';

describe('what the window says of its look', () => {
  it('takes colours as the window holds them', () => {
    ['#0d2030', '#fff', 'rgb(13, 32, 48)', 'rgba(13, 32, 48, 0.5)'].forEach(
      (colour) => expect(isTrayMenuColour(colour)).toBe(true),
    );
    expect(isTrayMenuColour('oklch(62% 0.12 200)')).toBe(true);
    expect(isTrayMenuColour('color-mix(in srgb, #0d2030 85%, #132d3d)')).toBe(
      true,
    );
  });

  it('refuses what is not plainly a colour', () => {
    ['', 'red; background: url(x)', 'url(http://x)', '#12', 42, null].forEach(
      (value) => expect(isTrayMenuColour(value)).toBe(false),
    );
  });

  it('keeps the colours that are colours and leaves the rest to the page', () => {
    expect(
      readTrayMenuLook({
        colours: { base: '#0d2030', accent: 'not a colour', other: '#fff' },
      }),
    ).toEqual({ colours: { base: '#0d2030' } });
    expect(readTrayMenuLook({})).toBeUndefined();
    expect(readTrayMenuLook('look')).toBeUndefined();
  });

  it("takes a theme's panes: gradients, and pictures held as data", () => {
    const surface = {
      layers: `${PICTURE} 0% 0% / 256px 256px repeat, linear-gradient(135deg, #3a2414 0%, rgba(28, 16, 9, 0.6) 100%)`,
      veil: '37.5%',
      blend: 'normal, multiply',
    };
    expect(isTrayMenuSurface(surface)).toBe(true);
    expect(readTrayMenuLook({ colours: {}, surface })).toEqual({
      colours: {},
      surface,
    });
  });

  it('refuses a layer that points anywhere but at its own data', () => {
    const ok = { layers: PICTURE, veil: '40%', blend: 'normal' };
    expect(isTrayMenuSurface(ok)).toBe(true);
    [
      { ...ok, layers: 'url("https://example.com/a.png")' },
      { ...ok, layers: 'url("data:image/svg+xml;base64,AAAA")' },
      { ...ok, layers: `${PICTURE}; color: red` },
      { ...ok, layers: '' },
      { ...ok, veil: '40' },
      { ...ok, blend: 'normal; x' },
    ].forEach((surface) => expect(isTrayMenuSurface(surface)).toBe(false));
    // A look whose surface is refused still wears its colours.
    expect(
      readTrayMenuLook({
        colours: { base: '#000' },
        surface: { ...ok, layers: 'url("https://example.com/a.png")' },
      }),
    ).toEqual({ colours: { base: '#000' } });
  });
});

describe("the app's name as the window writes it", () => {
  const word = { path: 'M0 0L10 0C12 4 14 -3.5 20 1e1Z', box: [0, -4, 20, 14] };

  it('takes an outline and the box it fills', () => {
    expect(isTrayMenuWord(word)).toBe(true);
    expect(readTrayMenuLook({ colours: {}, word })).toEqual({
      colours: {},
      word,
    });
  });

  it('refuses anything a pen does not write, and leaves the name to type', () => {
    [
      { ...word, path: 'M0 0"/><script>' },
      { ...word, path: '' },
      { ...word, box: [0, 0, 20] },
      { ...word, box: [0, 0, 0, 14] },
      { ...word, box: [0, 0, Infinity, 14] },
    ].forEach((value) => expect(isTrayMenuWord(value)).toBe(false));
    expect(
      readTrayMenuLook({ colours: {}, word: { ...word, path: 'url(x)' } }),
    ).toEqual({ colours: {} });
  });
});

describe('what the window says its switches show', () => {
  const state = {
    power: { on: true, blocked: false },
    autoNormalize: { on: false, disabled: false },
  };

  it('takes the switches alone, and with a preset and what plays', () => {
    expect(isTrayMenuState(state)).toBe(true);
    expect(
      isTrayMenuState({
        ...state,
        preset: 'Rock',
        transport: {
          title: 'Midnight City',
          subtitle: 'M83',
          isPlaying: true,
          canToggle: true,
          canPrevious: false,
          canNext: true,
        },
      }),
    ).toBe(true);
  });

  it('refuses a state with a part missing or of the wrong kind', () => {
    [
      {},
      { ...state, power: { on: 'yes', blocked: false } },
      { ...state, autoNormalize: undefined },
      { ...state, preset: 7 },
      { ...state, preset: 'x'.repeat(241) },
      { ...state, transport: { title: 'a', isPlaying: true } },
    ].forEach((value) => expect(isTrayMenuState(value)).toBe(false));
  });
});

describe("what the menu's page says back", () => {
  it('names only presses the menu has', () => {
    ['power', 'next', 'open', 'quit', 'store'].forEach((act) =>
      expect(isTrayMenuAct(act)).toBe(true),
    );
    ['', 'format-disk', 3, undefined].forEach((act) =>
      expect(isTrayMenuAct(act)).toBe(false),
    );
  });

  it('gives a size a menu can have', () => {
    expect(isTrayMenuSize({ width: 304, height: 468 })).toBe(true);
    [
      { width: 304 },
      { width: 0, height: 468 },
      { width: 304, height: 99999 },
      { width: NaN, height: 468 },
    ].forEach((size) => expect(isTrayMenuSize(size)).toBe(false));
  });
});

describe('where the menu opens', () => {
  const size = { width: 304, height: 468 };
  const screen = { x: 0, y: 0, width: 2560, height: 1392 };

  it('opens up and to the left of a tray at the bottom right', () => {
    expect(placeTrayMenu({ x: 2400, y: 1385 }, size, screen)).toEqual({
      x: 2096,
      y: 916,
    });
  });

  it('opens down and to the right of a taskbar along the top or the left', () => {
    expect(placeTrayMenu({ x: 200, y: 20 }, size, screen)).toEqual({
      x: 200,
      y: 20,
    });
  });

  it('stays whole inside the working area, off its edge', () => {
    // The pointer in the very corner: the menu cannot hang past it.
    expect(placeTrayMenu({ x: 2559, y: 1391 }, size, screen)).toEqual({
      x: 2560 - 304 - 8,
      y: 1392 - 468 - 8,
    });
    expect(placeTrayMenu({ x: 2, y: 2 }, size, screen)).toEqual({ x: 8, y: 8 });
  });

  it('follows a second screen whose corner is not the origin', () => {
    const second = { x: -1920, y: 200, width: 1920, height: 1040 };
    const at = placeTrayMenu({ x: -100, y: 1230 }, size, second);
    expect(at).toEqual({ x: -404, y: 762 });
    expect(at.x).toBeGreaterThanOrEqual(second.x + 8);
    expect(at.x + size.width).toBeLessThanOrEqual(second.x + second.width - 8);
  });
});
