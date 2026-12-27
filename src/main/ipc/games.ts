/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Game profiles' two questions and one answer.
 *
 * The window keeps the profiles and decides what to play — it is the only
 * sender of the rack, and a decision made anywhere else would race it — so
 * main does the two things the window cannot: it reads what the launchers
 * have installed, and it says which program Windows has put in front.
 *
 * The watcher runs only while the window asks for it, and the window asks
 * only while it has a profile to match or the page is open. FluidEQ's own
 * window is never reported as a change: alt-tabbing to it to move a dial is
 * not leaving the game.
 */

import {
  BrowserWindow,
  OpenDialogOptions,
  app,
  dialog,
  ipcMain,
} from 'electron';
import path from 'path';
import log from 'electron-log';
import {
  GAME_HEARD_CHANNEL,
  GAME_LIST_CHANNEL,
  gamePathHolds,
  IGameProgram,
  isListedGame,
  NO_GAMES,
  parseGameList,
} from '../../common/games';
import isGameProgramEligible from '../../common/gamePrograms';
import { gameIconSource, isGameFolder, scanGameLibraries } from '../gameScan';
import { createGameToasts, IGameToast } from '../gameToast';
import { createGameWatch, IGameWatch } from '../gameWatch';
import { isAppAsleep, sendToApp } from '../windowPage';
import { keepWindowPage } from '../windowUnload';
import onWindowMessage from './windowMessages';
import mainText from '../mainText';

export const GAME_FOREGROUND_CHANNEL = 'game-foreground';
export const GAME_PROGRAMS_CHANNEL = 'game-programs';
export const GAME_WATCH_CHANNEL = 'game-watch';
export const GAME_CHOOSE_CHANNEL = 'game-choose';
export const GAME_TOAST_CHANNEL = 'game-toast';
export const GAME_HOLD_CHANNEL = 'game-hold';
export const GAME_ENDED_CHANNEL = 'game-ended';

/** "Overwatch" from "Overwatch.exe": the name a player would have typed. */
const programName = (file: string): string =>
  path.basename(file, path.extname(file));

/**
 * Every program's own icon, as Windows draws it.
 *
 * Windows keeps these in the executable and Electron can read them, so the
 * list shows the picture a player already knows from their desktop instead of
 * forty identical gamepads. A failure is silent: the row draws a glyph.
 *
 * Bounded at the width a list is worth showing, because each one is a file
 * read and a machine with a hundred games would spend a second of them. And
 * each one read is kept by the program's path for the session (`known`): the
 * same programs are listed on every visit, and finding a folder's program is
 * itself a directory walk on this process. A failure is not kept — a game
 * still installing has no program to draw yet.
 */
const withIcons = async (
  programs: readonly IGameProgram[],
  known: Map<string, string>,
): Promise<IGameProgram[]> => {
  const drawn = programs.slice(0, 80);
  const icons = await Promise.all(
    drawn.map(async (one) => {
      const kept = known.get(one.path);
      if (kept) {
        return kept;
      }
      const file = gameIconSource(one.path);
      if (!file || !app?.getFileIcon) {
        return undefined;
      }
      try {
        const image = await app.getFileIcon(file, { size: 'normal' });
        if (image.isEmpty()) {
          return undefined;
        }
        const icon = image.toDataURL();
        known.set(one.path, icon);
        return icon;
      } catch {
        return undefined;
      }
    }),
  );
  return programs.map((one, at) => {
    const icon = at < icons.length ? icons[at] : undefined;
    return icon ? { ...one, icon } : one;
  });
};

export interface IGameProgramsAnswer {
  /** What the launchers say is installed, whether or not it is running. */
  installed: IGameProgram[];
  /** What has a window right now, for anything no launcher knows about. */
  running: IGameProgram[];
}

export interface IGamesIpcDeps {
  getMainWindow: () => BrowserWindow | null;
  scan?: () => Promise<IGameProgram[]>;
  makeWatch?: (
    onFront: (program: IGameProgram) => void,
    onGone: (pid: number) => void,
  ) => IGameWatch;
  toasts?: { show: (toast: IGameToast) => void; close: () => void };
}

