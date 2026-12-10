/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  clipboard,
  ipcMain,
  type BrowserWindow,
  type IpcMainInvokeEvent,
  type NativeImage,
} from 'electron';
import {
  WINDOW_CAPTURE_COPY,
  WINDOW_CAPTURE_DROP,
  WINDOW_CAPTURE_PREVIEW_WIDTH,
  WINDOW_CAPTURE_TAKE,
  type IWindowCapture,
} from '../../common/windowCapture';

/**
 * The window's own picture, for the forum (`common/windowCapture.ts`). The
 * page it is taken of is FluidEQ's alone: `capturePage` draws that page's
 * own pixels, never the screen, so nothing of another program is in it.
 *
 * The picture is kept between the take and the dialog closing, so that
 * "open a new topic" can put it on the clipboard again - the member may
 * have copied something else while reading the dialog - and let go after.
 *
 * Answered to the app's own page alone, as the clipboard's text is.
 */
const registerWindowCaptureIpc = (
  getMainWindow: () => BrowserWindow | null,
): { dispose: () => void } => {
  let taken: NativeImage | undefined;

  const windowOf = (event: IpcMainInvokeEvent): BrowserWindow | undefined => {
    const window = getMainWindow();
    return window !== null &&
      !window.isDestroyed() &&
      event.sender === window.webContents &&
      event.senderFrame === window.webContents.mainFrame
      ? window
      : undefined;
  };

  // `false` for a picture that could not be taken: the bridge's replies
  // carry no null.
  ipcMain.handle(
    WINDOW_CAPTURE_TAKE,
    async (event): Promise<IWindowCapture | false> => {
      const window = windowOf(event);
      if (!window) {
        return false;
      }
      const picture = await window.webContents.capturePage();
      if (picture.isEmpty()) {
        return false;
      }
      taken = picture;
      clipboard.writeImage(picture);
      const { width, height } = picture.getSize();
      const small =
        width > WINDOW_CAPTURE_PREVIEW_WIDTH
          ? picture.resize({
              width: WINDOW_CAPTURE_PREVIEW_WIDTH,
              quality: 'best',
            })
          : picture;
      return { preview: small.toDataURL(), width, height };
    },
  );
  ipcMain.handle(WINDOW_CAPTURE_COPY, (event): boolean => {
    if (!windowOf(event) || !taken) {
      return false;
    }
    clipboard.writeImage(taken);
    return true;
  });
  ipcMain.handle(WINDOW_CAPTURE_DROP, (event): void => {
    if (windowOf(event)) {
      taken = undefined;
    }
  });

  return {
    dispose: () => {
      taken = undefined;
      ipcMain.removeHandler(WINDOW_CAPTURE_TAKE);
      ipcMain.removeHandler(WINDOW_CAPTURE_COPY);
      ipcMain.removeHandler(WINDOW_CAPTURE_DROP);
    },
  };
};

export default registerWindowCaptureIpc;
