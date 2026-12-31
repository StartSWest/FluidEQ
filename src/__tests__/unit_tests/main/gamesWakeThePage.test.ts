/**
 * @jest-environment node
 */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A window put away and let go is woken for a game and for nothing else, and
 * is let go again once the game's sound is on. The window's keeper and the
 * decision to let it go are the real ones (`windowPage.ts`, `windowUnload.ts`):
 * what broke between them is what this is about.
 */

import type { BrowserWindow } from 'electron';
import {
  GAME_HEARD_CHANNEL,
  GAME_LIST_CHANNEL,
  type IGameProgram,
} from '../../../common/games';
import type { TWindowHold } from '../../../common/windowHold';
import { WINDOW_REST_KEEP_CHANNEL } from '../../../common/windowMode';
import {
  GAME_ENDED_CHANNEL,
  GAME_FOREGROUND_CHANNEL,
  GAME_HOLD_CHANNEL,
  GAME_WATCH_CHANNEL,
  registerGamesIpc,
} from '../../../main/ipc/games';
import { sleeperPageUrl } from '../../../main/sleeperPage';
import {
  createWindowPage,
  registerWindowPage,
  type IWindowPage,
} from '../../../main/windowPage';
import {
  createWindowUnload,
  followMainHolds,
  type IWindowUnload,
} from '../../../main/windowUnload';
import onWindows from '../../utils/onWindows';

onWindows();

type TListener = (event: { sender: unknown }, arg: unknown) => void;
const mockListeners = new Map<string, TListener>();

jest.mock('electron', () => ({
  ipcMain: {
    handle: () => undefined,
    on: (channel: string, listener: TListener) =>
      mockListeners.set(channel, listener),
  },
  app: {
    on: () => undefined,
    getPath: () => 'C:\\Program Files\\FluidEQ\\FluidEQ.exe',
  },
  dialog: {},
}));

const GAME: IGameProgram = {
  name: 'Neon Drift',
  path: 'D:\\Games\\Neon Drift\\neondrift.exe',
  source: 'running',
  pid: 41,
};
const BROWSER: IGameProgram = {
  name: 'Browser',
  path: 'C:\\Program Files\\Browser\\browser.exe',
  source: 'running',
  pid: 7,
};

const turns = async () => {
  for (let turn = 0; turn < 12; turn += 1) {
    await Promise.resolve();
  }
};

const APP = 'file:///app/index.html';

let send: jest.Mock;
let loadURL: jest.Mock;
let contents: Record<string, unknown>;
let page: IWindowPage;
let unload: IWindowUnload;
let front: (program: IGameProgram) => void;
let gone: (pid: number) => void;

const say = (channel: string, arg: unknown, sender: unknown = contents) => {
  const listener = mockListeners.get(channel);
  if (!listener) {
    throw new Error(`nothing listens on ${channel}`);
  }
  listener({ sender }, arg);
};

/** What the page says it holds, in the order main takes it (`main.ts`). */
const pageSays = async (holds: TWindowHold[]) => {
  page.arrived();
  unload.pageSaid(holds);
  await turns();
};

/** The page takes up everything it was told of. */
const takeUp = async () => {
  await pageSays([]);
  send.mock.calls.forEach(([, , ask]) => {
    if (typeof ask === 'number') {
      say(GAME_HEARD_CHANNEL, [ask]);
    }
  });
  await turns();
};

const toldOf = (channel: string) =>
  send.mock.calls.filter(([said]) => said === channel);

/** The times the app was loaded for a window that sleeps: its wakings. */
const wakings = () => loadURL.mock.calls.filter(([url]) => url === APP);

/** From here on, only what happens next is counted. */
const quiet = () => {
  send.mockClear();
  loadURL.mockClear();
};

beforeEach(async () => {
  mockListeners.clear();
  // As the real window does: the page answers that it has the picture it
  // was given to keep, and a load says it is on its way and in.
  send = jest.fn((channel: string) => {
    if (channel === WINDOW_REST_KEEP_CHANNEL) {
      page.pictureKept(true);
    }
  });
  loadURL = jest.fn(async (url: string) => {
    page.navigating(url);
    page.navigated(url);
  });
  contents = {
    send,
    isDestroyed: () => false,
    capturePage: async () => ({ isEmpty: () => true }),
    loadURL,
    setBackgroundThrottling: () => undefined,
  };
  let isAway = false;
  page = createWindowPage({
    contents: contents as unknown as Parameters<
      typeof createWindowPage
    >[0]['contents'],
    appUrl: () => APP,
    sleeperUrl: () => sleeperPageUrl('#000000'),
    endPageWork: async () => undefined,
    isAway: () => isAway,
    isMinimized: () => true,
    isQuitting: () => false,
    log: () => undefined,
  });
  registerWindowPage(contents, page);
  unload = createWindowUnload({
    unload: () => {
      page.letGo();
    },
    log: () => undefined,
  });
  followMainHolds(unload);
  registerGamesIpc({
    getMainWindow: () =>
      ({
        isDestroyed: () => false,
        webContents: contents,
      }) as unknown as BrowserWindow,
    scan: async () => [],
    makeWatch: (onFront, onGone) => {
      front = onFront;
      gone = onGone ?? (() => undefined);
      return {
        start: jest.fn(),
        stop: jest.fn(),
        hold: jest.fn(),
        running: async () => [],
        isWatching: () => true,
      };
    },
    toasts: { show: jest.fn(), close: jest.fn() },
  });
  say(GAME_LIST_CHANNEL, [{ isOn: true, paths: ['D:\\Games\\Neon Drift'] }]);
  await pageSays([]);
  isAway = true;
  unload.putAway(true);
  // Told it is put away, the page says its holds again (`WindowHolds.tsx`).
  await pageSays([]);
  quiet();
});

