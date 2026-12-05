/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  app,
  ipcMain,
  shell,
  type BrowserWindow,
  type IpcMainInvokeEvent,
} from 'electron';
import log from 'electron-log';
import {
  FLUIDWALLPAPERS_APP_LINK,
  FLUIDWALLPAPERS_CHANNELS,
  FLUIDWALLPAPERS_DOWNLOAD,
} from '../../common/fluidWallpapers';
import { bindInstallCalls, createInstalledCheck } from './installed';
import type { IMovedNotice } from './movedNotice';

export interface IFluidWallpapersIpcDeps {
  getMainWindow: () => BrowserWindow | null;
  /** The one-time word to a listener whose desktop background has moved. */
  movedNotice: IMovedNotice;
  /** Whether FluidWallpapers is on this computer; the real check by default. */
  installed?: () => boolean;
  /** `shell.openExternal` by default. */
  openExternal?: (url: string) => Promise<void>;
}

/**
 * The main window's asks about FluidWallpapers: is it installed, open it (or
 * its download page when it is not), and is a listener whose desktop
 * background played here owed the word that it moved. Nothing crosses from the window
 * but the ask: the link opened is always one of two fixed addresses, decided
 * here by a fresh check, so a page cannot make main open anything else.
 */
const registerFluidWallpapersIpc = ({
  getMainWindow,
  movedNotice,
  installed = process.platform === 'win32'
    ? createInstalledCheck({
        bind: bindInstallCalls,
        development: !app.isPackaged,
        logger: log,
      })
    : () => false,
  openExternal = (url) => shell.openExternal(url),
}: IFluidWallpapersIpcDeps) => {
  const fromMainWindow = (event: IpcMainInvokeEvent) => {
    const window = getMainWindow();
    if (
      window === null ||
      window.isDestroyed() ||
      event.sender !== window.webContents ||
      event.senderFrame !== window.webContents.mainFrame
    ) {
      throw new Error('Only the main window may open FluidWallpapers');
    }
  };

  const C = FLUIDWALLPAPERS_CHANNELS;
  ipcMain.handle(C.installed, (event) => {
    fromMainWindow(event);
    return installed();
  });
  ipcMain.handle(C.open, async (event) => {
    fromMainWindow(event);
    const link = installed()
      ? FLUIDWALLPAPERS_APP_LINK
      : FLUIDWALLPAPERS_DOWNLOAD;
    try {
      await openExternal(link);
    } catch (error) {
      // An app link Windows cannot hand to anyone (FluidWallpapers removed
      // since the check) still leaves the listener somewhere to get it.
      log.warn(`FluidWallpapers: ${link} did not open: ${String(error)}`);
      if (link === FLUIDWALLPAPERS_APP_LINK) {
        await openExternal(FLUIDWALLPAPERS_DOWNLOAD);
      }
    }
  });

  ipcMain.handle(C.movedDue, (event) => {
    fromMainWindow(event);
    return movedNotice.due();
  });
  ipcMain.handle(C.movedAnswered, (event) => {
    fromMainWindow(event);
    movedNotice.answered();
  });

  return () => {
    [C.installed, C.open, C.movedDue, C.movedAnswered].forEach((channel) =>
      ipcMain.removeHandler(channel),
    );
  };
};

export default registerFluidWallpapersIpc;
