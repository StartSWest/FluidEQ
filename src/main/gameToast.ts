/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The card that says a game loaded a sound, on the desktop.
 *
 * It cannot live inside FluidEQ's window: at the moment it has something to
 * say, that window is behind a game or minimised to the taskbar. So it is a
 * window of its own — frameless, transparent, always on top, and one nothing
 * can click, because a card that swallowed a shot in a match would be worse
 * than no card at all.
 *
 * It appears on the screen FluidEQ's own window is on (Ivan, 2026-09-24:
 * "open it always where the app is at that moment"). It used to follow the
 * game, read from the rectangle the watcher reports, and some cards landed
 * on another screen: that rectangle is in real pixels and the displays are
 * laid out in scaled ones, so on screens of different scales the point fell
 * on the wrong one — and a card for a game that had just closed was placed
 * by whatever program Windows put in front next. The game's rectangle is
 * still the answer when there is no window to ask, converted first. It never
 * takes focus, and it closes itself: the page drains a line and calls
 * `window.close()`, so nothing here counts time.
 */

import { BrowserWindow, screen, session } from 'electron';
import { existsSync } from 'fs';
import path from 'path';
import log from 'electron-log';

const PARTITION = 'fluideq-game-card';
let sessionReady = false;

/**
 * The card's own session, and the reason it needs one.
 *
 * FluidEQ's window installs its Content-Security-Policy on the session it
 * runs in (`mainWindow.ts`), which is the default one — so a window opened
 * here with no session of its own was handed the app's policy as well as the
 * page's. Both then have to allow a thing, and the app's `script-src 'self'`
 * refuses an inline script whatever the page says about itself: the card drew
 * its icon, its rule and its brand mark and said nothing at all, and — the
 * listener that closes it living in that same script — never closed either,
 * so an invisible always-on-top window was left behind by every game.
 *
 * On its own session the only policy is the one the page declares, which is
 * `default-src 'none'` plus the hash of that one script. Nothing here may
 * ask for a camera, a microphone or a place on the disk, so nothing is
 * granted.
 */
