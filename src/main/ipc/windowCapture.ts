/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import log from 'electron-log';
import {
  clipboard,
  ClipboardItem,
  ipcMain,
  type BrowserWindow,
  type IpcMainInvokeEvent,
  type NativeImage,
} from 'electron';
import {
  WINDOW_CAPTURE_COPY,
  WINDOW_CAPTURE_DROP,
  WINDOW_CAPTURE_PREVIEW,
  WINDOW_CAPTURE_PREVIEW_WIDTH,
  WINDOW_CAPTURE_TAKE,
  type IWindowCapture,
} from '../../common/windowCapture';

/**
 * A picture on the clipboard, and whether it is there: a clipboard another
 * program is holding refuses. Written as a PNG, which Electron puts there as
 * the bitmap every program pastes too.
 */
const copyPicture = async (picture: NativeImage): Promise<boolean> => {
  try {
    const png = new Blob([new Uint8Array(picture.toPNG())], {
      type: 'image/png',
    });
    await clipboard.write([new ClipboardItem({ 'image/png': png })]);
    return true;
  } catch (error) {
    log.warn('The window’s picture could not be copied', error);
    return false;
  }
};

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

  // Answered before anything is done with it: the window flashes on the word,
  // and a flash that waited for a picture this large to be written down came
  // long after the press.
  ipcMain.handle(WINDOW_CAPTURE_TAKE, async (event): Promise<boolean> => {
    const window = windowOf(event);
    if (!window) {
      return false;
    }
    const picture = await window.webContents.capturePage();
    if (picture.isEmpty()) {
      return false;
    }
    taken = picture;
    return true;
  });
  // `false` for a picture that could not be taken: the bridge's replies
  // carry no null.
  ipcMain.handle(WINDOW_CAPTURE_PREVIEW, (event): IWindowCapture | false => {
    if (!windowOf(event) || !taken) {
      return false;
    }
    const picture = taken;
    // Not waited for: the dialog shows the picture whatever becomes of the
    // copy, and puts it on the clipboard again as the topic is opened.
    copyPicture(picture).catch(() => undefined);
    const { width, height } = picture.getSize();
    const small =
      width > WINDOW_CAPTURE_PREVIEW_WIDTH
        ? picture.resize({
            width: WINDOW_CAPTURE_PREVIEW_WIDTH,
            quality: 'best',
          })
        : picture;
    return { preview: small.toDataURL(), width, height };
  });
  ipcMain.handle(WINDOW_CAPTURE_COPY, async (event): Promise<boolean> => {
    if (!windowOf(event) || !taken) {
      return false;
    }
    return copyPicture(taken);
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
      ipcMain.removeHandler(WINDOW_CAPTURE_PREVIEW);
      ipcMain.removeHandler(WINDOW_CAPTURE_COPY);
      ipcMain.removeHandler(WINDOW_CAPTURE_DROP);
    },
  };
};

export default registerWindowCaptureIpc;
