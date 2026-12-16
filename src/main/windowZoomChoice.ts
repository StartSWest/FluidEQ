/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { ipcMain, type BrowserWindow } from 'electron';
import { isZoomStep, WINDOW_ZOOM_SET_CHANNEL } from '../common/windowZoomSteps';
import type { TWindowZoom } from './windowZoom';

/**
 * The main menu's Look column choosing one of the zoom sizes the keys move
 * between (`windowZoomSteps.ts`): the same zoom, never a second one. Only the
 * window's own page may set it, and only to one of the sizes. `afterZoom` is
 * what a zoom key is followed by (`menu.ts`): the player's floor, the window
 * state the page reads, and the state written down. Answers the page whether
 * the window moved; returns how to stop listening.
 */
const listenForZoomChoice = (
  win: BrowserWindow,
  zoom: TWindowZoom,
  afterZoom: () => void,
): (() => void) => {
  ipcMain.handle(WINDOW_ZOOM_SET_CHANNEL, (event, step: unknown) => {
    if (event.sender !== win.webContents || !isZoomStep(step)) {
      return false;
    }
    const isMoved = zoom.choose(win, step);
    if (isMoved) {
      afterZoom();
    }
    return isMoved;
  });
  return () => ipcMain.removeHandler(WINDOW_ZOOM_SET_CHANNEL);
};

export default listenForZoomChoice;