const cardSession = (): Electron.Session => {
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

export interface IGameToast {
  /** The switch status, already in the listener's language. */
  what: string;
  /** "for Overwatch", the same. */
  game: string;
  /** The profile/copy that actually loaded, on its own line. */
  profile?: string;
  icon?: string;
  /** The game window's place, `x,y,w,h` in real pixels, where it said. */
  rect?: string;
  /**
   * The window's own colours, by the names the page keeps them under.
   *
   * The card is a file on disk with none of the app's stylesheets behind it,
   * so it cannot read a theme — and it wore one theme's cyan on one theme's
   * navy whatever the window looked like. The window computes these at the
   * moment it asks for a card, which is the only reading that includes both
   * the theme the listener picked and the accent a scene is tinting the
   * whole window with.
   */
  colors?: Record<string, string>;
}

/** The five the page declares, and nothing else is passed on. */
const COLOUR_NAMES = ['accent', 'panel', 'base', 'text', 'muted'];

/**
 * Plainly a colour, or it does not travel.
 *
 * These end up in a stylesheet at the other end. CSS cannot be broken out of
 * through a custom property — a value that does not parse makes its own
 * declaration invalid and nothing more — but a value nobody checked has no
 * business being written into the address of a window either.
 */
const isColour = (value: string): boolean =>
  /^(#[0-9a-fA-F]{3,8}|rgba?\([\d\s.,%/]+\))$/.test(value);

// The name has two lines beside the icon and brand; status and game have
// their own rows. Keep all three visible when a translated name wraps.
const WIDTH = 520;
const HEIGHT = 128;
const MARGIN = 26;

const pagePath = (): string => {
  const packaged = path.join(
    process.resourcesPath ?? '',
    'assets',
    'game-toast.html',
  );
  return existsSync(packaged)
    ? packaged
    : path.join(__dirname, '../../assets/game-toast.html');
};

/**
 * The middle of the game's window, or the pointer, as a point on the desk.
 *
 * The watcher reports real pixels and Electron lays its displays out in
 * scaled ones; with two screens at different scales the raw point belongs
 * to neither, so it is converted before anything is asked of it.
 */
const pointOf = (rect: string | undefined): Electron.Point => {
  const parts = (rect ?? '').split(',').map((one) => Number(one));
  if (parts.length === 4 && parts.every((one) => Number.isFinite(one))) {
    const [x, y, width, height] = parts;
    // A fullscreen game's rectangle is its whole screen; a windowed one's is
    // where it sits. The centre is inside either.
    if (width > 0 && height > 0) {
      const middle = {
        x: Math.round(x + width / 2),
        y: Math.round(y + height / 2),
      };
      return screen.screenToDipPoint ? screen.screenToDipPoint(middle) : middle;
    }
  }
  return screen.getCursorScreenPoint();
};

/**
 * The screen the card belongs on: FluidEQ's own window's, whatever it is
 * doing. Minimised, its bounds are Windows' parking place off every screen,
 * so the size it will come back at is what says where it lives.
 */
const displayFor = (
  app: BrowserWindow | null,
  rect: string | undefined,
): Electron.Display => {
  if (app && !app.isDestroyed()) {
    return screen.getDisplayMatching(
      app.isMinimized() ? app.getNormalBounds() : app.getBounds(),
    );
  }
  return screen.getDisplayNearestPoint(pointOf(rect));
};

export interface IGameToasts {
  show: (toast: IGameToast) => void;
  close: () => void;
}

export const createGameToasts = (
  appWindow: () => BrowserWindow | null = () => null,
): IGameToasts => {
  let card: BrowserWindow | undefined;

  const close = () => {
    const open = card;
    card = undefined;
    if (open && !open.isDestroyed()) {
      open.close();
    }
  };

  const show = (toast: IGameToast) => {
    // One at a time: a second game inside five seconds replaces the first
    // rather than stacking cards over somebody's aim.
    close();
    try {
      const display = displayFor(appWindow(), toast.rect);
      const area = display.workArea;
      const window = new BrowserWindow({
        width: WIDTH,
        height: HEIGHT,
        x: area.x + area.width - WIDTH - MARGIN,
        y: area.y + area.height - HEIGHT - MARGIN,
        frame: false,
        transparent: true,
        resizable: false,
        movable: false,
        minimizable: false,
        maximizable: false,
        fullscreenable: false,
        skipTaskbar: true,
        focusable: false,
        show: false,
        // A panel on a Mac, for the line that puts it over a fullscreen game
        // below: asked of an ordinary window, macOS grants that by making
        // the whole app one that has no Dock icon, and it stays that way.
        // After the first game's card FluidEQ was in the menu bar alone, and
        // Tint app icon had no icon to tint (Ivan, 2026-12-20: "the app
        // disappeared from the taskbar and is only on the systray"). A panel
        // floats over fullscreen apps as it is. Measured on macOS 26 with
        // Electron 43: the app's kind goes Foreground to UIElement the old
        // way, and stays Foreground this way.
        ...(process.platform === 'darwin' ? { type: 'panel' as const } : {}),
        hasShadow: false,
        alwaysOnTop: true,
        acceptFirstMouse: false,
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true,
          sandbox: true,
          devTools: false,
          // Never the app's session: its policy refuses this page's script.
          session: cardSession(),
        },
      });
      card = window;
      // Over a fullscreen game, and clickable through: the pointer belongs to
      // whoever is playing.
      window.setAlwaysOnTop(true, 'screen-saver');
      window.setVisibleOnAllWorkspaces(true, {
        visibleOnFullScreen: true,
        // Read on a Mac only: leave the app the kind of app it is.
        skipTransformProcessType: true,
      });
      window.setIgnoreMouseEvents(true, { forward: true });
      window.once('ready-to-show', () => {
        if (!window.isDestroyed()) {
          // Never `show`: that takes the focus off the game.
          window.showInactive();
        }
      });
      window.on('closed', () => {
        if (card === window) {
          card = undefined;
        }
      });
      const said = new URLSearchParams({
        what: toast.what,
        game: toast.game,
        ...(toast.profile ? { profile: toast.profile } : {}),
        ...(toast.icon ? { icon: toast.icon } : {}),
      });
      COLOUR_NAMES.forEach((name) => {
        const value = toast.colors?.[name];
        if (typeof value === 'string' && isColour(value.trim())) {
          said.set(name, value.trim());
        }
      });
      window
        .loadFile(pagePath(), { search: said.toString() })
        .catch((error: unknown) =>
          log.info('The game card could not be drawn', error),
        );
    } catch (error) {
      log.info('The game card could not be shown', error);
      card = undefined;
    }
  };

  return { show, close };
};
