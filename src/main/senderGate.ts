/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  ipcMain,
  session,
  type IpcMainEvent,
  type IpcMainInvokeEvent,
} from 'electron';
import log from 'electron-log';
import { VIDEO_AD_BLOCK_REQUEST } from '../common/videoAdBlock';
import { VIDEO_BROWSER_PARTITION } from '../common/videoSites';

/**
 * Who may ask main for anything: FluidEQ's own pages, and nobody else.
 *
 * Online Media shows other people's pages inside this app. Their scripts are
 * given no way to reach main, but every request was answered whoever sent it,
 * so the page's sandbox was the only thing between a site and the member's
 * files, account and credits. Asked here once, for every channel there is and
 * every one added later, instead of in each of the hundreds of handlers.
 */

/** The one thing the player's own preload asks for. */
const FROM_THE_PLAYER: ReadonlySet<string> = new Set([VIDEO_AD_BLOCK_REQUEST]);

const isOurs = (
  channel: string,
  { sender, senderFrame }: IpcMainEvent | IpcMainInvokeEvent,
): boolean => {
  if (
    sender.getType() === 'webview' ||
    sender.session === session.fromPartition(VIDEO_BROWSER_PARTITION)
  ) {
    return FROM_THE_PLAYER.has(channel);
  }
  // No page of FluidEQ's frames another. A frame already gone is no answer
  // either way: a page's last save arrives as it closes.
  // Nor is a page being replaced by a reload, whose frame is no longer the
  // window's: it is detached, and was nobody's child.
  return (
    !senderFrame ||
    senderFrame === sender.mainFrame ||
    (senderFrame.detached === true && senderFrame.parent === null)
  );
};

/** Whether main may act on this message; said in the log when it may not. */
export const mayAsk = (
  channel: string,
  event: IpcMainEvent | IpcMainInvokeEvent,
): boolean => {
  if (isOurs(channel, event)) {
    return true;
  }
  log.warn(`Refused "${channel}" from a page that is not FluidEQ's`);
  return false;
};

type TMessageListener = Parameters<typeof ipcMain.on>[1];

/**
 * Puts the question before every handler registered from here on. Called
 * before the first of them (`guardHandlers.ts`).
 */
export const guardHandlers = (): void => {
  const handle = ipcMain.handle.bind(ipcMain);
  ipcMain.handle = (channel, listener) =>
    handle(channel, (event, ...args: unknown[]) => {
      if (!mayAsk(channel, event)) {
        throw new Error('Refused');
      }
      return listener(event, ...args);
    });

  // What is listening is the gated one, and stopping names the other
  // (`ipc/windowMessages.ts`, which every message is registered through).
  const gated = new WeakMap<TMessageListener, TMessageListener>();
  /* eslint-disable no-restricted-properties -- the gate stands under the one registration every message goes through */
  const on = ipcMain.on.bind(ipcMain);
  const removeListener = ipcMain.removeListener.bind(ipcMain);
  ipcMain.on = (channel, listener) => {
    const asked: TMessageListener = (event, ...args: unknown[]) =>
      mayAsk(channel, event) ? listener(event, ...args) : undefined;
    gated.set(listener, asked);
    return on(channel, asked);
  };
  ipcMain.removeListener = (channel, listener) =>
    removeListener(channel, gated.get(listener) ?? listener);
  /* eslint-enable no-restricted-properties */
};
