/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * When the main window appears, and when its geometry is written: both on
 * events, never on a clock.
 *
 * The window used to be shown 1.5 s after `ready-to-show` if nothing else had
 * shown it, and its size and position written 400 ms after the last move.
 * Each test beside a timer count also holds the event that now decides, and
 * each "not yet" beside the event that then does.
 */

import { EventEmitter } from 'events';
import { ipcMain } from 'electron';
import log from 'electron-log';
import { RENDERER_READY_EVENT } from 'common/constants';
import { GROUP_MEDIA_WATCH } from 'common/groupMediaTransport';
import {
  WINDOW_COMING_CHANNEL,
  WINDOW_SETTLED_CHANNEL,
  WINDOW_PUT_AWAY_CHANNEL,
  WINDOW_REST_KEEP_CHANNEL,
  WINDOW_REST_KEPT_CHANNEL,
  WINDOW_REST_PICTURE_CHANNEL,
  WINDOW_REST_READY_CHANNEL,
  WINDOW_REST_SHOWN_CHANNEL,
} from 'common/windowMode';
import { isSleeperPage } from '../../../main/sleeperPage';
import type { IWindowPage } from '../../../main/windowPage';
import type { IMainWindowDeps } from '../../../main/mainWindow';
import type { TWindowModes } from '../../../main/windowMode';
import type { TWindowZoom } from '../../../main/windowZoom';

type TListener = (...args: unknown[]) => unknown;
const ipcListeners = new Map<string, Set<TListener>>();

interface IFakeWindow extends EventEmitter {
  /** What the window was built with. */
  options: { webPreferences?: Record<string, unknown> } | undefined;
  webContents: EventEmitter & {
    openDevTools: jest.Mock;
    send: jest.Mock;
    loadURL: jest.Mock;
    capturePage: jest.Mock;
  };
  hide: jest.Mock;
  show: jest.Mock;
  minimize: jest.Mock;
  maximize: jest.Mock;
  destroyed: boolean;
  /** What it answers when asked: made unseen, as the real one is. */
  visible: boolean;
  minimized: boolean;
}

const windows: IFakeWindow[] = [];
let finishLoad: () => void = () => undefined;
/** The page's two frames, once the window is shown. */
let drawn = { settle: () => undefined as void, fail: () => undefined as void };

/** The cloak (`windowCloak.ts`): refused, as where there is none, unless a case says so. */
const mockCloak = jest.fn(
  (_window: unknown, _why: string, _isOn: boolean): boolean => false,
);
jest.mock('../../../main/windowCloak', () => ({
  cloakWindow: (window: unknown, why: string, isOn: boolean) =>
    mockCloak(window, why, isOn),
  isWindowCloaked: () => false,
  watchWindowCloak: () => undefined,
}));

