/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The tray menu's window (`main/trayMenu.ts`), with Electron stood in for:
 * what it does between a right-click and a menu on screen, and what it does
 * with what the app's window says. No session ever runs the app, so the
 * order of these steps is held here.
 *
 * The first case is the bug found in the log of the first real start
 * (2026-12-13): the window says its switches as it loads, the tray is made
 * after it, and that first word met "No handler registered". The first menu
 * would have opened without its switches.
 */
import type { BrowserWindow } from 'electron';
import {
  TRAY_MENU_ASK,
  TRAY_MENU_COMMAND,
  TRAY_MENU_LOOK,
  TRAY_MENU_PAGE,
  TRAY_MENU_STATE,
  type ITrayMenuModel,
} from 'common/trayMenu';

type TListener = (...args: unknown[]) => void;

interface IFakeWindow {
  options: Record<string, unknown>;
  heard: Map<string, TListener>;
  pageHeard: Map<string, TListener>;
  sent: unknown[][];
  destroyed: boolean;
  visible: boolean;
  bounds?: Record<string, number>;
  show: jest.Mock;
  focus: jest.Mock;
  hide: jest.Mock;
}

const mockWindows: IFakeWindow[] = [];
let mockFailToMake = false;
const mockHandlers = new Map<string, TListener>();

jest.mock('fs', () => ({ existsSync: () => false }));
jest.mock('electron-log', () => ({ warn: jest.fn(), info: jest.fn() }));
jest.mock('electron', () => ({
  BrowserWindow: jest.fn().mockImplementation((options: object) => {
    if (mockFailToMake) {
      throw new Error('no window');
    }
    const made: IFakeWindow & Record<string, unknown> = {
      options: options as Record<string, unknown>,
      heard: new Map(),
      pageHeard: new Map(),
      sent: [],
      destroyed: false,
      visible: false,
      show: jest.fn(() => {
        made.visible = true;
      }),
      focus: jest.fn(),
      hide: jest.fn(() => {
        made.visible = false;
      }),
      isDestroyed: () => made.destroyed,
      isVisible: () => made.visible,
      destroy: () => {
        made.destroyed = true;
        made.visible = false;
      },
      setAlwaysOnTop: jest.fn(),
      setBounds: (bounds: Record<string, number>) => {
        made.bounds = bounds;
      },
      on: (name: string, listener: TListener) => {
        made.heard.set(name, listener);
      },
      loadFile: jest.fn(() => Promise.resolve()),
      webContents: {
        ipc: {
          on: (name: string, listener: TListener) => {
            made.pageHeard.set(name, listener);
          },
        },
        on: jest.fn(),
        send: (...args: unknown[]) => {
          made.sent.push(args);
        },
      },
    };
    mockWindows.push(made);
    return made;
  }),
  ipcMain: {
    handle: (name: string, listener: TListener) => {
      mockHandlers.set(name, listener);
    },
    removeHandler: (name: string) => {
      mockHandlers.delete(name);
    },
  },
  screen: {
    getCursorScreenPoint: () => ({ x: 2400, y: 1385 }),
    getDisplayNearestPoint: () => ({
      workArea: { x: 0, y: 0, width: 2560, height: 1392 },
    }),
  },
  session: {
    fromPartition: () => ({
      setPermissionRequestHandler: jest.fn(),
      setPermissionCheckHandler: jest.fn(),
    }),
  },
}));

/* eslint-disable global-require, @typescript-eslint/no-var-requires */
type TModule = typeof import('../../../main/trayMenu');

const appSent: unknown[][] = [];
const appFrame = {};
const appContents = {
  isDestroyed: () => false,
  isCrashed: () => false,
  mainFrame: appFrame,
  send: (...args: unknown[]) => {
    appSent.push(args);
  },
};
const appWindow = {
  isDestroyed: () => false,
  webContents: appContents,
} as unknown as BrowserWindow;
const fromApp = { sender: appContents, senderFrame: appFrame };

const run = {
  power: jest.fn(),
  open: jest.fn(),
  mode: jest.fn(),
  recover: jest.fn(),
  install: jest.fn(),
  check: jest.fn(),
  quit: jest.fn(),
};
const onFailed = jest.fn();

const load = () => {
  jest.resetModules();
  jest.clearAllMocks();
  mockWindows.length = 0;
  mockHandlers.clear();
  appSent.length = 0;
  mockFailToMake = false;
  const module = require('../../../main/trayMenu') as TModule;
  const make = () =>
    module.createTrayMenu({
      getMainWindow: () => appWindow,
      facts: () => ({
        locale: 'en',
        canInstall: false,
        canCheck: false,
        canRecover: true,
      }),
      mode: () => 'app',
      version: '2.7.0',
      run,
      showApp: jest.fn(async () => undefined),
      onFailed,
    });
  return { module, make };
};

const STATE = {
  power: { on: true, blocked: false },
  autoNormalize: { on: false, disabled: false },
  preset: 'Rock',
};

