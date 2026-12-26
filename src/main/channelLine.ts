/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { MessagePortMain } from 'electron';
import log from 'electron-log';
import {
  CHANNEL_LINE_CHANNEL,
  type IChannelLevel,
  type ISongChannels,
} from '../common/channelLevels';
import type { IOutputChannels } from './engineChannelReads';
import onWindowMessage from './ipc/windowMessages';

/**
 * Each channel's level straight to the thread that draws them, for while the
 * window itself is held (`renderer/audio/channelLine.ts` has why). A port with
 * an output's id is answered with what its engine has heard each time it asks;
 * one without is told the Library song's as they come.
 */

/** Who may open one: the window's own page, and no frame inside it. */
interface IWindow {
  webContents: { mainFrame: unknown };
}

const songLines = new Set<MessagePortMain>();

const tell = (port: MessagePortMain, levels: readonly IChannelLevel[]) => {
  try {
    port.postMessage(levels);
  } catch (error) {
    // Its drawing is gone. This is the player's own thread of events: nothing
    // may be thrown into it for the sake of a picture.
    log.warn('A meter’s line closed while it was told its channels', error);
    songLines.delete(port);
    port.close();
  }
};

export const tellSongLines = ({ levels }: ISongChannels): void =>
  songLines.forEach((port) => tell(port, levels));

const startChannelLines = (
  getWindow: () => IWindow | null,
  outputs: IOutputChannels,
): (() => void) =>
  onWindowMessage(CHANNEL_LINE_CHANNEL, (event, endpoint: unknown) => {
    const page = getWindow()?.webContents;
    const [port] = event.ports;
    if (
      !page ||
      (event.sender as unknown) !== page ||
      event.senderFrame !== page.mainFrame ||
      event.ports.length !== 1 ||
      !(endpoint === null || typeof endpoint === 'string')
    ) {
      event.ports.forEach((each) => each.close());
      return;
    }
    if (endpoint === null) {
      songLines.add(port);
      port.on('close', () => songLines.delete(port));
    } else {
      port.on('message', () => {
        const levels = outputs.take(port, endpoint);
        if (levels) {
          tell(port, levels);
        }
      });
      port.on('close', () => outputs.leave(port));
    }
    port.start();
  });

export default startChannelLines;