afterEach(() => followMainHolds(undefined));

it('sleeps through every program that is not a game', async () => {
  // The window starts asleep: with games on, it used to be kept for good.
  expect(page.isAsleep()).toBe(true);
  front(BROWSER);
  await turns();
  expect(send).not.toHaveBeenCalled();
  expect(wakings()).toHaveLength(0);
  expect(page.isAsleep()).toBe(true);
});

it('wakes for a game, stays until its sound is on, and sleeps again', async () => {
  front(GAME);
  expect(wakings()).toHaveLength(1);
  expect(toldOf(GAME_FOREGROUND_CHANNEL)).toHaveLength(0);

  // Its first word is that nothing holds it: the game has only just been
  // told to it. Let go here, the game's sound would never go on.
  await pageSays([]);
  const [[, program, ask]] = toldOf(GAME_FOREGROUND_CHANNEL);
  expect(program).toEqual(GAME);
  expect(page.isAsleep()).toBe(false);

  await pageSays(['games']);
  say(GAME_HOLD_CHANNEL, [41]);
  say(GAME_HEARD_CHANNEL, [ask]);
  await turns();
  expect(page.isAsleep()).toBe(false);

  await pageSays([]);
  expect(page.isAsleep()).toBe(true);
});

it('sleeps through the game it already waits on, and wakes for its end', async () => {
  front(GAME);
  await pageSays([]);
  say(GAME_HOLD_CHANNEL, [41]);
  say(GAME_HEARD_CHANNEL, [toldOf(GAME_FOREGROUND_CHANNEL)[0][2]]);
  await turns();
  expect(page.isAsleep()).toBe(true);
  quiet();

  // Somebody alt-tabbing out of the game and back.
  front(BROWSER);
  front(GAME);
  await turns();
  expect(send).not.toHaveBeenCalled();
  expect(wakings()).toHaveLength(0);

  gone(41);
  expect(wakings()).toHaveLength(1);
  await pageSays([]);
  expect(toldOf(GAME_ENDED_CHANNEL)[0].slice(0, 2)).toEqual([
    GAME_ENDED_CHANNEL,
    41,
  ]);
  expect(page.isAsleep()).toBe(false);
  say(GAME_HEARD_CHANNEL, [toldOf(GAME_ENDED_CHANNEL)[0][2]]);
  await turns();
  expect(page.isAsleep()).toBe(true);

  // Over, it is a game like any other: started again, it wakes the page.
  quiet();
  front(GAME);
  expect(wakings()).toHaveLength(1);
  await takeUp();
  expect(page.isAsleep()).toBe(true);
});

it('keeps the page until the last of two games it was told of is taken up', async () => {
  front(GAME);
  front({ ...GAME, pid: 42 });
  await pageSays([]);
  const [first, second] = toldOf(GAME_FOREGROUND_CHANNEL).map(
    ([, , ask]) => ask,
  );
  say(GAME_HEARD_CHANNEL, [first]);
  await turns();
  expect(page.isAsleep()).toBe(false);
  say(GAME_HEARD_CHANNEL, [second]);
  await turns();
  expect(page.isAsleep()).toBe(true);
});

it('wakes for no game with the switch off, or for a list it cannot read', async () => {
  say(GAME_LIST_CHANNEL, [{ isOn: false, paths: [GAME.path] }]);
  front(GAME);
  say(GAME_LIST_CHANNEL, [{ isOn: true, paths: [41] }]);
  front(GAME);
  // Another window of the app says nothing about the games.
  say(GAME_LIST_CHANNEL, [{ isOn: true, paths: [GAME.path] }], {});
  front(GAME);
  await turns();
  expect(send).not.toHaveBeenCalled();
  expect(wakings()).toHaveLength(0);
  expect(page.isAsleep()).toBe(true);
});

it('waits on no game once the watcher is stopped', async () => {
  say(GAME_HOLD_CHANNEL, [41]);
  front(GAME);
  expect(send).not.toHaveBeenCalled();
  expect(wakings()).toHaveLength(0);
  say(GAME_WATCH_CHANNEL, [false]);
  front(GAME);
  expect(wakings()).toHaveLength(1);
  await takeUp();
  expect(page.isAsleep()).toBe(true);
});
