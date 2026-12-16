/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The main menu's Look column choosing a zoom size (Ivan, 2026-12-16): the
 * window's own zoom, set by its own page only, to one of the named sizes,
 * and followed by what a zoom key is followed by.
 */

import type { BrowserWindow } from 'electron';

type THandler = (event: { sender: unknown }, step: unknown) => unknown;
const mockHandlers = new Map<string, THandler>();
let mockDisplayWidth = 2560;
jest.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, handler: THandler) =>
      mockHandlers.set(channel, handler),
    removeHandler: (channel: string) => mockHandlers.delete(channel),
  },
  screen: {
    getDisplayMatching: () => ({ bounds: { width: mockDisplayWidth } }),
  },
}));

// eslint-disable-next-line import/first -- the mock above must be in place first
import { WINDOW_ZOOM_SET_CHANNEL } from '../../../common/windowZoomSteps';
// eslint-disable-next-line import/first -- after the mock, like the rest
import { createWindowZoom } from '../../../main/windowZoom';
// eslint-disable-next-line import/first -- after the mock, like the rest
import listenForZoomChoice from '../../../main/windowZoomChoice';

const windowAt = () => {
  let level = 0;
  const webContents = {
    isDestroyed: () => false,
    getZoomLevel: () => level,
    setZoomLevel: (next: number) => {
      level = next;
    },
  };
  const win = {
    isDestroyed: () => false,
    getBounds: () => ({ x: 0, y: 0, width: 1280, height: 900 }),
    webContents,
  } as unknown as BrowserWindow;
  return { win, webContents, factor: () => 1.2 ** level };
};

const ask = (sender: unknown, step: unknown) => {
  const handler = mockHandlers.get(WINDOW_ZOOM_SET_CHANNEL);
  if (!handler) {
    throw new Error('nobody listens');
  }
  return handler({ sender }, step);
};

beforeEach(() => {
  mockHandlers.clear();
  mockDisplayWidth = 2560;
});

describe('a zoom size chosen in the main menu', () => {
  it('zooms the window to it, and follows as a zoom key does', () => {
    const { win, webContents, factor } = windowAt();
    const zoom = createWindowZoom(() => 'app');
    const after = jest.fn();
    listenForZoomChoice(win, zoom, after);
    expect(ask(webContents, 125)).toBe(true);
    expect(factor()).toBeCloseTo(1.25);
    expect(zoom.step()).toBe(125);
    expect(after).toHaveBeenCalledTimes(1);
    // The size it is already at: nothing moves, nothing follows.
    expect(ask(webContents, 125)).toBe(false);
    expect(after).toHaveBeenCalledTimes(1);
  });

  it('takes no size from another page, and none but the named ones', () => {
    const { win, webContents, factor } = windowAt();
    const zoom = createWindowZoom(() => 'app');
    const after = jest.fn();
    listenForZoomChoice(win, zoom, after);
    expect(ask({}, 150)).toBe(false);
    expect(ask(webContents, 110)).toBe(false);
    expect(ask(webContents, '150')).toBe(false);
    expect(factor()).toBeCloseTo(1);
    expect(after).not.toHaveBeenCalled();
    // POSITIVE CONTROL: the same page with a named size.
    expect(ask(webContents, 150)).toBe(true);
  });

  it('stops listening when the window goes', () => {
    const { win } = windowAt();
    const stop = listenForZoomChoice(
      win,
      createWindowZoom(() => 'app'),
      jest.fn(),
    );
    expect(mockHandlers.has(WINDOW_ZOOM_SET_CHANNEL)).toBe(true);
    stop();
    expect(mockHandlers.has(WINDOW_ZOOM_SET_CHANNEL)).toBe(false);
  });
});
