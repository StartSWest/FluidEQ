/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { existsSync } from 'fs';
import path from 'path';
import { BrowserWindow, ipcMain, screen, session } from 'electron';
import log from 'electron-log';
import {
  isTrayMenuAct,
  isTrayMenuCommand,
  isTrayMenuSize,
  isTrayMenuState,
  placeTrayMenu,
  readTrayMenuLook,
  TRAY_MENU_ASK,
  TRAY_MENU_COMMAND,
  TRAY_MENU_LOOK,
  TRAY_MENU_PAGE,
  TRAY_MENU_STATE,
  type ITrayMenuLook,
  type ITrayMenuModel,
  type ITrayMenuState,
  type TTrayMenuAct,
  type TTrayMenuCommand,
} from '../common/trayMenu';
import type { TWindowMode } from '../common/windowMode';
import { trayMenuModel, type ITrayMenuFacts } from './trayMenuModel';
import { sendToApp, wakeApp } from './windowPage';
import { holdWindowPage } from './windowUnload';

/**
 * The tray's menu as a window of FluidEQ's own (`common/trayMenu.ts` says
 * why and what crosses). This file is the window: made when the pointer
 * reaches the tray's icon, shown where a Windows menu would open, gone when
 * it loses the focus. Nothing of it runs while the pointer is elsewhere.
 *
 * It never waits on the app's window. What that window last said is kept
 * here and drawn at once; opening asks it to say it again, and the menu
 * redraws in place if the answer differs. With the app's window hung or
 * gone, the menu still opens with everything main can do by itself: open,
 * recover, update, quit.
 */

/** The presses main answers by itself. */
export type TTrayMenuOwnAct = Exclude<TTrayMenuAct, TTrayMenuCommand>;

export interface ITrayMenuDeps {
  getMainWindow: () => BrowserWindow | null;
  facts: () => ITrayMenuFacts;
  mode: () => TWindowMode;
  version: string;
  run: Record<TTrayMenuOwnAct, () => void>;
  /** Bring the app's window forward as the full app, for a page that needs it. */
  showApp: () => Promise<void>;
  /** The window could not be made: the tray falls back to Windows' own menu. */
  onFailed: () => void;
}

export interface ITrayMenu {
  /** The pointer reached the icon: have the window ready. */
  warm: () => void;
  /** The pointer left it: a window nobody opened goes. */
  cool: () => void;
  open: () => void;
  /**
   * Off the screen. A menu closes itself when it loses the focus; this is
   * for the click that must close it even if Windows never gave it the
   * focus to lose.
   */
  close: () => void;
  /** Something the menu shows changed. */
  refresh: () => void;
  dispose: () => void;
}

const PARTITION = 'fluideq-tray-menu';
let sessionReady = false;

/**
 * The menu's own session, for the game card's reason (`gameToast.ts`): the
 * app's window installs its content policy on the session it runs in, and
 * that policy refuses this page's one script. Nothing here may ask for
 * anything, so nothing is granted.
 */
const menuSession = (): Electron.Session => {
  const isolated = session.fromPartition(PARTITION);
  if (sessionReady) {
    return isolated;
  }
  sessionReady = true;
  isolated.setPermissionRequestHandler((_contents, _permission, answer) =>
    answer(false),
  );
  isolated.setPermissionCheckHandler(() => false);
  return isolated;
};

const assetPath = (name: string): string => {
  const packaged = path.join(process.resourcesPath ?? '', 'assets', name);
  return existsSync(packaged)
    ? packaged
    : path.join(__dirname, '../../assets', name);
};

/** The page's own width (`.menu` in `tray-menu.html`); its height is the page's to say. */
const WIDTH = 304;
/** Before the page has said its height: never seen, the window is not shown until it has. */
const HEIGHT = 320;
/** Behind the page while it loads its first frame: the app's first menu floor. */
const FLOOR = '#122b3b';
const HEX = /^#[0-9a-fA-F]{6}$/;

const NO_LOOK: ITrayMenuLook = { colours: {} };

/** The presses that leave the menu open: a switch, and the deck's keys. */
const STAYS_OPEN: readonly TTrayMenuAct[] = [
  'power',
  'autoNormalize',
  'previous',
  'toggle',
  'next',
];

/** The app's window, while it can answer. */
const answering = (
  window: BrowserWindow | null,
): Electron.WebContents | undefined => {
  if (!window || window.isDestroyed()) {
    return undefined;
  }
  const contents = window.webContents;
  return contents.isDestroyed() || contents.isCrashed() ? undefined : contents;
};

/**
 * What the app's window last said, kept from before there is a tray.
 *
 * The window says its look and its switches as it starts, and the tray is
 * made after the window: heard only once the menu existed, that first word
 * found no listener and was lost, and the first menu opened without its
 * switches and grew them a moment later. So the listening starts with the
 * app (`hearTrayMenuWindow`), and the menu reads what was heard.
 */
