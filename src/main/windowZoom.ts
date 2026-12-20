/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { screen, type BrowserWindow } from 'electron';
import type { TZoomKey } from '../common/readingZoom';
import { screenScaleFor, zoomLevelOf } from '../common/screenScale';
import {
  DEFAULT_ZOOM_STEP,
  levelOfZoomStep,
  nearestZoomStep,
  zoomStepAfter,
  type TZoomStep,
} from '../common/windowZoomSteps';
import type { TWindowMode } from '../common/windowMode';

/** Two levels nobody could tell apart. */
const SAME = 0.001;

/**
 * The listener's own zoom is always one of the four named sizes (Ivan,
 * 2026-12-16: "never continuely zoom ... 75% 100% 125% 150%"; the sizes are
 * in `windowZoomSteps.ts`). It used to move in half levels of about 9.5%
 * between -3 and +4; a level kept from then lands on the nearest size.
 */
const stepLevel = (level: number) => levelOfZoomStep(nearestZoomStep(level));

/**
 * The window's zoom: what its screen calls for (`screenScale.ts`), and the
 * listener's own on top of it, Ctrl and +, − or 0.
 *
 * Two parts kept apart, because Chromium keeps one number, per site and on
 * disk: a window moved from a laptop to the monitor beside it, or opened
 * over a remote desktop from a smaller screen, changes the first and must
 * not touch the second. Ctrl 0 is the size the screen calls for.
 *
 * Only the full app is scaled to its screen. The Compact player has one
 * width of its own, the same on every screen.
 *
 * On a Mac the player follows its screen as well (Ivan, 2026-12-19: "make
 * the amp player more small zoom since it looks too big for this mac"). A
 * Mac's own screen is 1440 across, so the app there is drawn at 85% and the
 * player beside it was the one thing still at 100%. Its words go with it:
 * the page gives the type back only in the full app (`screenText.ts`), and
 * the player's width is its layout's at whatever zoom it is drawn at.
 */
export const createWindowZoom = (
  mode: () => TWindowMode,
  platform: NodeJS.Platform = process.platform,
) => {
  /** The listener's own, in levels; unknown until it is first needed. */
  let own: number | undefined;
  const isPlayerScaled = platform === 'darwin';

  const scaleOf = (win: BrowserWindow): number =>
    win.isDestroyed() || (mode() === 'player' && !isPlayerScaled)
      ? 1
      : screenScaleFor(screen.getDisplayMatching(win.getBounds()).bounds.width);

  /**
   * The window at the zoom it should have; whether that changed it.
   *
   * The first time, with nothing remembered of the listener's own - a
   * FluidEQ from before this one left a single number in Chromium's keeping -
   * that number is theirs where the screen asks for nothing. On a small
   * screen it is taken as what they did about this very thing, and dropped.
   */
  const apply = (win: BrowserWindow): boolean => {
    if (win.isDestroyed() || win.webContents.isDestroyed()) {
      return false;
    }
    const now = win.webContents.getZoomLevel();
    const called = zoomLevelOf(scaleOf(win));
    own ??= called < 0 ? 0 : stepLevel(now);
    const level = called + own;
    if (Math.abs(level - now) < SAME) {
      return false;
    }
    win.webContents.setZoomLevel(level);
    return true;
  };

  return {
    scaleOf,
    apply,

    /** The listener's own size, as the Look column shows it. */
    step: (): TZoomStep =>
      own === undefined ? DEFAULT_ZOOM_STEP : nearestZoomStep(own),

    /** One of the sizes, chosen in the Look column; whether it moved the window. */
    choose: (win: BrowserWindow, step: TZoomStep): boolean => {
      own = levelOfZoomStep(step);
      return apply(win);
    },

    /** The listener's own, as it was last written down. */
    restore: (saved: number | undefined) => {
      if (saved !== undefined && Number.isFinite(saved)) {
        own = stepLevel(saved);
      }
    },

    /** The listener's own, to write down. */
    own: () => own,

    /** A zoom key; whether it moved the window. */
    press: (win: BrowserWindow, key: TZoomKey): boolean => {
      const from = own === undefined ? DEFAULT_ZOOM_STEP : nearestZoomStep(own);
      own = levelOfZoomStep(zoomStepAfter(from, key));
      return apply(win);
    },
  };
};

export type TWindowZoom = ReturnType<typeof createWindowZoom>;
