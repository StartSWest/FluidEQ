/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The question on the desktop (`common/outOfSight.ts`): the window is put
 * away with a video or a Karaoke song playing, and its listener is asked
 * whether to keep it playing or stop it and have the memory back.
 *
 * A small window of main's own, like the tray's menu (`trayMenu.ts`): the
 * app's window is minimised or in the tray at the one moment this is asked,
 * so it cannot be drawn there. At the foot of the screen FluidEQ lives on,
 * over other windows, and never taking the keyboard from whatever its
 * listener went to do: it is pressed with the pointer, and the same choice is
 * in the main menu for anybody who would rather make it there.
 *
 * It closes on its answer or when the window that asked takes it back. It
 * counts no time: unanswered, the song goes on and so does the question.
 */

import { BrowserWindow, screen, session } from 'electron';
import { existsSync } from 'fs';
import path from 'path';
import log from 'electron-log';
import {
  isOutOfSightAnswer,
  OUT_OF_SIGHT_CARD_CHANNEL,
  OUT_OF_SIGHT_CARD_DRAWN_CHANNEL,
  OUT_OF_SIGHT_CLOSED,
  OUT_OF_SIGHT_MB,
  OUT_OF_SIGHT_WORDS,
  type IOutOfSightCard,
  type TOutOfSightAnswer,
  type TOutOfSightPlayer,
} from '../common/outOfSight';
import { isColour } from './gameToast';

const PARTITION = 'fluideq-away-card';
/** The card's own width (`.card` in `away-card.html`); its height is the page's to say. */
const WIDTH = 460;
/** Before the page has said its height: never seen, the window is not shown until it has. */
const HEIGHT = 220;
/** No card is taller: a figure past this is not a size. */
const TALLEST = 640;
const MARGIN = 26;
/** The five the page declares, and nothing else is passed on. */
const COLOUR_NAMES = ['accent', 'panel', 'base', 'text', 'muted'] as const;

const assetPath = (name: string): string => {
  const packaged = path.join(process.resourcesPath ?? '', 'assets', name);
  return existsSync(packaged)
    ? packaged
    : path.join(__dirname, '../../assets', name);
};

let sessionReady = false;
/** A session of its own: the app's policy is not this page's (`gameToast.ts`). */
const cardSession = (): Electron.Session => {
  const isolated = session.fromPartition(PARTITION);
  if (!sessionReady) {
    sessionReady = true;
    isolated.setPermissionRequestHandler((_contents, _permission, answer) =>
      answer(false),
    );
    isolated.setPermissionCheckHandler(() => false);
  }
  return isolated;
};

/**
 * What a process holds that is its own, in megabytes to the nearest ten: the
 * figure the card names. A reading, said as one: "640 MB", never "639.7".
 */
export const megabytesOf = (
  metrics: readonly Pick<Electron.ProcessMetric, 'pid' | 'memory'>[],
  pid: number,
): number => {
  const memory = metrics.find((metric) => metric.pid === pid)?.memory;
  // Kilobytes both. What is the process's alone where Windows says it; what
  // it has in memory elsewhere.
  const kilobytes = memory?.privateBytes ?? memory?.workingSetSize ?? 0;
  return Math.max(10, Math.round(kilobytes / 1024 / 10) * 10);
};

export interface IAwayCardAsk {
  card: IOutOfSightCard;
  /** What the window's page holds now, for the words that name it. */
  megabytes: number;
  /** The window's colours as it last said them. */
  colours?: Readonly<Record<string, string | undefined>>;
}

export interface IAwayCard {
  ask: (asked: IAwayCardAsk) => void;
  close: () => void;
}

export interface IAwayCardDeps {
  appWindow: () => BrowserWindow | null;
  onAnswer: (
    player: TOutOfSightPlayer,
    answer: TOutOfSightAnswer,
    isForGood: boolean,
  ) => void;
}

/** The screen FluidEQ's own window lives on, whatever it is doing. */
const displayOf = (app: BrowserWindow | null): Electron.Display =>
  app && !app.isDestroyed()
    ? screen.getDisplayMatching(
        // Minimised, its bounds are Windows' parking place off every screen.
        app.isMinimized() ? app.getNormalBounds() : app.getBounds(),
      )
    : screen.getPrimaryDisplay();

export const createAwayCard = ({
  appWindow,
  onAnswer,
}: IAwayCardDeps): IAwayCard => {
  let open: BrowserWindow | undefined;

  const close = () => {
    const card = open;
    open = undefined;
    if (card && !card.isDestroyed()) {
      card.close();
    }
  };

  const ask = ({ card, megabytes, colours }: IAwayCardAsk) => {
    // One question at a time: the newer one is the one that is true now.
    close();
    try {
      const window = new BrowserWindow({
        width: WIDTH,
        height: HEIGHT,
        show: false,
        frame: false,
        transparent: true,
        resizable: false,
        movable: false,
        minimizable: false,
        maximizable: false,
        fullscreenable: false,
        skipTaskbar: true,
        // Pressed with the pointer and never given the keyboard: it comes up
        // over whatever its listener went to do.
        focusable: false,
        hasShadow: false,
        alwaysOnTop: true,
        webPreferences: {
          preload: assetPath('away-card-preload.js'),
          nodeIntegration: false,
          contextIsolation: true,
          sandbox: true,
          devTools: false,
          // Never the app's session: its policy is not this page's.
          session: cardSession(),
        },
      });
      open = window;
      window.on('closed', () => {
        if (open === window) {
          open = undefined;
        }
      });
      // This window's own messages, heard on its own contents: nothing else
      // in the app can send them.
      const { ipc } = window.webContents;
      ipc.on(OUT_OF_SIGHT_CARD_DRAWN_CHANNEL, (_event, size: unknown) => {
        if (window.isDestroyed() || open !== window) {
          return;
        }
        const { height } = (size ?? {}) as { height?: unknown };
        const tall =
          typeof height === 'number' && height > 0 && height <= TALLEST
            ? Math.ceil(height)
            : HEIGHT;
        const area = displayOf(appWindow()).workArea;
        window.setBounds({
          x: area.x + area.width - WIDTH - MARGIN,
          y: area.y + area.height - tall - MARGIN,
          width: WIDTH,
          height: tall,
        });
        // Never `show`: that takes the keyboard from whoever has it.
        window.showInactive();
      });
      ipc.on(
        OUT_OF_SIGHT_CARD_CHANNEL,
        (_event, answer: unknown, isForGood: unknown) => {
          if (open !== window) {
            return;
          }
          if (answer === OUT_OF_SIGHT_CLOSED) {
            // Nobody wants to answer: it plays on, and is asked about again
            // the next time, whatever the box says.
            close();
            onAnswer(card.player, 'keep', false);
            return;
          }
          if (isOutOfSightAnswer(answer)) {
            close();
            onAnswer(card.player, answer, isForGood === true);
          }
        },
      );
      const said = new URLSearchParams({ player: card.player });
      OUT_OF_SIGHT_WORDS.forEach((name) => {
        said.set(
          name,
          card[name].split(OUT_OF_SIGHT_MB).join(String(megabytes)),
        );
      });
      COLOUR_NAMES.forEach((name) => {
        const value = colours?.[name]?.trim();
        if (value && isColour(value)) {
          said.set(name, value);
        }
      });
      window
        .loadFile(assetPath('away-card.html'), { search: said.toString() })
        .catch((error: unknown) =>
          log.info('The out-of-sight question could not be drawn', error),
        );
    } catch (error) {
      log.info('The out-of-sight question could not be shown', error);
      open = undefined;
    }
  };

  return { ask, close };
};