const lastModel = (window: IFakeWindow) => {
  const models = window.sent.filter(([name]) => name === TRAY_MENU_PAGE.model);
  const [, model, opening] = models[models.length - 1] ?? [];
  return {
    model: model as ITrayMenuModel | undefined,
    opening,
    count: models.length,
  };
};
const switches = (model: ITrayMenuModel | undefined) =>
  (model?.rows ?? []).flatMap((row) =>
    row.kind === 'switch' ? [row.act] : [],
  );

describe('what the app says before there is a tray', () => {
  it('is kept, so the first menu opens with its switches', () => {
    const { module, make } = load();
    module.hearTrayMenuWindow(() => appWindow);
    // The window loads and says its state; no menu exists yet.
    mockHandlers.get(TRAY_MENU_STATE)?.(fromApp, STATE);
    mockHandlers.get(TRAY_MENU_LOOK)?.(fromApp, {
      colours: { base: '#101820' },
    });

    const menu = make();
    menu.open();
    const [window] = mockWindows;
    window.pageHeard.get(TRAY_MENU_PAGE.ready)?.();
    const { model, opening } = lastModel(window);
    expect(opening).toBe(true);
    expect(switches(model)).toEqual(['power', 'autoNormalize']);
    expect(model?.status).toBe('Rock');
    expect(model?.look.colours.base).toBe('#101820');
    // Its first frame is the window's own floor, not the default one.
    expect(window.options.backgroundColor).toBe('#101820');
  });

  // The control: the same start with nothing heard has no switch to show.
  it('offers no switch while the window has said nothing', () => {
    const { module, make } = load();
    module.hearTrayMenuWindow(() => appWindow);
    const menu = make();
    menu.open();
    const [window] = mockWindows;
    window.pageHeard.get(TRAY_MENU_PAGE.ready)?.();
    expect(switches(lastModel(window).model)).toEqual([]);
  });

  // Linux's menu is the system's and wakes no page as it opens: a power
  // switch pressed with the page let go stood there as it had been.
  it('shows the power switch where main put it, with the window saying nothing', () => {
    const { module } = load();
    module.hearTrayMenuWindow(() => appWindow);
    const told = jest.fn();
    module.onTrayMenuSaid(told);
    // Nothing said yet: there is no switch to move.
    module.sayTrayMenuPower(false);
    expect(told).not.toHaveBeenCalled();
    mockHandlers.get(TRAY_MENU_STATE)?.(fromApp, STATE);
    told.mockClear();
    const isOn = () => {
      const row = module
        .trayMenuNow({
          getMainWindow: () => appWindow,
          facts: () => ({
            locale: 'en',
            canInstall: false,
            canCheck: false,
            canRecover: false,
          }),
          mode: () => 'app',
          version: '3.2.0',
        })
        .rows.find((each) => each.kind === 'switch' && each.act === 'power');
      return row?.kind === 'switch' ? row.on : undefined;
    };
    expect(isOn()).toBe(true);
    module.sayTrayMenuPower(false);
    expect(isOn()).toBe(false);
    expect(told).toHaveBeenCalledTimes(1);
    // Said again as it stands: the panel is handed no second menu.
    module.sayTrayMenuPower(false);
    expect(told).toHaveBeenCalledTimes(1);
  });

  it('believes only the app window itself', () => {
    const { module, make } = load();
    module.hearTrayMenuWindow(() => appWindow);
    mockHandlers.get(TRAY_MENU_STATE)?.(
      { sender: {}, senderFrame: appFrame },
      STATE,
    );
    mockHandlers.get(TRAY_MENU_STATE)?.(
      { sender: appContents, senderFrame: {} },
      STATE,
    );
    mockHandlers.get(TRAY_MENU_STATE)?.(fromApp, { power: 'on' });
    const menu = make();
    menu.open();
    mockWindows[0].pageHeard.get(TRAY_MENU_PAGE.ready)?.();
    expect(switches(lastModel(mockWindows[0]).model)).toEqual([]);
  });
});