const said: { look: ITrayMenuLook; state: ITrayMenuState | undefined } = {
  look: NO_LOOK,
  state: undefined,
};
/** The menu, while there is one, told that something it shows changed. */
let onSaid: (() => void) | undefined;

/**
 * The window's colours as it last said them, for what main draws with no
 * window to ask: the card that says the on/off key was pressed.
 */
export const lastWindowColours = (): ITrayMenuLook['colours'] =>
  said.look.colours;

/**
 * The power switch moved from outside the window: main has its position, and
 * says it here itself. The window says it too, once it has heard, and one
 * whose page was let go hears nothing until it is wanted: a menu the system
 * draws (`linux/linuxTrayMenu.ts`) wakes no page by opening, and went on
 * showing the switch where it had been.
 */
export const sayTrayMenuPower = (isOn: boolean): void => {
  if (said.state && said.state.power.on !== isOn) {
    said.state = {
      ...said.state,
      power: { ...said.state.power, on: isOn },
    };
    onSaid?.();
  }
};

/**
 * Hears the app's window, from the app's start. Returns the way to stop.
 * Only that window's own page is believed, by its contents and its frame.
 */
export const hearTrayMenuWindow = (
  getMainWindow: () => BrowserWindow | null,
): (() => void) => {
  const fromApp = (event: Electron.IpcMainInvokeEvent): boolean => {
    const contents = answering(getMainWindow());
    return (
      contents !== undefined &&
      event.sender === contents &&
      event.senderFrame === contents.mainFrame
    );
  };
  ipcMain.handle(TRAY_MENU_LOOK, (event, value: unknown) => {
    const look = fromApp(event) ? readTrayMenuLook(value) : undefined;
    if (look) {
      said.look = look;
      onSaid?.();
    }
  });
  ipcMain.handle(TRAY_MENU_STATE, (event, value: unknown) => {
    if (fromApp(event) && isTrayMenuState(value)) {
      said.state = value;
      onSaid?.();
    }
  });
  return () => {
    ipcMain.removeHandler(TRAY_MENU_LOOK);
    ipcMain.removeHandler(TRAY_MENU_STATE);
  };
};

/**
 * The menu's rows as they stand now, for whichever menu shows them: the
 * window below, and the system's own menu where the system draws every
 * tray menu itself (`linux/linuxTrayMenu.ts`).
 */
export const trayMenuNow = (
  deps: Pick<ITrayMenuDeps, 'getMainWindow' | 'facts' | 'mode' | 'version'>,
): ITrayMenuModel =>
  trayMenuModel({
    facts: deps.facts(),
    mode: deps.mode(),
    version: deps.version,
    // What a window that can no longer answer said is not offered.
    state: answering(deps.getMainWindow()) ? said.state : undefined,
    look: said.look,
  });

/** What a press does, whichever menu it was pressed in. */
export const runTrayMenuAct = (
  deps: Pick<ITrayMenuDeps, 'getMainWindow' | 'run' | 'showApp'>,
  name: TTrayMenuAct,
) => {
  // Through `sendToApp`: pressed over a page that was let go, it waits for
  // the app to be up again and is done then (`windowPage.ts`).
  const toApp = (command: TTrayMenuCommand) => {
    const contents = answering(deps.getMainWindow());
    if (contents) {
      sendToApp(contents, TRAY_MENU_COMMAND, command);
    }
  };
  if (name === 'store' || name === 'help') {
    // A page of the full app: the window first, then the page.
    deps
      .showApp()
      .catch((error: unknown) =>
        log.warn('The tray menu could not bring the app forward', error),
      )
      .finally(() => toApp(name));
    return;
  }
  if (isTrayMenuCommand(name)) {
    toApp(name);
    return;
  }
  deps.run[name]();
};

/**
 * Told when the app's window says something the menu shows. One menu at a
 * time listens: there is one tray. Returns the way to stop.
 */
export const onTrayMenuSaid = (listener: () => void): (() => void) => {
  onSaid = listener;
  return () => {
    if (onSaid === listener) {
      onSaid = undefined;
    }
  };
};

