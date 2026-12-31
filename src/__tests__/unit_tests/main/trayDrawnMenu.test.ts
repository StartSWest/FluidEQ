/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The tray handing its right-click to the menu FluidEQ draws itself
 * (`main/trayMenu.ts`; Ivan, 2026-12-13: "make sure the context menu on
 * systray also gets the theme"). The menu's window is stood in for here:
 * what is under test is the tray's side of it. A Windows tray with a
 * context menu set never reports the click, so the hand-over is the menu
 * being taken off; and the tray is the one surface left when a window is
 * the problem, so Windows' own menu must still open when FluidEQ's cannot.
 */
import type { BrowserWindow } from 'electron';
import type { ITrayMenuModel, TTrayMenuAct } from 'common/trayMenu';
import type { ITrayMenuDeps } from 'main/trayMenu';

interface IMenuItem {
  label?: string;
  type?: string;
  checked?: boolean;
  click?: () => void;
}

type TListener = () => void;
const trayOf = () => {
  const heard = new Map<string, TListener>();
  return {
    heard,
    setImage: jest.fn(),
    setToolTip: jest.fn(),
    setContextMenu: jest.fn(),
    popUpContextMenu: jest.fn(),
    isDestroyed: jest.fn(() => false),
    destroy: jest.fn(),
    on: jest.fn((name: string, listener: TListener) => {
      heard.set(name, listener);
    }),
  };
};
let icon = trayOf();
let builtMenus: IMenuItem[][] = [];

const image = {
  isEmpty: () => false,
  resize: () => image,
  addRepresentation: jest.fn(),
  toPNG: () => Buffer.alloc(0),
  toDataURL: () => 'data:image/png;base64,MARK',
};

const quit = jest.fn();
jest.mock('fs', () => ({
  __esModule: true,
  default: { existsSync: () => true },
  existsSync: () => true,
}));
jest.mock('electron', () => ({
  app: { isPackaged: false, quit: () => quit() },
  nativeImage: {
    createFromPath: () => image,
    createFromBitmap: () => image,
  },
  Menu: {
    buildFromTemplate: (template: IMenuItem[]) => {
      builtMenus.push(template);
      return { template };
    },
  },
  Tray: jest.fn().mockImplementation(() => icon),
}));
jest.mock('electron-log', () => ({
  error: jest.fn(),
  warn: jest.fn(),
  info: jest.fn(),
}));

const menu = {
  warm: jest.fn(),
  cool: jest.fn(),
  open: jest.fn(),
  close: jest.fn(),
  refresh: jest.fn(),
  dispose: jest.fn(),
};
let handed: ITrayMenuDeps | undefined;
/** What the app's window has said, as the rows a menu shows. */
const rowsWith = (isOn: boolean): ITrayMenuModel => ({
  lang: 'en',
  product: 'FluidEQ',
  version: 'v2.7.0',
  status: '',
  isOn,
  look: { colours: {} },
  rows: [
    {
      kind: 'switch',
      act: 'power',
      label: isOn ? 'FluidEQ on' : 'FluidEQ off',
      icon: 'power',
      on: isOn,
      disabled: false,
    },
    { kind: 'rule' },
    { kind: 'action', act: 'quit', label: 'Quit FluidEQ', icon: 'quit' },
  ],
});
let rows = rowsWith(true);
let windowSaid: (() => void) | undefined;
const ran = jest.fn<void, [TTrayMenuAct]>();
jest.mock('main/trayMenu', () => ({
  createTrayMenu: (deps: ITrayMenuDeps) => {
    handed = deps;
    return menu;
  },
  trayMenuNow: () => rows,
  runTrayMenuAct: (_deps: unknown, act: TTrayMenuAct) => ran(act),
  onTrayMenuSaid: (listener: () => void) => {
    windowSaid = listener;
    return () => {
      windowSaid = undefined;
    };
  },
}));

/* eslint-disable global-require, @typescript-eslint/no-var-requires */
type TrayModule = typeof import('../../../main/tray');

const switchTo = jest.fn(async (_mode: string, open: () => void) => open());
let mode: 'app' | 'player' = 'app';
const deps = {
  getMainWindow: () => null as BrowserWindow | null,
  onInstallUpdate: jest.fn(),
  onCheckForUpdates: jest.fn(),
  onRecoverWindow: jest.fn(),
  drawnMenu: {
    power: jest.fn(),
    mode: () => mode,
    switchTo,
    version: '2.7.0',
  },
};

const platform = Object.getOwnPropertyDescriptor(process, 'platform');
const onPlatform = (name: NodeJS.Platform) =>
  Object.defineProperty(process, 'platform', { value: name });

const loadTray = (): TrayModule => {
  jest.resetModules();
  jest.clearAllMocks();
  icon = trayOf();
  builtMenus = [];
  handed = undefined;
  mode = 'app';
  rows = rowsWith(true);
  windowSaid = undefined;
  return require('../../../main/tray') as TrayModule;
};

afterEach(() => {
  if (platform) {
    Object.defineProperty(process, 'platform', platform);
  }
});

describe("the tray's menu, drawn by FluidEQ", () => {
  it('takes the right-click on Windows: no menu of Windows is set', () => {
    onPlatform('win32');
    const tray = loadTray();
    tray.setUpTray(deps);
    expect(handed).toBeDefined();
    expect(icon.setContextMenu).toHaveBeenCalledTimes(1);
    expect(icon.setContextMenu).toHaveBeenCalledWith(null);
    icon.heard.get('right-click')?.();
    expect(menu.open).toHaveBeenCalledTimes(1);
    // Made as the pointer arrives, let go when it leaves.
    icon.heard.get('mouse-enter')?.();
    icon.heard.get('mouse-leave')?.();
    expect(menu.warm).toHaveBeenCalledTimes(1);
    expect(menu.cool).toHaveBeenCalledTimes(1);
  });

  // The control for the test above: the same tray without what the drawn
  // menu needs, and on a system where Electron reports no right-click.
  // The menu's window is never made there; what Linux's panel is handed
  // instead is the test after this one.
  it("keeps the system's own menu without it, and off Windows", () => {
    onPlatform('win32');
    let tray = loadTray();
    tray.setUpTray({ ...deps, drawnMenu: undefined });
    expect(handed).toBeUndefined();
    expect(icon.setContextMenu).toHaveBeenCalledWith(
      expect.objectContaining({ template: expect.any(Array) }),
    );
    expect(icon.heard.has('right-click')).toBe(false);

    onPlatform('linux');
    tray = loadTray();
    tray.setUpTray(deps);
    expect(handed).toBeUndefined();
    expect(icon.setContextMenu).toHaveBeenCalledWith(
      expect.objectContaining({ template: expect.any(Array) }),
    );
  });

  // A Linux panel owns the click and draws the menu it was handed, so the
  // rows of FluidEQ's menu go to it as a list (`linux/linuxTrayMenu.ts`).
  // Before, Linux had Open and Quit.
  it("hands a Linux panel the rows of FluidEQ's own menu, and again only when they read differently", () => {
    onPlatform('linux');
    const tray = loadTray();
    tray.setUpTray(deps);
    const shown = () => builtMenus[builtMenus.length - 1];
    expect(shown().map((item) => item.label ?? item.type)).toEqual([
      'FluidEQ v2.7.0',
      'separator',
      'FluidEQ on',
      'separator',
      'Quit FluidEQ',
    ]);
    expect(shown()[2]).toMatchObject({ type: 'checkbox', checked: true });
    shown()[2].click?.();
    expect(ran).toHaveBeenCalledWith('power');

    // The window says the same again (its colours moved, say): the panel
    // keeps the menu it has.
    icon.setContextMenu.mockClear();
    windowSaid?.();
    expect(icon.setContextMenu).not.toHaveBeenCalled();

    // The switch moved: the panel is handed the menu as it reads now.
    rows = rowsWith(false);
    windowSaid?.();
    expect(icon.setContextMenu).toHaveBeenCalledTimes(1);
    expect(shown()[2]).toMatchObject({
      label: 'FluidEQ off',
      type: 'checkbox',
      checked: false,
    });

    // The window became the player: nothing was said, and the row that
    // switches must name the other one now. Handed again, and once.
    icon.setContextMenu.mockClear();
    rows = rowsWith(true);
    tray.setTrayWindowMode();
    expect(icon.setContextMenu).toHaveBeenCalledTimes(1);
    tray.setTrayWindowMode();
    expect(icon.setContextMenu).toHaveBeenCalledTimes(1);

    // Gone with the tray: a window that speaks afterwards reaches nothing.
    tray.destroyTray();
    expect(windowSaid).toBeUndefined();
  });

  it('is told to draw again when what it shows changes, never rebuilt as a Windows menu', () => {
    onPlatform('win32');
    const tray = loadTray();
    tray.setUpTray(deps);
    icon.setContextMenu.mockClear();
    menu.refresh.mockClear();
    tray.setTrayUpdatesEnabled(true, deps);
    tray.setTrayUpdateReady(true, deps);
    tray.setTrayLocale('en', deps);
    expect(menu.refresh).toHaveBeenCalledTimes(3);
    expect(icon.setContextMenu).not.toHaveBeenCalled();
  });

  it('says what this build can do, and wears the mark the tray wears', () => {
    onPlatform('win32');
    const tray = loadTray();
    tray.setUpTray(deps);
    expect(handed?.facts()).toMatchObject({
      locale: 'en',
      canInstall: false,
      canCheck: false,
      canRecover: true,
      mark: 'data:image/png;base64,MARK',
    });
    tray.setTrayUpdatesEnabled(true, deps);
    expect(handed?.facts()).toMatchObject({
      canInstall: false,
      canCheck: true,
    });
    tray.setTrayUpdateReady(true, deps);
    // One or the other, as in Windows' menu: a check would discard the
    // download that is ready.
    expect(handed?.facts()).toMatchObject({
      canInstall: true,
      canCheck: false,
    });
  });

  it("does what is pressed with the tray's own actions", () => {
    onPlatform('win32');
    const tray = loadTray();
    tray.setUpTray(deps);
    handed?.run.install();
    handed?.run.check();
    handed?.run.recover();
    expect(deps.onInstallUpdate).toHaveBeenCalledTimes(1);
    expect(deps.onCheckForUpdates).toHaveBeenCalledTimes(1);
    expect(deps.onRecoverWindow).toHaveBeenCalledTimes(1);

    handed?.run.mode();
    expect(switchTo).toHaveBeenLastCalledWith('player', expect.any(Function));
    mode = 'player';
    handed?.run.mode();
    expect(switchTo).toHaveBeenLastCalledWith('app', expect.any(Function));

    expect(tray.isAppQuitting()).toBe(false);
    handed?.run.quit();
    // Armed first: without it the window's close handler cancels the quit.
    expect(tray.isAppQuitting()).toBe(true);
    expect(quit).toHaveBeenCalledTimes(1);
  });

  it('brings the full app forward before a page of it is opened', async () => {
    onPlatform('win32');
    const tray = loadTray();
    tray.setUpTray(deps);
    await handed?.showApp();
    expect(switchTo).toHaveBeenLastCalledWith('app', expect.any(Function));
  });

  it("opens Windows' own menu when FluidEQ's cannot be made", () => {
    onPlatform('win32');
    const tray = loadTray();
    tray.setUpTray(deps);
    handed?.onFailed();
    expect(icon.popUpContextMenu).toHaveBeenCalledTimes(1);
    const labels = (builtMenus[builtMenus.length - 1] ?? []).map(
      (item) => item.label,
    );
    expect(labels).toEqual(
      expect.arrayContaining(['Open FluidEQ', 'Quit FluidEQ']),
    );
  });

  it('lets its window go with the tray', () => {
    onPlatform('win32');
    const tray = loadTray();
    tray.setUpTray(deps);
    tray.destroyTray();
    expect(menu.dispose).toHaveBeenCalledTimes(1);
    expect(icon.destroy).toHaveBeenCalledTimes(1);
  });
});
