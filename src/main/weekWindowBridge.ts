/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { ipcRenderer } from 'electron';
import {
  WEEK_WINDOW_DROP,
  WEEK_WINDOW_KEEP,
  WEEK_WINDOW_NOW,
  WEEK_WINDOW_READ,
  type IWeekWindow,
} from '../common/weekWindow';

/** The window dressed in the free week, as a picture (`common/weekWindow.ts`). */
const weekWindowBridge = {
  keepWeekWindow: (account: string): Promise<boolean> =>
    ipcRenderer.invoke(WEEK_WINDOW_KEEP, account),
  readWeekWindow: (account: string): Promise<IWeekWindow | false> =>
    ipcRenderer.invoke(WEEK_WINDOW_READ, account),
  weekWindowNow: (): Promise<IWeekWindow | false> =>
    ipcRenderer.invoke(WEEK_WINDOW_NOW),
  dropWeekWindow: (): Promise<void> => ipcRenderer.invoke(WEEK_WINDOW_DROP),
};

export default weekWindowBridge;
