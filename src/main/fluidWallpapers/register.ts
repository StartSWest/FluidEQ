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
import {
  FLUIDWALLPAPERS_GALLERY_LINK,
  fluidWallpapersSceneLink,
} from '../../common/fluidWallpapersSceneLink';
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
 * but the ask, and for a scene its look id: the link opened is a fixed
 * address or one composed here from a look id that parses as a scene's
 * (`fluidWallpapersSceneLink`), decided by a fresh check, so a page cannot
 * make main open anything else.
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
  ipcMain.handle(C.open, async (event, lookId: unknown) => {
    fromMainWindow(event);
    // Asked from a scene: that scene's page, or the gallery for a look that
    // is no scene FluidWallpapers could have. Asked from anywhere else: its
    // wallpapers, as before.
    const fromScene =
      lookId === undefined
        ? undefined
        : (fluidWallpapersSceneLink(lookId) ?? FLUIDWALLPAPERS_GALLERY_LINK);
    const link = installed()
      ? (fromScene ?? FLUIDWALLPAPERS_APP_LINK)
      : FLUIDWALLPAPERS_DOWNLOAD;
    try {
      await openExternal(link);
    } catch (error) {
      // An app link Windows cannot hand to anyone (FluidWallpapers removed
      // since the check) still leaves the listener somewhere to get it.
      // A scene's link is named by its form: an author's id has no place in
      // a log a bug report carries.
      const named = link.startsWith('fluidwallpapers://wallpaper/')
        ? 'fluidwallpapers://wallpaper/…'
        : link;
      log.warn(`FluidWallpapers: ${named} did not open: ${String(error)}`);
      if (link !== FLUIDWALLPAPERS_DOWNLOAD) {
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