export const createTrayMenu = (deps: ITrayMenuDeps): ITrayMenu => {
  let menu: BrowserWindow | undefined;
  let pageReady = false;
  /** `open` was asked and the window is not on screen yet. */
  let opening = false;
  /** Whether the pointer is over the tray's icon, as far as the tray says. */
  let pointerOnIcon = false;
  let anchor: Electron.Point | undefined;

  const appContents = () => answering(deps.getMainWindow());

  const model = (): ITrayMenuModel => trayMenuNow(deps);

  const draw = (isOpening: boolean) => {
    if (menu && !menu.isDestroyed() && pageReady) {
      menu.webContents.send(TRAY_MENU_PAGE.model, model(), isOpening);
    }
  };

  const discard = () => {
    const open = menu;
    menu = undefined;
    pageReady = false;
    opening = false;
    if (open && !open.isDestroyed()) {
      open.destroy();
    }
  };

  /**
   * Off the screen. Kept while the pointer is still on the icon, so the
   * next right-click (the usual way a menu is closed and opened again)
   * finds it made; otherwise gone, renderer and all.
   */
  const hide = () => {
    opening = false;
    // Closed, it shows nothing of the page and asks nothing of it.
    holdWindowPage('tray', false);
    if (!menu || menu.isDestroyed()) {
      return;
    }
    if (pointerOnIcon) {
      menu.hide();
    } else {
      discard();
    }
  };

  const act = (name: TTrayMenuAct) => {
    if (!STAYS_OPEN.includes(name)) {
      hide();
    }
    runTrayMenuAct(deps, name);
  };

  const place = (size: { width: number; height: number }) => {
    if (!menu || menu.isDestroyed() || !anchor) {
      return;
    }
    const area = screen.getDisplayNearestPoint(anchor).workArea;
    const at = placeTrayMenu(anchor, size, area);
    menu.setBounds({ ...at, width: size.width, height: size.height });
  };

  const create = (): BrowserWindow | undefined => {
    if (menu && !menu.isDestroyed()) {
      return menu;
    }
    try {
      const { base } = said.look.colours;
      const window = new BrowserWindow({
        width: WIDTH,
        height: HEIGHT,
        show: false,
        frame: false,
        resizable: false,
        movable: false,
        minimizable: false,
        maximizable: false,
        fullscreenable: false,
        skipTaskbar: true,
        alwaysOnTop: true,
        backgroundColor: base && HEX.test(base) ? base : FLOOR,
        webPreferences: {
          preload: assetPath('tray-menu-preload.js'),
          nodeIntegration: false,
          contextIsolation: true,
          sandbox: true,
          devTools: false,
          // Never the app's session: its policy refuses this page's script.
          session: menuSession(),
        },
      });
      menu = window;
      pageReady = false;
      // Over the taskbar, where a menu opened from it has to be.
      window.setAlwaysOnTop(true, 'pop-up-menu');

      // This window's own messages, heard on its own contents: nothing else
      // in the app can send them, and nothing is registered app-wide.
      const { ipc } = window.webContents;
      ipc.on(TRAY_MENU_PAGE.ready, () => {
        pageReady = true;
        draw(opening);
      });
      ipc.on(TRAY_MENU_PAGE.drawn, (_event, size: unknown) => {
        if (!isTrayMenuSize(size) || window.isDestroyed()) {
          return;
        }
        place(size);
        if (opening) {
          opening = false;
          window.show();
          window.focus();
        }
      });
      ipc.on(TRAY_MENU_PAGE.act, (_event, name: unknown) => {
        if (isTrayMenuAct(name)) {
          act(name);
        }
      });
      ipc.on(TRAY_MENU_PAGE.close, hide);

      // A menu closes when anything else is clicked.
      window.on('blur', hide);
      window.on('closed', () => {
        if (menu === window) {
          menu = undefined;
          pageReady = false;
        }
      });
      window.webContents.on('render-process-gone', () => {
        const wasOpening = opening;
        discard();
        if (wasOpening) {
          deps.onFailed();
        }
      });
      window.loadFile(assetPath('tray-menu.html')).catch((error: unknown) => {
        // Let go while it loaded (the pointer crossed the icon without
        // stopping): the load is cut short on purpose, and says so as an
        // error. Nothing failed.
        if (window.isDestroyed()) {
          return;
        }
        log.warn('The tray menu could not be drawn', error);
        const wasOpening = opening;
        discard();
        if (wasOpening) {
          deps.onFailed();
        }
      });
      return window;
    } catch (error) {
      log.warn('The tray menu could not be made', error);
      menu = undefined;
      return undefined;
    }
  };

  onSaid = () => draw(false);

  return {
    warm: () => {
      pointerOnIcon = true;
      create();
    },
    cool: () => {
      pointerOnIcon = false;
      if (menu && !menu.isDestroyed() && !menu.isVisible() && !opening) {
        discard();
      }
    },
    open: () => {
      anchor = screen.getCursorScreenPoint();
      const window = create();
      if (!window) {
        deps.onFailed();
        return;
      }
      opening = true;
      // What the menu shows is the page's to say, and what is pressed here
      // the page's to do: a page that was let go is woken as the menu opens
      // and kept while it is open. The menu is drawn at once all the same,
      // from what the page last said, and again as the page says it anew.
      holdWindowPage('tray', true);
      const contents = appContents();
      if (contents) {
        wakeApp(contents);
        // The colours may have moved since they were last said (a scene
        // tints the window with nothing here to hear it): asked again, never
        // waited on.
        sendToApp(contents, TRAY_MENU_ASK);
      }
      draw(true);
    },
    close: hide,
    refresh: () => draw(false),
    dispose: () => {
      onSaid = undefined;
      discard();
    },
  };
};
