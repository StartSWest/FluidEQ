/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { screen, type BrowserWindow } from 'electron';
import type { TZoomKey } from '../common/readingZoom';
import { screenScaleFor, zoomLevelOf } from '../common/screenScale';
import type { TWindowMode } from '../common/windowMode';

/*
 * How far one press moves, and it is half a browser step.
 *
 * Chromium's own ramp is a factor of 1.2 per level, which is right for a page:
 * a browser zoom is usually reached for once, to make text readable, and the
 * next stop wants to be visibly different. This is an instrument panel, and the
 * thing people do with it is settle — find the size at which the graph and the
 * band row both fit the screen they have. A 20% jump steps straight over that
 * size, and the way back is another 20% jump to somewhere else.
 *
 * A half level puts a stop between each pair of browser sizes: about 9.5% a
 * press instead of 20%, twice as many stops across the same range. The range
 * itself is unchanged, so the smallest and largest the interface can get are
 * exactly what they were — this only adds places to stop on the way.
 *
 * Chromium takes a fractional level perfectly well; the integers are a
 * convention of the zoom menu, not a constraint of the API.
 */
const ZOOM_STEP = 0.5;
const ZOOM_MIN_LEVEL = -3;
const ZOOM_MAX_LEVEL = 4;

/** Two levels nobody could tell apart. */
const SAME = 0.001;

const held = (level: number) =>
  Math.min(ZOOM_MAX_LEVEL, Math.max(ZOOM_MIN_LEVEL, level));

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
 */
export const createWindowZoom = (mode: () => TWindowMode) => {
  /** The listener's own, in levels; unknown until it is first needed. */
  let own: number | undefined;

  const scaleOf = (win: BrowserWindow): number =>
    win.isDestroyed() || mode() === 'player'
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
    own ??= called < 0 ? 0 : held(now);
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

    /** The listener's own, as it was last written down. */
    restore: (saved: number | undefined) => {
      if (saved !== undefined && Number.isFinite(saved)) {
        own = held(saved);
      }
    },

    /** The listener's own, to write down. */
    own: () => own,

    /** A zoom key; whether it moved the window. */
    press: (win: BrowserWindow, key: TZoomKey): boolean => {
      if (key === 'reset') {
        own = 0;
      } else {
        own = held((own ?? 0) + (key === 'in' ? ZOOM_STEP : -ZOOM_STEP));
      }
      return apply(win);
    },
  };
};

export type TWindowZoom = ReturnType<typeof createWindowZoom>;
