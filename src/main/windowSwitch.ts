/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { BrowserWindow } from 'electron';
import { WINDOW_SWITCH_CHANNEL } from '../common/windowMode';
import type { TWindowMode } from '../common/windowMode';
import { isAppAsleep, sendToApp } from './windowPage';

/**
 * THE SWITCH BETWEEN THE APP AND THE PLAYER, ASKED FROM OUTSIDE THE WINDOW:
 * the tray's menu. The page makes it, by the way its own switch is made
 * (`renderer/player/windowModeStore.ts`): off the screen, to the other size,
 * and back once the new mode is drawn. Main changed the size by itself here,
 * in view, and the old layout showed cut to the new window until the page
 * had caught up.
 */
export interface IWindowSwitchDeps {
  getMainWindow: () => BrowserWindow | null;
  mode: () => TWindowMode;
  /** The switch with nobody to draw it out of sight (`windowMode.ts`). */
  setMode: (win: BrowserWindow, mode: TWindowMode) => Promise<unknown>;
  /** The window off the screen until its page shows it (`ipc/window.ts`). */
  hideForSwitch: () => void;
  /** Settled once the page's next switch has given the window its size. */
  nextSwitch: () => Promise<void>;
}

/**
 * Brings the window forward by `open`, as `mode`, and settles once it has
 * that mode's size: what is asked of the page next finds it there.
 */
export type TSwitchWindow = (
  mode: TWindowMode,
  open: () => void,
) => Promise<void>;

export const createWindowSwitch =
  ({
    getMainWindow,
    mode,
    setMode,
    hideForSwitch,
    nextSwitch,
  }: IWindowSwitchDeps): TSwitchWindow =>
  async (next, open) => {
    const win = getMainWindow();
    if (!win || win.isDestroyed() || mode() === next) {
      open();
      return;
    }
    const { webContents: contents } = win;
    if (
      contents.isDestroyed() ||
      contents.isCrashed() ||
      contents.isLoadingMainFrame() ||
      isAppAsleep(contents)
    ) {
      // No page to make the switch. One that is on its way comes up in the
      // new mode, and is not seen before it is whole (`windowReturn.ts`).
      open();
      await setMode(win, next);
      return;
    }
    // Out of sight, it would be shown as what it was for as long as the page
    // takes to answer. In sight the page takes it off the screen itself.
    if (!win.isVisible() || win.isMinimized()) {
      hideForSwitch();
    }
    open();
    const switched = nextSwitch();
    sendToApp(contents, WINDOW_SWITCH_CHANNEL, next);
    await switched;
  };
