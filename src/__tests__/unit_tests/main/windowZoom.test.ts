/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A small screen's window is drawn smaller, so it has the room of a 2K one
 * (Ivan, 2026-12-10: "on Mac all looks too big and no room for the UI"), and
 * a 2K one's is left exactly as it was ("don't touch the 2K version"). The
 * listener's own zoom rides on top, wherever the window goes.
 */

import type { BrowserWindow } from 'electron';
import type { TWindowMode } from '../../../common/windowMode';

let mockDisplayWidth = 2560;
jest.mock('electron', () => ({
  screen: {
    getDisplayMatching: () => ({ bounds: { width: mockDisplayWidth } }),
  },
}));

// eslint-disable-next-line import/first -- the mock above must be in place first
import { createWindowZoom } from '../../../main/windowZoom';
// eslint-disable-next-line import/first -- after the mock, like the rest
import {
  ROOMY_SCREEN_WIDTH,
  screenScaleFor,
  SMALLEST_SCREEN_SCALE,
} from '../../../common/screenScale';

const windowAt = (startLevel = 0) => {
  let level = startLevel;
  const setZoomLevel = jest.fn((next: number) => {
    level = next;
  });
  const win = {
    isDestroyed: () => false,
    getBounds: () => ({ x: 0, y: 0, width: 1280, height: 900 }),
    webContents: {
      isDestroyed: () => false,
      getZoomLevel: () => level,
      setZoomLevel,
    },
  } as unknown as BrowserWindow;
  return { win, setZoomLevel, factor: () => 1.2 ** level };
};

describe('how large a screen draws the app', () => {
  it.each([1707, 1920, 2560, 3840, ROOMY_SCREEN_WIDTH])(
    'leaves a %i-wide screen alone',
    (width) => expect(screenScaleFor(width)).toBe(1),
  );

  it.each([1280, 1366, 1440, 1512, 1536, 1600])(
    'draws a %i-wide screen smaller, and never under the least',
    (width) => {
      const scale = screenScaleFor(width);
      expect(scale).toBeLessThan(1);
      expect(scale).toBeGreaterThanOrEqual(SMALLEST_SCREEN_SCALE);
    },
  );

  it('gives a laptop the room of the screen it was laid out for', () => {
    expect(1440 / screenScaleFor(1440)).toBeCloseTo(ROOMY_SCREEN_WIDTH);
  });

  it('draws a screen nobody can say the width of as it always did', () => {
    expect(screenScaleFor(0)).toBe(1);
    expect(screenScaleFor(NaN)).toBe(1);
  });
});

describe('the window on its screen', () => {
  let mode: TWindowMode = 'app';
  beforeEach(() => {
    mode = 'app';
    mockDisplayWidth = 2560;
  });

  it('never touches the zoom on a 2K screen', () => {
    const { win, setZoomLevel } = windowAt();
    expect(createWindowZoom(() => mode).apply(win)).toBe(false);
    expect(setZoomLevel).not.toHaveBeenCalled();
  });

  it('keeps a zoom left from before, on a 2K screen', () => {
    const { win, setZoomLevel } = windowAt(1);
    const zoom = createWindowZoom(() => mode);
    zoom.apply(win);
    expect(setZoomLevel).not.toHaveBeenCalled();
    expect(zoom.own()).toBe(1);
  });

  it('scales the app on a laptop, and not twice over a zoom left there', () => {
    mockDisplayWidth = 1440;
    const { win, factor } = windowAt(-1);
    const zoom = createWindowZoom(() => mode);
    expect(zoom.apply(win)).toBe(true);
    expect(factor()).toBeCloseTo(1440 / ROOMY_SCREEN_WIDTH);
    expect(zoom.apply(win)).toBe(false);
  });

  it('follows the window from a laptop to a monitor and back', () => {
    mockDisplayWidth = 1440;
    const { win, factor } = windowAt();
    const zoom = createWindowZoom(() => mode);
    zoom.apply(win);
    mockDisplayWidth = 2560;
    zoom.apply(win);
    expect(factor()).toBeCloseTo(1);
    mockDisplayWidth = 1440;
    zoom.apply(win);
    expect(factor()).toBeCloseTo(1440 / ROOMY_SCREEN_WIDTH);
  });

  it('carries the listener own zoom across screens, and 0 is the screen own size', () => {
    mockDisplayWidth = 1440;
    const { win, factor } = windowAt();
    const zoom = createWindowZoom(() => mode);
    zoom.apply(win);
    expect(zoom.press(win, 'in')).toBe(true);
    expect(factor()).toBeCloseTo((1440 / ROOMY_SCREEN_WIDTH) * 1.2 ** 0.5);
    mockDisplayWidth = 2560;
    zoom.apply(win);
    expect(factor()).toBeCloseTo(1.2 ** 0.5);
    mockDisplayWidth = 1440;
    expect(zoom.press(win, 'reset')).toBe(true);
    expect(factor()).toBeCloseTo(1440 / ROOMY_SCREEN_WIDTH);
    expect(zoom.press(win, 'reset')).toBe(false);
  });

  it('restores the listener own zoom over the screen', () => {
    mockDisplayWidth = 1440;
    const { win, factor } = windowAt();
    const zoom = createWindowZoom(() => mode);
    zoom.restore(0.5);
    zoom.apply(win);
    expect(factor()).toBeCloseTo((1440 / ROOMY_SCREEN_WIDTH) * 1.2 ** 0.5);
  });

  it('leaves the Compact player at its own size on any screen', () => {
    mockDisplayWidth = 1440;
    mode = 'player';
    const { win, factor } = windowAt();
    const zoom = createWindowZoom(() => mode);
    zoom.apply(win);
    expect(factor()).toBe(1);
    mode = 'app';
    expect(zoom.apply(win)).toBe(true);
    expect(factor()).toBeCloseTo(1440 / ROOMY_SCREEN_WIDTH);
  });
});
