/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { BrowserWindow, session } from 'electron';
import { existsSync } from 'fs';
import path from 'path';
import log from 'electron-log';
import { parsePictures } from '../common/lookPack';
import { parseOrnaments, type IOrnament } from '../common/lookPackOrnaments';
import {
  OUTSIDE_SIDES,
  outsideOrnamentsCss,
  sideOf,
  stripBounds,
  type TOutsideSide,
} from './outsideOrnamentsCss';

/**
 * LIGHTS OUTSIDE THE WINDOW (Ivan, 2026-12-20: "if I want to put lights or
 * snow outside the windows themes should be able to do so"). Windows clips a
 * window to its own rectangle, so what stands outside is drawn by see-through
 * strips of the app's own, one along each side of the window that has
 * something on it, which belong to it: they lie over it and nothing else, go
 * down to the taskbar with it, and take no press, no focus and no place in
 * Alt+Tab.
 *
 * Strips and not one sheet round the window: a sheet would lay a second
 * full-size surface over the app for the screen to blend every frame.
 *
 * Only while the window stands free. Filling the screen it has no outside,
 * and the compact player is not the themed window.
 */

const PARTITION = 'fluideq-ornaments';
let sessionReady = false;

/** A session of its own, for the game card's reason (`gameToast.ts`). */
const stripSession = (): Electron.Session => {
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

const pagePath = (): string => {
  const name = 'outside-ornaments.html';
  const packaged = path.join(process.resourcesPath ?? '', 'assets', name);
  return existsSync(packaged)
    ? packaged
    : path.join(__dirname, '../../assets', name);
};

interface IStrip {
  window: BrowserWindow;
  /** Its page is there to be styled. */
  isReady: boolean;
  /** What it is drawn by now, and the key that takes it off. */
  css?: string;
  cssKey?: string;
}

export interface IOutsideOrnaments {
  /** What the worn theme hangs outside, as the page sent it. */
  wear: (said: unknown) => void;
}

export const createOutsideOrnaments = (
  getMainWindow: () => BrowserWindow | null,
  isApp: () => boolean,
): IOutsideOrnaments => {
  const strips = new Map<TOutsideSide, IStrip>();
  let ornaments: IOrnament[] = [];
  let pictures: Record<string, string> = {};
  let followed: BrowserWindow | undefined;

  const fold = (side: TOutsideSide) => {
    const strip = strips.get(side);
    strips.delete(side);
    if (strip && !strip.window.isDestroyed()) {
      strip.window.destroy();
    }
  };

  const standsFree = (main: BrowserWindow) =>
    isApp() &&
    main.isVisible() &&
    !main.isMinimized() &&
    !main.isMaximized() &&
    !main.isFullScreen();

  const paint = (strip: IStrip, side: TOutsideSide, zoom: number) => {
    const css = outsideOrnamentsCss(ornaments, pictures, side, zoom);
    if (!strip.isReady || strip.css === css) {
      return;
    }
    const last = strip.cssKey;
    // eslint-disable-next-line no-param-reassign -- the strip's own record of what it is drawn by
    strip.css = css;
    const { webContents } = strip.window;
    webContents
      .insertCSS(css)
      .then((key) => {
        // eslint-disable-next-line no-param-reassign -- as above
        strip.cssKey = key;
        return last === undefined
          ? undefined
          : webContents.removeInsertedCSS(last);
      })
      .catch((error: unknown) =>
        log.info('The ornaments outside the window could not be drawn', error),
      );
  };

  const unfold = (side: TOutsideSide, main: BrowserWindow): IStrip => {
    const window = new BrowserWindow({
      parent: main,
      frame: false,
      transparent: true,
      // No frame of Windows' own round a window that is mostly nothing.
      thickFrame: false,
      hasShadow: false,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      focusable: false,
      show: false,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
        devTools: false,
        session: stripSession(),
      },
    });
    window.setIgnoreMouseEvents(true);
    const strip: IStrip = { window, isReady: false };
    strips.set(side, strip);
    window.once('closed', () => {
      if (strips.get(side) === strip) {
        strips.delete(side);
      }
    });
    window
      .loadFile(pagePath())
      .then(() => {
        strip.isReady = true;
        return place();
      })
      .catch((error: unknown) => {
        // Folded while its page was still loading: nothing to draw on.
        if (!window.isDestroyed()) {
          log.info('The ornaments outside the window could not load', error);
        }
      });
    return strip;
  };

  /** Every strip to where the window is and what it wears, or gone. */
  function place() {
    const main = getMainWindow();
    const live = main && !main.isDestroyed() ? main : undefined;
    OUTSIDE_SIDES.forEach((side) => {
      if (!live || !ornaments.some((ornament) => sideOf(ornament) === side)) {
        fold(side);
        return;
      }
      // Made the first time it can be seen: a window that fills the screen
      // or waits in the tray pays for no page nobody sees.
      if (!standsFree(live)) {
        strips.get(side)?.window.hide();
        return;
      }
      const strip = strips.get(side) ?? unfold(side, live);
      const zoom = live.webContents.getZoomFactor();
      strip.window.setBounds(stripBounds(side, live.getBounds(), zoom));
      paint(strip, side, zoom);
      if (strip.isReady && !strip.window.isVisible()) {
        // Never `show`: that takes the focus off the app.
        strip.window.showInactive();
      }
    });
  }

  const follow = () => {
    const main = getMainWindow();
    if (!main || main === followed) {
      return;
    }
    followed = main;
    main.on('move', place);
    main.on('resize', place);
    main.on('show', place);
    main.on('hide', place);
    main.on('minimize', place);
    main.on('restore', place);
    main.on('maximize', place);
    main.on('unmaximize', place);
    main.on('enter-full-screen', place);
    main.on('leave-full-screen', place);
  };

  return {
    wear: (said) => {
      const asked = typeof said === 'object' && said !== null ? said : {};
      pictures = parsePictures(
        'pictures' in asked ? asked.pictures : undefined,
      );
      ornaments = (
        parseOrnaments(
          'ornaments' in asked ? asked.ornaments : undefined,
          pictures,
        ) ?? []
      ).filter((ornament) => sideOf(ornament) !== undefined);
      follow();
      place();
    },
  };
};
