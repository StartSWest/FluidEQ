/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The menu FluidEQ draws itself, as a Mac makes its window: a panel, over a
 * fullscreen app too, and FluidEQ still an app with a Dock icon. An ordinary
 * window asked to show over fullscreen apps takes the Dock icon away for
 * good (`gameToast.ts` found that out), and one shown and focused brings the
 * whole app forward. Windows' window, the control, is made as it always was.
 */
import type { BrowserWindow } from 'electron';
import { TRAY_MENU_PAGE } from 'common/trayMenu';

type TListener = (...args: unknown[]) => void;

interface IFakeWindow {
  options: Record<string, unknown>;
  pageHeard: Map<string, TListener>;
  visible: boolean;
  bounds?: Record<string, number>;
  setVisibleOnAllWorkspaces: jest.Mock;
}
const mockWindows: IFakeWindow[] = [];
/** A Mac's menu bar icon: top right, in the bar above the working area. */
const mockPointer = { x: 1300, y: 12 };

jest.mock('fs', () => ({ existsSync: () => false }));
jest.mock('electron-log', () => ({ warn: jest.fn(), info: jest.fn() }));
jest.mock('electron', () => ({
  BrowserWindow: jest.fn().mockImplementation((options: object) => {
    const made: IFakeWindow & Record<string, unknown> = {
      options: options as Record<string, unknown>,
      pageHeard: new Map(),
      visible: false,
      show: () => {
        made.visible = true;
      },
      focus: jest.fn(),
      hide: () => {
        made.visible = false;
      },
      isDestroyed: () => false,
      isVisible: () => made.visible,
      destroy: () => {
        made.visible = false;
      },
      setAlwaysOnTop: jest.fn(),
      setVisibleOnAllWorkspaces: jest.fn(),
      setBounds: (bounds: Record<string, number>) => {
        made.bounds = bounds;
      },
      on: jest.fn(),
      loadFile: jest.fn(() => Promise.resolve()),
      webContents: {
        ipc: {
          on: (name: string, listener: TListener) => {
            made.pageHeard.set(name, listener);
          },
        },
        on: jest.fn(),
        send: jest.fn(),
      },
    };
    mockWindows.push(made);
    return made;
  }),
  ipcMain: { handle: jest.fn(), removeHandler: jest.fn() },
  screen: {
    getCursorScreenPoint: () => mockPointer,
    getDisplayNearestPoint: () => ({
      workArea: { x: 0, y: 25, width: 1440, height: 875 },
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

const platform = Object.getOwnPropertyDescriptor(process, 'platform');
const menuOn = (name: NodeJS.Platform) => {
  Object.defineProperty(process, 'platform', { value: name });
  jest.resetModules();
  mockWindows.length = 0;
  const { createTrayMenu } = require('../../../main/trayMenu') as TModule;
  return createTrayMenu({
    getMainWindow: () => null as BrowserWindow | null,
    facts: () => ({
      locale: 'en',
      canInstall: false,
      canCheck: false,
      canRecover: true,
    }),
    mode: () => 'app',
    version: '3.0.0',
    run: {
      open: jest.fn(),
      mode: jest.fn(),
      recover: jest.fn(),
      install: jest.fn(),
      check: jest.fn(),
      quit: jest.fn(),
    },
    showApp: jest.fn(async () => undefined),
    onFailed: jest.fn(),
  });
};

afterEach(() => {
  if (platform) {
    Object.defineProperty(process, 'platform', platform);
  }
});

describe('the drawn menu’s window on a Mac', () => {
  it('is a panel, over fullscreen apps, that leaves FluidEQ its Dock icon', () => {
    menuOn('darwin').open();
    const [window] = mockWindows;
    expect(window.options.type).toBe('panel');
    expect(window.setVisibleOnAllWorkspaces).toHaveBeenCalledWith(true, {
      visibleOnFullScreen: true,
      skipTransformProcessType: true,
    });
  });

  it('hangs under the menu bar, inside the screen, and says while it is up', () => {
    const menu = menuOn('darwin');
    expect(menu.isOpen()).toBe(false);
    menu.open();
    // On its way: a click on the icon now closes it rather than open another.
    expect(menu.isOpen()).toBe(true);
    const [window] = mockWindows;
    window.pageHeard.get(TRAY_MENU_PAGE.ready)?.();
    window.pageHeard.get(TRAY_MENU_PAGE.drawn)?.(
      {},
      { width: 304, height: 420 },
    );
    expect(window.visible).toBe(true);
    // Its right edge on the pointer, its top just under the bar.
    expect(window.bounds).toEqual({ x: 996, y: 33, width: 304, height: 420 });
    menu.close();
    expect(menu.isOpen()).toBe(false);
  });

  // The control: Windows' menu is the window it always was.
  it('is an ordinary window on Windows, asked for nothing more', () => {
    menuOn('win32').open();
    const [window] = mockWindows;
    expect(window.options.type).toBeUndefined();
    expect(window.setVisibleOnAllWorkspaces).not.toHaveBeenCalled();
  });
});
