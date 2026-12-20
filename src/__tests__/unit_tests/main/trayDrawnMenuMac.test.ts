/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The menu FluidEQ draws itself, from a Mac's menu bar icon (Ivan,
 * 2026-12-20: "fluideq now has a nice context menu in systray why you are
 * not bringing that from windows version"). The tray's side of it, as
 * `trayDrawnMenu.test.ts` holds Windows': on a Mac the icon is its menu, so
 * either click opens it, a click while it is up puts it away, and no click
 * brings the window forward by itself. Windows' own habits are the control.
 */
import type { BrowserWindow } from 'electron';
import type { ITrayMenuDeps } from 'main/trayMenu';

type TListener = () => void;
const trayOf = () => {
  const heard = new Map<string, TListener[]>();
  return {
    heard,
    setImage: jest.fn(),
    setToolTip: jest.fn(),
    setContextMenu: jest.fn(),
    popUpContextMenu: jest.fn(),
    isDestroyed: jest.fn(() => false),
    destroy: jest.fn(),
    on: jest.fn((name: string, listener: TListener) => {
      heard.set(name, [...(heard.get(name) ?? []), listener]);
    }),
  };
};
let icon = trayOf();
const press = (name: string) =>
  (icon.heard.get(name) ?? []).forEach((listener) => listener());

const image = {
  isEmpty: () => false,
  resize: () => image,
  addRepresentation: jest.fn(),
  toPNG: () => Buffer.alloc(0),
  toDataURL: () => 'data:image/png;base64,MARK',
};

jest.mock('fs', () => ({
  __esModule: true,
  default: { existsSync: () => true },
  existsSync: () => true,
}));
jest.mock('electron', () => ({
  app: { isPackaged: false, quit: jest.fn() },
  nativeImage: {
    createFromPath: () => image,
    createFromBitmap: () => image,
  },
  Menu: { buildFromTemplate: (template: unknown[]) => ({ template }) },
  Tray: jest.fn().mockImplementation(() => icon),
}));
jest.mock('electron-log', () => ({
  error: jest.fn(),
  warn: jest.fn(),
  info: jest.fn(),
}));

let mockIsUp = false;
const menu = {
  warm: jest.fn(),
  cool: jest.fn(),
  open: jest.fn(() => {
    mockIsUp = true;
  }),
  close: jest.fn(() => {
    mockIsUp = false;
  }),
  isOpen: jest.fn(() => mockIsUp),
  refresh: jest.fn(),
  dispose: jest.fn(),
};
let handed: ITrayMenuDeps | undefined;
jest.mock('main/trayMenu', () => ({
  createTrayMenu: (deps: ITrayMenuDeps) => {
    handed = deps;
    return menu;
  },
}));

/* eslint-disable global-require, @typescript-eslint/no-var-requires */
type TrayModule = typeof import('../../../main/tray');

const shown = jest.fn();
const appWindow = {
  isDestroyed: () => false,
  isMinimized: () => false,
  isVisible: () => true,
  show: shown,
  focus: shown,
  restore: shown,
} as unknown as BrowserWindow;
const deps = {
  getMainWindow: () => appWindow,
  onInstallUpdate: jest.fn(),
  onCheckForUpdates: jest.fn(),
  onRecoverWindow: jest.fn(),
  drawnMenu: {
    mode: () => 'app' as const,
    setMode: jest.fn(async () => undefined),
    version: '3.0.0',
  },
};

const platform = Object.getOwnPropertyDescriptor(process, 'platform');
const loadTrayOn = (name: NodeJS.Platform): TrayModule => {
  Object.defineProperty(process, 'platform', { value: name });
  jest.resetModules();
  jest.clearAllMocks();
  icon = trayOf();
  handed = undefined;
  mockIsUp = false;
  return require('../../../main/tray') as TrayModule;
};

afterEach(() => {
  if (platform) {
    Object.defineProperty(process, 'platform', platform);
  }
});

describe("the menu bar icon's menu on a Mac, drawn by FluidEQ", () => {
  it('opens on either click, with no menu of macOS set', () => {
    loadTrayOn('darwin').setUpTray(deps);
    expect(handed).toBeDefined();
    expect(icon.setContextMenu).toHaveBeenCalledTimes(1);
    expect(icon.setContextMenu).toHaveBeenCalledWith(null);
    press('click');
    expect(menu.open).toHaveBeenCalledTimes(1);
    menu.close();
    menu.open.mockClear();
    press('right-click');
    expect(menu.open).toHaveBeenCalledTimes(1);
  });

  it('is put away by a click on the icon while it is up', () => {
    loadTrayOn('darwin').setUpTray(deps);
    press('click');
    menu.close.mockClear();
    press('click');
    expect(menu.close).toHaveBeenCalledTimes(1);
    expect(menu.open).toHaveBeenCalledTimes(1);
  });

  it('leaves the window where it is: the click is the menu’s alone', () => {
    loadTrayOn('darwin').setUpTray(deps);
    press('click');
    press('double-click');
    expect(shown).not.toHaveBeenCalled();
    expect(icon.heard.has('double-click')).toBe(false);
  });

  // The control: Windows' icon opens the app on a click, and its menu on the
  // other button only.
  it('keeps Windows’ habits on Windows', () => {
    loadTrayOn('win32').setUpTray(deps);
    press('click');
    expect(menu.open).not.toHaveBeenCalled();
    expect(menu.close).toHaveBeenCalledTimes(1);
    expect(icon.heard.has('double-click')).toBe(true);
    press('right-click');
    expect(menu.open).toHaveBeenCalledTimes(1);
  });
});
