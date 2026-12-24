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
import { createInsertedSheet, type IInsertedSheet } from './insertedSheet';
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
 * Only while the window stands free: filling the screen it has no outside.
 * The compact player wears none: whatever stood round it was wider than it
 * (Ivan, 2026-12-24: "I hate this tendency of having crown and footer
 * overwide").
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
  /** Whether it has something to show where the window is now. */
  isWanted: boolean;
  /** The pictures it shows and where. */
  sheet: IInsertedSheet;
}

/** What the strips have to know of the window they stand round. */
export interface IOutsideWindow {
  /** Whether it is the full app, and not the compact player. */
  isApp: () => boolean;
  /** Whether it is off the screen, in the middle of a switch between the two. */
  isAway: () => boolean;
}

export interface IOutsideOrnaments {
  /** What the worn theme hangs outside, as the page sent it. */
  wear: (said: unknown) => void;
  /** To where the window is now, for a change that moves nothing. */
  place: () => void;
}

export const createOutsideOrnaments = (
  getMainWindow: () => BrowserWindow | null,
  { isApp, isAway }: IOutsideWindow,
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
    !isAway() &&
    main.isVisible() &&
    !main.isMinimized() &&
    !main.isMaximized() &&
    !main.isFullScreen();

  /**
   * Shown once it is drawn by what it is wanted for: between two themes it
   * held the last one's pictures until its new sheet was in.
   */
  const show = (strip: IStrip) => {
    if (
      strip.isWanted &&
      strip.sheet.isDrawn() &&
      !strip.window.isDestroyed() &&
      !strip.window.isVisible()
    ) {
      // Never `show`: that takes the focus off the app.
      strip.window.showInactive();
    }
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
    const strip: IStrip = {
      window,
      isReady: false,
      isWanted: true,
      sheet: createInsertedSheet(window.webContents, () => show(strip)),
    };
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

  const isAnyOn = (side: TOutsideSide) =>
    ornaments.some((ornament) => sideOf(ornament) === side);

  /** Every strip to where the window is and what it wears, or gone. */
  function place() {
    const main = getMainWindow();
    const live = main && !main.isDestroyed() ? main : undefined;
    OUTSIDE_SIDES.forEach((side) => {
      if (!live || !isAnyOn(side)) {
        fold(side);
        return;
      }
      // Made the first time it can be seen: a window that fills the screen
      // or waits in the tray pays for no page nobody sees.
      if (!standsFree(live)) {
        const strip = strips.get(side);
        if (strip) {
          strip.isWanted = false;
          strip.window.hide();
        }
        return;
      }
      const strip = strips.get(side) ?? unfold(side, live);
      strip.isWanted = true;
      const zoom = live.webContents.getZoomFactor();
      strip.window.setBounds(stripBounds(side, live.getBounds(), zoom));
      if (strip.isReady) {
        strip.sheet.set(outsideOrnamentsCss(ornaments, pictures, side, zoom));
        show(strip);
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
      const asked: Record<string, unknown> =
        typeof said === 'object' && said !== null ? { ...said } : {};
      pictures = parsePictures(asked.pictures);
      ornaments = (parseOrnaments(asked.ornaments, pictures) ?? []).filter(
        (ornament) => sideOf(ornament) !== undefined,
      );
      follow();
      place();
    },
    place,
  };
};
