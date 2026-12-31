/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The question about what plays from the window while the window is put away
 * (`common/outOfSight.ts`), between the window that asks it and the card main
 * draws on the desktop (`awayCard.ts`). Only the app's own window may ask or
 * take the question back, and its answer goes to that window and no other.
 */
import type { BrowserWindow, WebContents } from 'electron';
import {
  OUT_OF_SIGHT_ANSWER_CHANNEL,
  OUT_OF_SIGHT_ASK_CHANNEL,
  OUT_OF_SIGHT_CLOSE_CHANNEL,
  parseOutOfSightCard,
} from '../../common/outOfSight';
import { createAwayCard, type IAwayCardAsk } from '../awayCard';
import onWindowMessage from './windowMessages';

export interface IOutOfSightIpcDeps {
  getMainWindow: () => BrowserWindow | null;
  /** What the window's page holds now, in megabytes (`megabytesOf`). */
  megabytesOf: (page: WebContents) => number;
  /** The window's colours as it last said them (`trayMenu.ts`). */
  colours: () => IAwayCardAsk['colours'];
}

export const registerOutOfSightIpc = ({
  getMainWindow,
  megabytesOf,
  colours,
}: IOutOfSightIpcDeps): void => {
  const appPage = (): WebContents | undefined => {
    const window = getMainWindow();
    return window && !window.isDestroyed() ? window.webContents : undefined;
  };
  const card = createAwayCard({
    appWindow: getMainWindow,
    onAnswer: (player, answer, isForGood) => {
      const page = appPage();
      if (page && !page.isDestroyed()) {
        page.send(OUT_OF_SIGHT_ANSWER_CHANNEL, player, answer, isForGood);
      }
    },
  });

  onWindowMessage(OUT_OF_SIGHT_ASK_CHANNEL, (event, raw: unknown) => {
    const page = appPage();
    if (!page || event.sender !== page) {
      return;
    }
    const [said] = Array.isArray(raw) ? raw : [];
    const asked = parseOutOfSightCard(said);
    if (asked) {
      card.ask({
        card: asked,
        megabytes: megabytesOf(page),
        colours: colours(),
      });
    }
  });
  onWindowMessage(OUT_OF_SIGHT_CLOSE_CHANNEL, (event) => {
    if (event.sender === appPage()) {
      card.close();
    }
  });
};