jest.mock('electron', () => {
  // eslint-disable-next-line global-require, @typescript-eslint/no-require-imports -- inside a hoisted factory
  const events = require('events') as typeof import('events');
  const Emitter = events.EventEmitter;
  const display = { workArea: { x: 0, y: 0, width: 1920, height: 1080 } };
  class FakeWindow extends Emitter {
    destroyed = false;

    visible = false;

    minimized = false;

    show = jest.fn(() => {
      this.visible = true;
    });

    minimize = jest.fn(() => {
      this.minimized = true;
    });

    maximize = jest.fn();

    hide = jest.fn();

    loadURL = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          finishLoad = resolve;
        }),
    );

    webContents = Object.assign(new Emitter(), {
      session: {
        setPermissionRequestHandler: jest.fn(),
        setPermissionCheckHandler: jest.fn(),
        setDisplayMediaRequestHandler: jest.fn(),
        webRequest: { onHeadersReceived: jest.fn() },
      },
      setWindowOpenHandler: jest.fn(),
      openDevTools: jest.fn(),
      send: jest.fn(),
      // The page let go: a picture of it, and the sleeper loaded in its place.
      capturePage: jest.fn(() =>
        Promise.resolve({ isEmpty: () => true, toJPEG: () => Buffer.alloc(0) }),
      ),
      loadURL: jest.fn(() => Promise.resolve()),
      setBackgroundThrottling: jest.fn(),
      executeJavaScript: jest.fn(
        () =>
          new Promise<void>((resolve, reject) => {
            drawn = {
              settle: resolve,
              fail: () => reject(new Error('no page')),
            };
          }),
      ),
      isDestroyed: () => false,
    });

    options: unknown;

    constructor(options?: unknown) {
      super();
      this.options = options;
      windows.push(this as unknown as IFakeWindow);
    }

    isDestroyed() {
      return this.destroyed;
    }

    isVisible() {
      return this.visible;
    }

    isMinimized() {
      return this.minimized;
    }
  }
  return {
    BrowserWindow: FakeWindow,
    app: {
      isPackaged: false,
      // No saved shortcut in this fixture; never read the listener's settings.
      getPath: jest.fn(() => __dirname),
    },
    globalShortcut: { register: jest.fn(), unregister: jest.fn() },
    desktopCapturer: { getSources: jest.fn() },
    screen: {
      getDisplayMatching: () => display,
      getPrimaryDisplay: () => display,
      on: jest.fn(),
      off: jest.fn(),
    },
    ipcMain: {
      handle: jest.fn(),
      removeHandler: jest.fn(),
      on: (channel: string, listener: TListener) => {
        const set = ipcListeners.get(channel) ?? new Set<TListener>();
        set.add(listener);
        ipcListeners.set(channel, set);
      },
      removeListener: (channel: string, listener: TListener) => {
        ipcListeners.get(channel)?.delete(listener);
      },
      once: (channel: string, listener: TListener) => {
        const set = ipcListeners.get(channel) ?? new Set<TListener>();
        const once: TListener = (...args) => {
          set.delete(once);
          return listener(...args);
        };
        set.add(once);
        ipcListeners.set(channel, set);
      },
    },
  };
});
jest.mock('../../../main/menu', () =>
  jest.fn().mockImplementation(() => ({ buildMenu: jest.fn() })),
);
jest.mock('../../../main/crashRecovery', () => ({
  installWindowRecovery: () => () => Promise.resolve(),
}));
jest.mock('../../../main/ipc/dspHost', () => ({
  shutdownDspHost: () => Promise.resolve(),
  endPageOfDspHost: () => Promise.resolve(),
  isLibraryPlayingOn: () => false,
}));
jest.mock('../../../main/nativeInference', () => ({
  shutdownNativeInference: () => Promise.resolve(),
}));
jest.mock('../../../main/taskbarTransport', () => jest.fn());
jest.mock('../../../main/tray', () => ({ isAppQuitting: () => false }));
jest.mock('../../../main/windowBackdrop', () => ({
  applyWindowBackdrop: jest.fn(),
  windowFloorColour: () => '#000000',
}));
jest.mock('../../../main/safeExternal', () => jest.fn());

// eslint-disable-next-line import/first -- the Electron boundary is installed first
import { createMainWindowFactory } from '../../../main/mainWindow';

const saveWindowState = jest.fn();

const deps = (): IMainWindowDeps => ({
  isDebug: false,
  setMainWindow: jest.fn(),
  setActiveAutoUpdater: jest.fn(),
  firstRunPlacement: () => ({ maximize: false, width: 1280, height: 900 }),
  loadWindowState: () => ({ width: 1280, height: 900, x: 10, y: 10 }),
  saveWindowState,
  sendWindowState: jest.fn(),
  sendFullScreenState: jest.fn(),
  windowModes: {
    restore: jest.fn(),
    applyPin: jest.fn(),
    applyLimits: jest.fn(),
    followWindow: jest.fn(),
    mode: () => 'app',
  } as unknown as TWindowModes,
  windowZoom: {
    restore: jest.fn(),
    apply: jest.fn(() => false),
  } as unknown as TWindowZoom,
  startsHidden: () => false,
  syncDatabasesOnStartup: () => Promise.resolve(),
  setUpAutoUpdates: () => Promise.resolve(),
  startMemoryProbe: jest.fn(),
  setUpMemoryTraceTrigger: jest.fn(),
});

/** The window built, with its first load still on its way. */
const open = (overrides: Partial<IMainWindowDeps> = {}) => {
  const done = createMainWindowFactory({ ...deps(), ...overrides })();
  const window = windows[windows.length - 1];
  return { window, done };
};