describe('from a right-click to a menu on screen', () => {
  const opened = () => {
    const { module, make } = load();
    module.hearTrayMenuWindow(() => appWindow);
    mockHandlers.get(TRAY_MENU_STATE)?.(fromApp, STATE);
    const menu = make();
    menu.open();
    const [window] = mockWindows;
    window.pageHeard.get(TRAY_MENU_PAGE.ready)?.();
    return { menu, window };
  };

  it('asks the window to say itself again, and never waits for the answer', () => {
    const { window } = opened();
    expect(appSent).toContainEqual([TRAY_MENU_ASK]);
    // Drawn from what main already had, before any answer.
    expect(lastModel(window).count).toBe(1);
  });

  it('shows only once the page has said its size, where a Windows menu would open', () => {
    const { window } = opened();
    expect(window.show).not.toHaveBeenCalled();
    window.pageHeard.get(TRAY_MENU_PAGE.drawn)?.(
      {},
      { width: 304, height: 468 },
    );
    expect(window.bounds).toEqual({ x: 2096, y: 916, width: 304, height: 468 });
    expect(window.show).toHaveBeenCalledTimes(1);
    expect(window.focus).toHaveBeenCalledTimes(1);
    // A size that is no menu's places and shows nothing.
    window.pageHeard.get(TRAY_MENU_PAGE.drawn)?.({}, { width: 9, height: 9 });
    expect(window.bounds).toEqual({ x: 2096, y: 916, width: 304, height: 468 });
    expect(window.show).toHaveBeenCalledTimes(1);
  });

  it('redraws in place when the window answers, without opening again', () => {
    const { window } = opened();
    window.pageHeard.get(TRAY_MENU_PAGE.drawn)?.(
      {},
      { width: 304, height: 468 },
    );
    mockHandlers.get(TRAY_MENU_STATE)?.(fromApp, {
      ...STATE,
      power: { on: false, blocked: false },
    });
    const { model, opening, count } = lastModel(window);
    expect(count).toBe(2);
    expect(opening).toBe(false);
    expect(model?.isOn).toBe(false);
    expect(window.show).toHaveBeenCalledTimes(1);
  });

  it('goes when it loses the focus, renderer and all', () => {
    const { window } = opened();
    window.pageHeard.get(TRAY_MENU_PAGE.drawn)?.(
      {},
      { width: 304, height: 468 },
    );
    window.heard.get('blur')?.();
    expect(window.destroyed).toBe(true);
  });

  it('is kept, hidden, while the pointer is still on the icon, and goes when it leaves', () => {
    const { module, make } = load();
    module.hearTrayMenuWindow(() => appWindow);
    const menu = make();
    menu.warm();
    expect(mockWindows).toHaveLength(1);
    const [window] = mockWindows;
    window.pageHeard.get(TRAY_MENU_PAGE.ready)?.();
    menu.open();
    // The same window: made as the pointer arrived, not on the click.
    expect(mockWindows).toHaveLength(1);
    window.pageHeard.get(TRAY_MENU_PAGE.drawn)?.(
      {},
      { width: 304, height: 468 },
    );
    window.heard.get('blur')?.();
    expect(window.destroyed).toBe(false);
    expect(window.hide).toHaveBeenCalledTimes(1);
    menu.cool();
    expect(window.destroyed).toBe(true);
  });

  it('lets a window nobody opened go when the pointer leaves', () => {
    const { make } = load();
    const menu = make();
    menu.warm();
    menu.cool();
    expect(mockWindows[0].destroyed).toBe(true);
  });
});

describe('what is pressed in the menu', () => {
  const shown = () => {
    const { module, make } = load();
    module.hearTrayMenuWindow(() => appWindow);
    mockHandlers.get(TRAY_MENU_STATE)?.(fromApp, STATE);
    const menu = make();
    menu.open();
    const [window] = mockWindows;
    window.pageHeard.get(TRAY_MENU_PAGE.ready)?.();
    window.pageHeard.get(TRAY_MENU_PAGE.drawn)?.(
      {},
      { width: 304, height: 468 },
    );
    return window;
  };

  it('sends a switch to the app window and stays open', () => {
    const window = shown();
    window.pageHeard.get(TRAY_MENU_PAGE.act)?.({}, 'autoNormalize');
    expect(appSent).toContainEqual([TRAY_MENU_COMMAND, 'autoNormalize']);
    expect(window.destroyed).toBe(false);
    expect(window.visible).toBe(true);
  });

  it("presses main's own power switch, with nothing sent to the window, and stays open", () => {
    const window = shown();
    window.pageHeard.get(TRAY_MENU_PAGE.act)?.({}, 'power');
    expect(run.power).toHaveBeenCalledTimes(1);
    // The window is not asked to press it: it may not be there to answer.
    expect(
      appSent.filter(([channel]) => channel === TRAY_MENU_COMMAND),
    ).toEqual([]);
    expect(window.destroyed).toBe(false);
    expect(window.visible).toBe(true);
  });

  it("does main's own, and closes", () => {
    const window = shown();
    window.pageHeard.get(TRAY_MENU_PAGE.act)?.({}, 'quit');
    expect(run.quit).toHaveBeenCalledTimes(1);
    expect(window.destroyed).toBe(true);
  });

  it('ignores a press the menu has no name for', () => {
    const window = shown();
    window.pageHeard.get(TRAY_MENU_PAGE.act)?.({}, 'format-disk');
    expect(appSent.filter(([name]) => name === TRAY_MENU_COMMAND)).toEqual([]);
    Object.values(run).forEach((act) => expect(act).not.toHaveBeenCalled());
    expect(window.visible).toBe(true);
  });
});

describe('when the window cannot be made', () => {
  it("hands the click back, for Windows' own menu", () => {
    const { make } = load();
    mockFailToMake = true;
    make().open();
    expect(onFailed).toHaveBeenCalledTimes(1);
  });
});