export const registerGamesIpc = (
  deps: IGamesIpcDeps,
): {
  stop: () => void;
  /**
   * A card main draws for itself, where the game cards go: over the game in
   * front, if one is (the on/off key is pressed from inside one).
   */
  showCard: (card: IGameToast) => void;
} => {
  const scan = deps.scan ?? scanGameLibraries;
  const ours = app?.getPath ? app.getPath('exe').toLowerCase() : '';
  // A folder that contains this runtime also targets FluidEQ itself. This
  // includes development Electron and renamed portable copies, not just the
  // installed executable's usual name.
  const eligible = (program: IGameProgram) =>
    isGameProgramEligible(program) &&
    (ours === '' || !gamePathHolds(program.path, ours));
  // The card goes to the screen this window is on, so it is told the window.
  const toasts = deps.toasts ?? createGameToasts(deps.getMainWindow);
  // Where the last program in front was drawn. The card follows FluidEQ's
  // window; this is where it goes only when there is no window to follow.
  let lastRect: string | undefined;

  const pageOf = () => {
    const window = deps.getMainWindow();
    return window && !window.isDestroyed() ? window.webContents : undefined;
  };

  // A PAGE LET GO IS WOKEN FOR A GAME, AND FOR NOTHING ELSE. The window's
  // page used to be kept for as long as game sound was on with one game in
  // the list, which for anybody who plays is always: on the first real
  // window, it was never let go ("keeps its page for: ... games",
  // 2026-12-27). What it was kept for is hearing which program came forward,
  // and main hears that first. So main keeps the games' list the window
  // tells it and the process it was asked to wait on, and wakes a sleeping
  // page only for a game of the list come forward that is not the one
  // already being waited on: that one coming forward again changes nothing
  // (`useGameSound`), and it does so at every alt-tab.
  let games = NO_GAMES;
  let waitedOn = 0;
  /** What the page was told of and has not taken up yet, oldest first. */
  const untaken: { ask: number; release: () => void }[] = [];
  let asks = 0;
  const tellOfGame = (
    page: Electron.WebContents,
    channel: string,
    news: unknown,
  ) => {
    asks += 1;
    // Held before it is told: see `GAME_HEARD_CHANNEL`.
    untaken.push({ ask: asks, release: keepWindowPage('games') });
    sendToApp(page, channel, news, asks);
  };

  const watch = (deps.makeWatch ?? createGameWatch)(
    (program) => {
      // Our own window coming forward says nothing about the game behind it.
      if (!eligible(program)) {
        return;
      }
      lastRect = program.rect;
      const page = pageOf();
      if (!page) {
        return;
      }
      if (
        program.pid !== undefined &&
        program.pid !== waitedOn &&
        isListedGame(games, program.path)
      ) {
        // Through the page's keeper: asleep it is woken for this, and one
        // still reading what it keeps hears it once it has.
        tellOfGame(page, GAME_FOREGROUND_CHANNEL, program);
      } else if (!isAppAsleep(page)) {
        // Anything else in front is news only to a page that is up, where
        // the Gaming Lab says what it sees.
        page.send(GAME_FOREGROUND_CHANNEL, program);
      }
    },
    // The game the window was holding has ended, which is the only thing that
    // puts the sound back: losing the front is somebody alt-tabbing, not
    // somebody finishing. Told to a page that sleeps too, woken for it: the
    // music sound has to come back whether or not anybody is looking.
    (pid) => {
      if (pid === waitedOn) {
        waitedOn = 0;
      }
      const page = pageOf();
      if (page) {
        tellOfGame(page, GAME_ENDED_CHANNEL, pid);
      }
    },
  );

  const icons = new Map<string, string>();
  /**
   * What the launchers said at the last scan, icons and all, until the window
   * has lost the front since.
   *
   * Every visit to the Games page ran the PowerShell registry scan, read every
   * store's manifests and drew an icon per game — moving between the app's own
   * pages included, where nothing can have been installed in between. A game
   * is installed from its launcher, with this window behind it, so losing the
   * front is when the answer can go stale: a player who installs a game and
   * comes back finds it as before, and one who only moves between pages is
   * answered from here. A scan that failed is not kept; the next visit asks
   * again. What is running is asked every time, as it always was.
   */
  let installed: Promise<IGameProgram[]> | undefined;
  const readInstalled = (): Promise<IGameProgram[]> => {
    if (!installed) {
      const reading = scan().then((found) =>
        withIcons(found.filter(eligible), icons),
      );
      installed = reading;
      reading.catch(() => {
        if (installed === reading) {
          installed = undefined;
        }
      });
    }
    return installed.catch((error) => {
      log.info('Game profiles: the libraries could not be read', error);
      return [] as IGameProgram[];
    });
  };
  app?.on?.('browser-window-blur', (_event, window) => {
    if (window === deps.getMainWindow()) {
      installed = undefined;
    }
  });

  ipcMain.handle(
    GAME_PROGRAMS_CHANNEL,
    async (): Promise<IGameProgramsAnswer> => {
      const [withInstalled, withRunning] = await Promise.all([
        readInstalled(),
        watch
          .running()
          .then((running) => withIcons(running.filter(eligible), icons)),
      ]);
      return { installed: withInstalled, running: withRunning };
    },
  );

  onWindowMessage(GAME_WATCH_CHANNEL, (event, arg: unknown) => {
    if (event.sender !== deps.getMainWindow()?.webContents) {
      return;
    }
    // Said by a page that is up, and left as it is by one let go: nothing is
    // unmounted then, so the watcher goes on, which is what wakes the page.
    if (Array.isArray(arg) && arg[0] === true) {
      watch.start();
    } else {
      // A watcher stopped waits on nothing any more, and neither does this.
      waitedOn = 0;
      watch.stop();
    }
  });

  /**
   * A program no launcher knows and nothing has open: the player points at
   * it. A folder counts too — a game is a folder of programs, and pointing at
   * the folder catches whichever of them the game actually runs under.
   */
  ipcMain.handle(
    GAME_CHOOSE_CHANNEL,
    async (): Promise<IGameProgram | undefined> => {
      const window = deps.getMainWindow();
      const options: OpenDialogOptions = {
        properties: ['openFile'],
        filters: [
          { name: mainText('files.type.programs'), extensions: ['exe'] },
        ],
      };
      const result = window
        ? await dialog.showOpenDialog(window, options)
        : await dialog.showOpenDialog(options);
      const [chosen] = result.canceled ? [] : result.filePaths;
      if (
        !chosen ||
        !eligible({ name: programName(chosen), path: chosen, source: 'file' })
      ) {
        return undefined;
      }
      const folder = isGameFolder(chosen);
      return {
        name: folder ? path.basename(chosen) : programName(chosen),
        path: chosen,
        source: 'file',
      };
    },
  );

  /**
   * The window has the profiles and the chains' names, so it says what the
   * card reads; main knows where the game is, so it says where it goes.
   */
  onWindowMessage(GAME_TOAST_CHANNEL, (event, arg: unknown) => {
    if (event.sender !== deps.getMainWindow()?.webContents) {
      return;
    }
    const [said] = Array.isArray(arg) ? arg : [];
    if (
      typeof said !== 'object' ||
      said === null ||
      typeof (said as IGameToast).what !== 'string'
    ) {
      return;
    }
    const card = said as IGameToast;
    // The window's own colours travel as they were read; which of them the
    // card admits, and what counts as a colour at all, is `gameToast`'s.
    const colors =
      typeof card.colors === 'object' && card.colors !== null
        ? Object.fromEntries(
            Object.entries(card.colors).filter(
              ([, value]) => typeof value === 'string',
            ),
          )
        : undefined;
    toasts.show({
      what: card.what,
      game: typeof card.game === 'string' ? card.game : '',
      ...(typeof card.profile === 'string' ? { profile: card.profile } : {}),
      ...(typeof card.icon === 'string' ? { icon: card.icon } : {}),
      ...(colors ? { colors } : {}),
      ...(lastRect ? { rect: lastRect } : {}),
    });
  });

  /**
   * The game whose sound is on, to be told the end of; 0 for none.
   *
   * Only the window can name it: which program counts as a game is the
   * profiles' answer, and those are the window's. Main passes it to the
   * watcher, which waits on that process rather than on anything timed.
   */
  onWindowMessage(GAME_HOLD_CHANNEL, (event, arg: unknown) => {
    if (event.sender !== deps.getMainWindow()?.webContents) {
      return;
    }
    const [pid] = Array.isArray(arg) ? arg : [];
    if (typeof pid === 'number' && Number.isInteger(pid) && pid >= 0) {
      waitedOn = pid;
      watch.hold(pid);
    }
  });

  /**
   * Taken up: the page holds itself from here. An earlier one still waiting
   * was told to a page that is gone, and is let go with it.
   */
  onWindowMessage(GAME_HEARD_CHANNEL, (event, arg: unknown) => {
    if (event.sender !== deps.getMainWindow()?.webContents) {
      return;
    }
    const [ask] = Array.isArray(arg) ? arg : [];
    while (typeof ask === 'number' && untaken[0] && untaken[0].ask <= ask) {
      untaken.shift()?.release();
    }
  });

  /** Which programs are games, and whether they switch the sound at all. */
  onWindowMessage(GAME_LIST_CHANNEL, (event, arg: unknown) => {
    if (event.sender !== deps.getMainWindow()?.webContents) {
      return;
    }
    const [said] = Array.isArray(arg) ? arg : [];
    games = parseGameList(said) ?? NO_GAMES;
  });

  const stop = () => {
    watch.stop();
    toasts.close();
  };
  app?.on?.('will-quit', stop);
  return {
    stop,
    showCard: (card) =>
      toasts.show({ ...card, ...(lastRect ? { rect: lastRect } : {}) }),
  };
};

export default registerGamesIpc;