const say = (channel: string, sender: unknown, ...sent: unknown[]) =>
  ipcListeners.get(channel)?.forEach((listener) => listener({ sender }, sent));

/** The page's words as it comes up: on its way, drawn, whole. */
const comesUp = (window: IFakeWindow) => {
  say(WINDOW_COMING_CHANNEL, window.webContents);
  say(RENDERER_READY_EVENT, window.webContents);
  say(WINDOW_SETTLED_CHANNEL, window.webContents, []);
};

beforeEach(() => {
  mockCloak.mockReset();
  mockCloak.mockReturnValue(false);
  jest.useFakeTimers({ doNotFake: ['nextTick', 'queueMicrotask'] });
  windows.length = 0;
  ipcListeners.clear();
  saveWindowState.mockClear();
  jest.mocked(ipcMain.handle).mockClear();
  jest.mocked(ipcMain.removeHandler).mockClear();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('when the window appears', () => {
  // No developer tools at launch on any platform, in development either:
  // docked they set the page's width rather than the window (`devTools.ts`),
  // and Linux's switches wait for the page to reach the window's size.
  it.each(['linux', 'win32'] as const)(
    'opens no %s development inspector at launch',
    async (platform) => {
      const original = Object.getOwnPropertyDescriptor(process, 'platform');
      Object.defineProperty(process, 'platform', { value: platform });
      try {
        const done = createMainWindowFactory({ ...deps(), isDebug: true })();
        const window = windows[windows.length - 1];
        say(RENDERER_READY_EVENT, window.webContents);
        expect(window.webContents.openDevTools).not.toHaveBeenCalled();
        finishLoad();
        await done;
      } finally {
        if (original) {
          Object.defineProperty(process, 'platform', original);
        }
      }
    },
  );

  it('is not decided by ready-to-show, and no clock is started for it', () => {
    const { window } = open();
    expect(ipcMain.handle).toHaveBeenCalledWith(
      GROUP_MEDIA_WATCH,
      expect.any(Function),
    );
    window.emit('ready-to-show');
    expect(window.show).not.toHaveBeenCalled();
    expect(jest.getTimerCount()).toBe(0);
    // Nor by the page's first frame: the sound's state, the theme's pictures
    // and the scene arrive after it.
    say(WINDOW_COMING_CHANNEL, window.webContents);
    say(RENDERER_READY_EVENT, window.webContents);
    expect(window.show).not.toHaveBeenCalled();
    // The positive control: the page saying it is whole shows it.
    say(WINDOW_SETTLED_CHANNEL, window.webContents, []);
    expect(window.show).toHaveBeenCalledTimes(1);
  });

  // Ivan, 2026-12-27: "sale como una ventana en negro ... y luego se repinta".
  it('is not shown for a page that has finished loading with its app still on its way', async () => {
    const { window, done } = open();
    say(WINDOW_COMING_CHANNEL, window.webContents);
    finishLoad();
    await done;
    expect(window.show).not.toHaveBeenCalled();
    say(WINDOW_SETTLED_CHANNEL, window.webContents, []);
    expect(window.show).toHaveBeenCalledTimes(1);
  });

  it('is shown under the cloak until two frames are drawn at its size, however they end', async () => {
    const holds = () =>
      mockCloak.mock.calls.map(([, why, isOn]) => [why, isOn]);
    const endsIn = async (end: (window: IFakeWindow) => void) => {
      mockCloak.mockReset();
      mockCloak.mockImplementation((_window, _why, isOn) => isOn);
      const { window } = open();
      comesUp(window);
      expect(window.show).toHaveBeenCalledTimes(1);
      expect(holds()).toEqual([['launch', true]]);
      expect(mockCloak.mock.invocationCallOrder[0]).toBeLessThan(
        window.show.mock.invocationCallOrder[0],
      );
      end(window);
      await Promise.resolve().then(() => undefined);
      expect(holds()).toContainEqual(['launch', false]);
    };
    await endsIn(() => drawn.settle());
    await endsIn(() => drawn.fail());
    await endsIn((window) =>
      window.webContents.emit('render-process-gone', {}, {}),
    );
  });

  it('is never taken off the screen where it is in sight already', () => {
    mockCloak.mockImplementation((_window, _why, isOn) => isOn);
    const { window } = open();
    // Opened from the tray before its page was whole.
    window.visible = true;
    comesUp(window);
    expect(mockCloak).not.toHaveBeenCalled();
    // Nor a broken page's: it is shown as it is, at once.
    const broken = open().window;
    broken.webContents.emit('render-process-gone', {}, { reason: 'oom' });
    expect(broken.show).toHaveBeenCalledTimes(1);
    expect(mockCloak).not.toHaveBeenCalled();
  });

  it('says in the log when each part of the launch was done, once', () => {
    const info = jest.spyOn(log, 'info').mockImplementation(() => undefined);
    const said = () =>
      info.mock.calls
        .map(([line]) => String(line))
        .filter((line) => line.startsWith('Window painted'));
    // The faked clock has no origin; Electron's own does.
    const began = Date.now() - 300;
    Object.defineProperty(performance, 'timeOrigin', {
      configurable: true,
      value: began,
    });
    const { window } = open();
    const stages = {
      ran: began + 1400,
      loaded: began + 1500,
      painted: began + 2600,
    };
    // Another window's word is nobody's launch.
    say(RENDERER_READY_EVENT, {}, stages);
    expect(said()).toEqual([]);
    say(RENDERER_READY_EVENT, window.webContents, stages);
    say(RENDERER_READY_EVENT, window.webContents, stages);
    expect(said()).toEqual([
      expect.stringMatching(
        /^Window painted 2600 ms after FluidEQ began: page asked for at 3\d\d ms, its script run by 1400 ms, drawing from 1500 ms\.$/,
      ),
    ]);
    Reflect.deleteProperty(performance, 'timeOrigin');
    info.mockRestore();
  });

  it("takes the page's word from its own window only, and shows it once", () => {
    const { window } = open();
    say(WINDOW_SETTLED_CHANNEL, {}, []);
    expect(window.show).not.toHaveBeenCalled();
    comesUp(window);
    comesUp(window);
    expect(window.show).toHaveBeenCalledTimes(1);
  });

  it('shows a page that finished loading without ever saying its app was coming', async () => {
    const { window, done } = open();
    expect(window.show).not.toHaveBeenCalled();
    finishLoad();
    await done;
    expect(window.show).toHaveBeenCalledTimes(1);
    expect(jest.getTimerCount()).toBe(0);
  });

  it('shows the window as soon as its page fails, whichever way', () => {
    const failures: Array<(window: IFakeWindow) => void> = [
      (window) =>
        window.webContents.emit(
          'did-fail-load',
          {},
          -102,
          'refused',
          'x',
          true,
        ),
      (window) =>
        window.webContents.emit('render-process-gone', {}, { reason: 'oom' }),
      (window) =>
        window.webContents.emit('preload-error', {}, 'p', new Error('x')),
      (window) => window.emit('unresponsive'),
    ];
    failures.forEach((fail) => {
      const { window } = open();
      // A sub-frame failing is not the page failing.
      window.webContents.emit('did-fail-load', {}, -3, 'aborted', 'x', false);
      expect(window.show).not.toHaveBeenCalled();
      fail(window);
      expect(window.show).toHaveBeenCalledTimes(1);
    });
    expect(jest.getTimerCount()).toBe(0);
  });

  it('stops listening for the page once it has been shown', () => {
    const { window } = open();
    // The reveal's, and the one the window keeps for its life: a page let go
    // and woken draws itself again (`windowPage.ts`).
    expect(ipcListeners.get(RENDERER_READY_EVENT)?.size).toBe(2);
    comesUp(window);
    expect(ipcListeners.get(RENDERER_READY_EVENT)?.size).toBe(1);
    window.emit('closed');
    expect(ipcListeners.get(RENDERER_READY_EVENT)?.size).toBe(0);
  });
});

// What only draws lets go of what it draws with while the window is put away
// (`windowAway.ts`), so the page has to hear it: of a window in the tray from
// the start, and never of one that has only not been shown yet.
describe('what the page hears of the window being put away', () => {
  const heard = (window: IFakeWindow) =>
    window.webContents.send.mock.calls
      .filter(([channel]) => channel === WINDOW_PUT_AWAY_CHANNEL)
      .map(([, isPutAway]) => isPutAway as unknown);

  it('hears nothing as the window is first shown, then each time it goes and comes back', () => {
    const { window } = open();
    comesUp(window);
    expect(heard(window)).toEqual([]);

    window.minimized = true;
    window.emit('minimize');
    window.minimized = false;
    window.emit('restore');
    window.visible = false;
    window.emit('hide');
    window.visible = true;
    window.emit('show');
    expect(heard(window)).toEqual([true, false, true, false]);
  });

  it('hears that a window left in the tray is away, once its page has drawn', () => {
    const { window } = open({ startsHidden: () => true });
    // Not before: made unseen, every window would be away from its first line.
    window.emit('hide');
    expect(heard(window)).toEqual([]);

    comesUp(window);
    expect(window.show).not.toHaveBeenCalled();
    expect(heard(window)).toEqual([true]);
    // The tray opens it.
    window.visible = true;
    window.emit('show');
    expect(heard(window)).toEqual([true, false]);
  });
});

// A window put away with nothing to do lets its page go (`windowUnload.ts`,
// `windowPage.ts`): the window is where the two are told of each other.
describe('the page of a window put away', () => {
  const words = (window: IFakeWindow, channel: string) =>
    window.webContents.send.mock.calls.filter(([said]) => said === channel);

  it('says to who decides when the window goes, comes back and loses its page', () => {
    const windowUnload = {
      putAway: jest.fn(),
      pageLeft: jest.fn(),
      asked: () => 1,
    };
    const { window } = open({ windowUnload });
    comesUp(window);
    expect(windowUnload.putAway).not.toHaveBeenCalled();

    window.minimized = true;
    window.emit('minimize');
    window.minimized = false;
    window.emit('restore');
    expect(windowUnload.putAway.mock.calls).toEqual([[true], [false]]);

    // The page's own address kept in step is no page leaving; another
    // document is.
    window.webContents.emit('did-start-navigation', {}, 'x', true, true);
    expect(windowUnload.pageLeft).not.toHaveBeenCalled();
    window.webContents.emit('did-start-navigation', {}, 'x', false, true);
    expect(windowUnload.pageLeft).toHaveBeenCalledTimes(1);
  });

  it('puts the sleeper in the page’s place when it is let go, answers it, and loads the app as the window comes back', async () => {
    let page: IWindowPage | undefined;
    const pageAsleep = jest.fn();
    const { window } = open({
      setWindowPage: (next) => {
        page = next;
      },
      pageAsleep,
    });
    const { loadURL } = window.webContents;
    const taken = () => loadURL.mock.calls.map(([url]) => String(url));
    const microtasks = async () => {
      for (let turn = 0; turn < 8; turn += 1) {
        await Promise.resolve();
      }
    };
    comesUp(window);
    // Up, in front of its listener: asked to go, it stays.
    await page?.letGo();
    expect(loadURL).not.toHaveBeenCalled();

    window.visible = false;
    window.emit('hide');
    const going = page?.letGo();
    await microtasks();
    // Given its picture to keep (none could be taken here), and not taken
    // away before it has answered: another window's page answering is nobody's.
    expect(words(window, WINDOW_REST_KEEP_CHANNEL)).toEqual([
      [WINDOW_REST_KEEP_CHANNEL, ''],
    ]);
    say(WINDOW_REST_KEPT_CHANNEL, {}, true);
    await microtasks();
    expect(loadURL).not.toHaveBeenCalled();
    say(WINDOW_REST_KEPT_CHANNEL, window.webContents, true);
    await going;
    expect(taken().map(isSleeperPage)).toEqual([true]);

    // Another window's page asking is nobody's.
    say(WINDOW_REST_READY_CHANNEL, {});
    expect(words(window, WINDOW_REST_PICTURE_CHANNEL)).toEqual([]);
    say(WINDOW_REST_READY_CHANNEL, window.webContents);
    expect(words(window, WINDOW_REST_PICTURE_CHANNEL)).toEqual([
      [WINDOW_REST_PICTURE_CHANNEL, ''],
    ]);
    // Its picture in place, the sleeper is drawn, and whoever gives back
    // what the app was drawn with is told.
    say(WINDOW_REST_SHOWN_CHANNEL, {});
    expect(pageAsleep).not.toHaveBeenCalled();
    say(WINDOW_REST_SHOWN_CHANNEL, window.webContents);
    expect(pageAsleep).toHaveBeenCalledTimes(1);

    window.visible = true;
    window.emit('show');
    expect(taken().map(isSleeperPage)).toEqual([true, false]);
    // Not up on the word of whatever page still answers: the app's own
    // document has to be in, which the window itself says.
    comesUp(window);
    expect(page?.isAsleep()).toBe(true);
    window.webContents.emit('did-navigate', {}, taken()[1]);
    // Drawn again, it is up: the next time it can go as the first did.
    comesUp(window);
    expect(page?.isAsleep()).toBe(false);

    // Asleep again, and loaded by something that never asked the keeper (a
    // recovery): the window says where it is being taken, and the keeper
    // does not load the app a second time over it.
    window.minimized = true;
    window.emit('minimize');
    const again = page?.letGo();
    await microtasks();
    say(WINDOW_REST_KEPT_CHANNEL, window.webContents, true);
    await again;
    expect(taken().map(isSleeperPage)).toEqual([true, false, true]);
    // Minimised, as closed to the tray.
    say(WINDOW_REST_SHOWN_CHANNEL, window.webContents);
    expect(pageAsleep).toHaveBeenCalledTimes(2);
    // The address kept in step is no document on its way; another one is.
    window.webContents.emit('did-start-navigation', {}, taken()[1], true, true);
    page?.wake();
    expect(taken()).toHaveLength(4);
    window.webContents.emit('did-navigate', {}, taken()[1]);
    comesUp(window);
    window.visible = false;
    const third = page?.letGo();
    await microtasks();
    say(WINDOW_REST_KEPT_CHANNEL, window.webContents, true);
    await third;
    expect(taken()).toHaveLength(5);
    window.webContents.emit(
      'did-start-navigation',
      {},
      taken()[1],
      false,
      true,
    );
    page?.wake();
    expect(taken()).toHaveLength(5);
  });

  it('hands nobody a page once the window is closed', () => {
    const setWindowPage = jest.fn();
    const { window } = open({ setWindowPage });
    expect(setWindowPage).toHaveBeenCalledTimes(1);
    window.emit('closed');
    expect(setWindowPage).toHaveBeenLastCalledWith(undefined);
  });
});

// No developer tools at launch, in development either. They opened docked
// inside the window on every start, and docked they decide how wide the page
// is: a restart into the amp drew it 1920px wide in a 475px window (Ivan,
// 2026-10-25). The menu opens them in a window of their own
// (`devToolsMenu.test.ts`).
describe('a development launch', () => {
  it('shows the window without opening the developer tools', () => {
    const { window } = open({ isDebug: true });
    comesUp(window);
    // POSITIVE CONTROL: the window was revealed, which is where they opened.
    expect(window.show).toHaveBeenCalledTimes(1);
    expect(window.webContents.openDevTools).not.toHaveBeenCalled();
  });

  it('keeps a window that starts hidden free of them too', () => {
    const { window } = open({ isDebug: true, startsHidden: () => true });
    comesUp(window);
    // POSITIVE CONTROL: the reveal ran and kept the window hidden. What still
    // listens is the window's own ear for its page (`windowPage.ts`).
    expect(ipcListeners.get(RENDERER_READY_EVENT)?.size).toBe(1);
    expect(window.show).not.toHaveBeenCalled();
    expect(window.webContents.openDevTools).not.toHaveBeenCalled();
  });
});

// A page's own full screen never moves the window (Ivan, 2026-09-29: YouTube's
// full-screen press "cancels the action"). Electron takes the window full
// screen for a webview's HTML full screen by the EMBEDDER's setting, so the
// guest's own setting did nothing: the window went full screen by itself, and
// the app's full screen ended with YouTube's the moment the app took the
// player back out of it.
describe('a page going full screen', () => {
  it('leaves the window to the app, which asks for full screen itself', () => {
    const { window } = open();
    expect(window.options?.webPreferences).toMatchObject({
      disableHtmlFullscreenWindowResize: true,
    });
  });
});

// Chromium's own rule keeps a script's compiled code on its second run and
// reads it on the third, so each update opened slowly twice.
describe("the page's compiled scripts", () => {
  it('are kept from the first launch after an update', () => {
    const { window } = open();
    expect(window.options?.webPreferences).toMatchObject({
      v8CacheOptions: 'bypassHeatCheck',
    });
  });
});

// Without them each of a theme's drawing threads kept a minute of its litter:
// 652 MB as the compact player, against 399 (`main/pageMemory.ts`).
describe('the litter of the page and its threads', () => {
  it('has its limits, in one argument, as the browser reads them', () => {
    const { window } = open();
    expect(window.options?.webPreferences?.additionalArguments).toEqual([
      '--js-flags=--max-semi-space-size=2 --initial-old-space-size=8',
    ]);
  });
});

describe("the window's size and position", () => {
  it('saves the startup placement before any move or resize', () => {
    const { windowModes } = deps();
    open({ windowModes });
    expect(saveWindowState).toHaveBeenCalledTimes(1);
    expect(
      jest.mocked(windowModes.followWindow).mock.invocationCallOrder[0],
    ).toBeLessThan(saveWindowState.mock.invocationCallOrder[0]);
  });

  it('seeds a full-app placement even when the first window is the amp', () => {
    const { windowModes } = deps();
    open({ loadWindowState: () => ({ mode: 'player' }), windowModes });
    expect(windowModes.restore).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 'player',
        app: { x: 320, y: 90, width: 1280, height: 900, isMaximized: false },
      }),
    );
  });

  it('are asked for on every move and resize, with no timer in between', () => {
    const { window } = open();
    expect(saveWindowState).toHaveBeenCalledTimes(1);
    window.emit('resize');
    window.emit('resize');
    window.emit('move');
    window.emit('maximize');
    window.emit('unmaximize');
    expect(saveWindowState).toHaveBeenCalledTimes(6);
    expect(jest.getTimerCount()).toBe(0);
  });

  it('are written once more as the window closes', () => {
    const { window } = open();
    window.emit('close', { preventDefault: jest.fn() });
    expect(saveWindowState).toHaveBeenCalledTimes(2);
  });
});

