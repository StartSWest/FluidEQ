/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { readFile, rm } from 'node:fs/promises';
import {
  ipcMain,
  type BrowserWindow,
  type IpcMainInvokeEvent,
  type NativeImage,
} from 'electron';
import {
  readWeekWindow,
  WEEK_WINDOW_ACCOUNT,
  WEEK_WINDOW_DROP,
  USUAL_WINDOW_KEEP,
  USUAL_WINDOW_READ,
  WEEK_WINDOW_KEEP,
  WEEK_WINDOW_MAX_CHARS,
  WEEK_WINDOW_NOW,
  WEEK_WINDOW_READ,
  WEEK_WINDOW_WIDTH,
  type IWeekWindow,
} from '../../common/weekWindow';
import writeFileAtomically from '../atomicWrite';

/** Good enough at half its size, and a few hundred kilobytes on disk. */
const QUALITY = 86;

const pictureOf = (taken: NativeImage): IWeekWindow => {
  const size = taken.getSize();
  const shown =
    size.width > WEEK_WINDOW_WIDTH
      ? taken.resize({ width: WEEK_WINDOW_WIDTH, quality: 'best' })
      : taken;
  const { width, height } = shown.getSize();
  return {
    picture: `data:image/jpeg;base64,${shown.toJPEG(QUALITY).toString('base64')}`,
    width,
    height,
  };
};

/**
 * The picture of the window dressed in the free week (`common/weekWindow.ts`):
 * one file, answered to the app's own page alone. A window put away has no
 * picture to take, and answers `false`: the one kept before stays. Beside it,
 * the window from before the week, which the page was already showing when the
 * week began and hands back to be kept.
 */
const registerWeekWindowIpc = ({
  getMainWindow,
  file,
  usualFile,
  logger,
}: {
  getMainWindow: () => BrowserWindow | null;
  file: string;
  usualFile: string;
  logger: { warn(message: string): void };
}): { dispose: () => void } => {
  const windowOf = (event: IpcMainInvokeEvent): BrowserWindow | undefined => {
    const window = getMainWindow();
    return window !== null &&
      !window.isDestroyed() &&
      event.sender === window.webContents &&
      event.senderFrame === window.webContents.mainFrame
      ? window
      : undefined;
  };

  const take = async (
    event: IpcMainInvokeEvent,
  ): Promise<IWeekWindow | false> => {
    const window = windowOf(event);
    if (!window || window.isMinimized() || !window.isVisible()) {
      return false;
    }
    const taken = await window.webContents.capturePage();
    return taken.isEmpty() ? false : pictureOf(taken);
  };

  const isAccount = (value: unknown): value is string =>
    typeof value === 'string' && WEEK_WINDOW_ACCOUNT.test(value);

  ipcMain.handle(WEEK_WINDOW_NOW, take);

  ipcMain.handle(
    WEEK_WINDOW_KEEP,
    async (event, account: unknown): Promise<boolean> => {
      if (!isAccount(account)) {
        return false;
      }
      const picture = await take(event);
      if (!picture) {
        return false;
      }
      try {
        writeFileAtomically(file, JSON.stringify({ account, ...picture }));
        return true;
      } catch (error) {
        logger.warn(`The week's window was not kept: ${String(error)}`);
        return false;
      }
    },
  );

  const read = async (
    event: IpcMainInvokeEvent,
    account: unknown,
    from: string,
  ): Promise<IWeekWindow | false> => {
    if (!windowOf(event) || !isAccount(account)) {
      return false;
    }
    try {
      const kept: unknown = JSON.parse(await readFile(from, 'utf8'));
      return readWeekWindow(kept, account) ?? false;
    } catch {
      // None kept, or a file that no longer reads: there is nothing to show.
      return false;
    }
  };

  ipcMain.handle(WEEK_WINDOW_READ, (event, account: unknown) =>
    read(event, account, file),
  );

  ipcMain.handle(USUAL_WINDOW_READ, (event, account: unknown) =>
    read(event, account, usualFile),
  );

  ipcMain.handle(
    USUAL_WINDOW_KEEP,
    (event, account: unknown, shown: unknown): boolean => {
      if (
        !windowOf(event) ||
        !isAccount(account) ||
        typeof shown !== 'object' ||
        shown === null
      ) {
        return false;
      }
      const usual = readWeekWindow({ ...shown, account }, account);
      if (!usual || usual.picture.length > WEEK_WINDOW_MAX_CHARS) {
        return false;
      }
      try {
        writeFileAtomically(usualFile, JSON.stringify({ account, ...usual }));
        return true;
      } catch (error) {
        logger.warn(`The usual window was not kept: ${String(error)}`);
        return false;
      }
    },
  );

  ipcMain.handle(WEEK_WINDOW_DROP, async (event): Promise<void> => {
    if (windowOf(event)) {
      await rm(file, { force: true });
      await rm(usualFile, { force: true });
    }
  });

  return {
    dispose: () => {
      ipcMain.removeHandler(WEEK_WINDOW_NOW);
      ipcMain.removeHandler(WEEK_WINDOW_KEEP);
      ipcMain.removeHandler(WEEK_WINDOW_READ);
      ipcMain.removeHandler(WEEK_WINDOW_DROP);
      ipcMain.removeHandler(USUAL_WINDOW_KEEP);
      ipcMain.removeHandler(USUAL_WINDOW_READ);
    },
  };
};

export default registerWeekWindowIpc;
