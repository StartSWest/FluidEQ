/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * On a Mac the Compact player follows its screen as the full app does (Ivan,
 * 2026-12-19: "make the amp player more small zoom since it looks too big for
 * this mac"): a Mac's own screen is 1440 across, where the app is drawn at
 * 85% and the player beside it was still at 100%. Windows' player keeps its
 * one size on every screen, which is the control here.
 */

import type { BrowserWindow } from 'electron';
import type { TWindowMode } from '../../../common/windowMode';

let mockDisplayWidth = 1440;
jest.mock('electron', () => ({
  screen: {
    getDisplayMatching: () => ({ bounds: { width: mockDisplayWidth } }),
  },
}));

// eslint-disable-next-line import/first -- the mock above must be in place first
import { createWindowZoom } from '../../../main/windowZoom';
// eslint-disable-next-line import/first -- after the mock, like the rest
import { levelOfZoomStep } from '../../../common/windowZoomSteps';
// eslint-disable-next-line import/first -- after the mock, like the rest
import { ROOMY_SCREEN_WIDTH } from '../../../common/screenScale';

const windowAt = () => {
  let level = 0;
  const win = {
    isDestroyed: () => false,
    getBounds: () => ({ x: 0, y: 0, width: 480, height: 800 }),
    webContents: {
      isDestroyed: () => false,
      getZoomLevel: () => level,
      setZoomLevel: (next: number) => {
        level = next;
      },
    },
  } as unknown as BrowserWindow;
  return { win, factor: () => 1.2 ** level };
};

describe('the Compact player on a Mac', () => {
  let mode: TWindowMode = 'player';
  beforeEach(() => {
    mode = 'player';
    mockDisplayWidth = 1440;
  });

  it('is drawn as small as the app beside it on a Mac’s own screen', () => {
    const { win, factor } = windowAt();
    const zoom = createWindowZoom(() => mode, 'darwin');
    expect(zoom.apply(win)).toBe(true);
    expect(factor()).toBeCloseTo(1440 / ROOMY_SCREEN_WIDTH);
    // And the switch to the app changes nothing: both follow the one screen.
    mode = 'app';
    expect(zoom.apply(win)).toBe(false);
  });

  it('keeps its full size on a screen with room', () => {
    mockDisplayWidth = 2560;
    const { win, factor } = windowAt();
    expect(createWindowZoom(() => mode, 'darwin').apply(win)).toBe(false);
    expect(factor()).toBe(1);
  });

  it('carries the listener’s own zoom on top of the screen’s', () => {
    const { win, factor } = windowAt();
    const zoom = createWindowZoom(() => mode, 'darwin');
    zoom.restore(levelOfZoomStep(75));
    zoom.apply(win);
    expect(factor()).toBeCloseTo((1440 / ROOMY_SCREEN_WIDTH) * 0.75);
  });

  it('is left at its own size on Windows, whatever the screen', () => {
    const { win, factor } = windowAt();
    expect(createWindowZoom(() => mode, 'win32').apply(win)).toBe(false);
    expect(factor()).toBe(1);
  });
});