describe('the main window closed to the tray', () => {
  const microtasks = async () => {
    for (let turn = 0; turn < 8; turn += 1) {
      await Promise.resolve();
    }
  };
  /** A picture asked of the window, answered by hand. */
  const picture = (window: IFakeWindow) => {
    let answer: () => void = () => undefined;
    window.webContents.capturePage.mockReturnValueOnce(
      new Promise((resolve) => {
        answer = () =>
          resolve({ isEmpty: () => true, toJPEG: () => Buffer.alloc(0) });
      }),
    );
    return { answer: () => answer() };
  };

  it('is hidden once its picture is in hand, and not in the turn it was asked for', async () => {
    const { window } = open();
    comesUp(window);
    const taking = picture(window);
    const press = { preventDefault: jest.fn() };
    window.emit('close', press);
    await microtasks();
    // Not closed, and not hidden yet: hidden now, the picture might never come.
    expect(press.preventDefault).toHaveBeenCalledTimes(1);
    expect(window.webContents.capturePage).toHaveBeenCalledTimes(1);
    expect(window.hide).not.toHaveBeenCalled();
    taking.answer();
    await microtasks();
    expect(window.hide).toHaveBeenCalledTimes(1);
  });

  it('is hidden at once by a second press, whatever the picture does', async () => {
    const { window } = open();
    comesUp(window);
    const taking = picture(window);
    window.emit('close', { preventDefault: jest.fn() });
    await microtasks();
    expect(window.hide).not.toHaveBeenCalled();
    window.emit('close', { preventDefault: jest.fn() });
    expect(window.hide).toHaveBeenCalledTimes(1);
    // Shown again since, a picture that comes at last hides nothing.
    taking.answer();
    await microtasks();
    expect(window.hide).toHaveBeenCalledTimes(1);
  });
});
