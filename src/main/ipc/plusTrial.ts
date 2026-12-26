/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { ipcMain, type BrowserWindow, type IpcMainInvokeEvent } from 'electron';
import { PLUS_TRIAL_CHANNELS } from '../../common/plusTrial';
import { readSaleFrom } from '../../common/storeSteps';
import type { ITrialService } from '../account/trialService';

/**
 * The week of Plus with no card, for the main window's own page and nothing
 * else (as Plus's own channels, `plusSubscription.ts`). What crosses from the
 * window is a language, the terms revision it showed, where it was pressed,
 * or a word for what was put away or answered, each a short value checked
 * here or by the service; what
 * goes back is the outcome and the state. No token crosses, and the server
 * decides who may have a trial.
 */

/** Longer than any language or word the service takes. */
const MAX_ARGUMENT_LENGTH = 16;

const argument = (value: unknown): string =>
  typeof value === 'string' && value.length <= MAX_ARGUMENT_LENGTH ? value : '';

/** A revision number from the window, or undefined (which reads as changed). */
const revision = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0
    ? value
    : undefined;

const registerPlusTrialIpc = ({
  getMainWindow,
  trial,
}: {
  getMainWindow: () => BrowserWindow | null;
  trial: ITrialService;
}) => {
  const fromMainWindow = (event: IpcMainInvokeEvent) => {
    const window = getMainWindow();
    if (
      window === null ||
      window.isDestroyed() ||
      event.sender !== window.webContents ||
      event.senderFrame !== window.webContents.mainFrame
    ) {
      throw new Error('Only the main window may use the trial');
    }
  };

  const C = PLUS_TRIAL_CHANNELS;
  ipcMain.handle(C.state, (event) => {
    fromMainWindow(event);
    return trial.state();
  });
  ipcMain.handle(
    C.start,
    (event, locale: unknown, termsShown: unknown, from: unknown) => {
      fromMainWindow(event);
      return trial.start(
        argument(locale),
        revision(termsShown),
        readSaleFrom(from),
      );
    },
  );
  ipcMain.handle(C.dismiss, (event, what: unknown) => {
    fromMainWindow(event);
    trial.dismiss(argument(what));
  });
  ipcMain.handle(C.reportExit, (event, reason: unknown) => {
    fromMainWindow(event);
    return trial.reportExit(argument(reason));
  });

  ipcMain.handle(
    C.newsMail,
    (event, on: unknown, locale: unknown, place: unknown) => {
      fromMainWindow(event);
      return trial.setNewsMail(on === true, argument(locale), argument(place));
    },
  );

  const offChange = trial.onChange(() => {
    const window = getMainWindow();
    if (window && !window.isDestroyed()) {
      window.webContents.send(C.changed, trial.state());
    }
  });

  return {
    dispose: () => {
      offChange();
      [C.state, C.start, C.dismiss, C.reportExit, C.newsMail].forEach(
        (channel) => ipcMain.removeHandler(channel),
      );
    },
  };
};

export default registerPlusTrialIpc;
