/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  PLAYER_DEFAULT_HEIGHT,
  PLAYER_FOLD_HEIGHT,
  PLAYER_WIDTH,
  WINDOW_MIN_HEIGHT,
  WINDOW_MIN_WIDTH,
} from './constants';
import { screenScaleFor } from './screenScale';

/**
 * What the window is: the full app, or the player it turns into.
 *
 * A mode and not a width. The full app no longer squeezes down (it keeps a
 * floor, `appMinimumSize`), so the small FluidEQ is its own thing, entered by
 * the switch beside the window buttons and left by the same switch in the
 * player's own title strip.
 */
export type TWindowMode = 'app' | 'player';

/**
 * The page address's word for the mode: main opens a player window with it,
 * and the page keeps it in step after every switch, so the page can draw the
 * right mode on its first frame and again after a reload.
 */
export const WINDOW_MODE_PARAM = 'windowMode';

/**
 * The page's word for the player's height ceiling: `[cssHeight]` while
 * nothing in the player can grow, `[null]` otherwise.
 */
export const PLAYER_HEIGHT_LIMIT_CHANNEL = 'window-player-height-limit';

/**
 * The page's word for the width the amp's controls need to stand on one line:
 * `[cssWidth]`. The amp has one width, never under `PLAYER_WIDTH`, and it
 * rises to this where a row needs more — a long preset name, a long
 * language, a large zoom — because no row of controls is ever let break onto
 * a second line (Ivan, 2026-10-25: "they will just push the app min width so
 * they all fit on any res").
 */
export const PLAYER_WIDTH_NEED_CHANNEL = 'window-player-width-need';

/**
 * The page's word that the amp's height is being dragged by its TOP edge:
 * `[cssHeight]`, the window's foot staying where it is and its top following
 * the pointer (Ivan, 2026-10-25: "we need to be able to resize from the top
 * too"). The bottom edge's drag goes through `resizePlayerWindow`, which
 * keeps the top.
 */
export const PLAYER_RESIZE_TOP_CHANNEL = 'window-player-resize-top';

/**
 * The page's word that a switch between the app and the player is starting:
 * main takes the window off the screen, still drawing, for its length.
 */
export const WINDOW_HIDE_FOR_SWITCH_CHANNEL = 'window-hide-for-switch';

/**
 * The page's word that it has drawn the new mode at the window's new size:
 * main puts the window back on the screen.
 */
export const WINDOW_REVEAL_CHANNEL = 'window-reveal';

/**
 * Main's word that the other mode was asked for outside the page, in the
 * tray's menu: `[mode]`. The page switches as its own switch does
 * (`main/windowSwitch.ts`).
 */
export const WINDOW_SWITCH_CHANNEL = 'window-switch';

/**
 * Asked by the page with the player drawn and not yet shown: what the app it
 * was has let go of is collected (`main/pageSweep.ts`), and answered once it
 * is.
 */
export const WINDOW_SWEEP_CHANNEL = 'window-sweep';

/**
 * The page's word that somebody can see it, and its first frame is drawn: main
 * raises the page's process over the work of other programs for as long as it
 * is seen. Everything that moves is drawn there, and at normal priority a busy
 * computer stopped it for 240 ms at a time beside a video that played smoothly
 * (Ivan, 2026-12-24: "the video is smooth but the app is not"): a browser
 * raises what it draws with, and FluidEQ had left its own behind. Chromium
 * lowers it again by itself when nobody sees it.
 */
export const WINDOW_SEEN_CHANNEL = 'window-seen';

/**
 * Main's word that the listener has put the window away, or has it back:
 * `[isPutAway]`. Minimised, or closed to the tray; never a window another one
 * covers, which they are back at with one click and many times an hour. What
 * only draws lets go of what it draws with for as long as it is away
 * (`renderer/shell/windowAway.ts`): Chromium calls a covered window hidden
 * too, so the page cannot tell the two apart by itself.
 */
export const WINDOW_PUT_AWAY_CHANNEL = 'window-put-away';

/**
 * THE PAGE LET GO, AND HAD AGAIN (`main/windowPage.ts`, `main/sleeperPage.ts`,
 * `renderer/shell/restPicture.ts`). A window put away with nothing to do has
 * its page taken away and A SLEEPER put in its place: a page of a few lines
 * that shows the picture of where the window was left and holds nothing of
 * the app. Wanted again, the app's own address is loaded, and its page shows
 * that same picture from its first frame until the app has drawn itself, so
 * the window comes back as it was left and is alive a moment later.
 *
 * A PAGE OF ANOTHER ORIGIN, AND SO ANOTHER PROCESS. The sleeper used to be
 * the app's own document, loaded again with a word in its address that kept
 * it from starting. It weighed 97 MB for as long as it slept, against 16 for
 * an empty page: Chromium keeps a process for a site, and the one that had
 * held the whole app never gave back some 50 of them, with 30 more for
 * reading the app's script without running it (measured 2026-12-27, a real
 * Electron, the real card). For a page of no site at all Chromium starts a
 * process of its own and ends the app's: 17 MB, four seconds after.
 *
 * The picture travels in the page's own storage (`common/restPicture.ts`):
 * the page that is taken away keeps it, and the page loaded later, another
 * process altogether, shows it before the app's script has been read.
 */

/** The sleeper's word that it listens: `[]`. Main answers with the picture. */
export const WINDOW_REST_READY_CHANNEL = 'window-rest-ready';

/** Main's answer to a sleeper that is to go on sleeping: `[picture]`, a data URL or ''. */
export const WINDOW_REST_PICTURE_CHANNEL = 'window-rest-picture';

/** The sleeper's word that its picture is in place: `[]`. Main then has it drawn. */
export const WINDOW_REST_SHOWN_CHANNEL = 'window-rest-shown';

/** The sleeper's word that it was seen or touched before main knew: `[]`. */
export const WINDOW_WOKE_CHANNEL = 'window-woke';

/**
 * Main's word to the app's page, before it is taken away, to keep the
 * picture for the page that will be loaded in its place when the window is
 * wanted: `[picture]`, a data URL or '' for none.
 */
export const WINDOW_REST_KEEP_CHANNEL = 'window-rest-keep';

/** The app page's answer: `[isKept]`. Only then is it taken away. */
export const WINDOW_REST_KEPT_CHANNEL = 'window-rest-kept';

/**
 * The app page's word that the window is whole: `[arrivals]`. Everything in
 * it that arrives after the app is in place has arrived, and it has been
 * drawn so (`renderer/shell/appSettled.ts`). Said once by each page. A
 * window that came back unseen is shown on it (`main/windowReturn.ts`).
 */
export const WINDOW_SETTLED_CHANNEL = 'window-settled';

/**
 * The app page's word, as its script begins, that the app is on its way
 * (`renderer/index.tsx`): the window's first showing waits for it to be
 * whole. A page that has finished loading and never said this has a script
 * that broke, and there is nothing to wait for.
 */
export const WINDOW_COMING_CHANNEL = 'window-coming';

/**
 * What a page's arriving was made of: each part by name with when it was
 * there, in milliseconds from the page's own beginning, earliest first.
 */
export type TPageArrivals = [name: string, at: number][];

/** No page names more parts than this: the rest of a longer list is not read. */
const MOST_ARRIVALS = 32;

/** `said` as arrivals, with whatever in it is none left out. */
export const pageArrivalsOf = (said: unknown): TPageArrivals =>
  Array.isArray(said)
    ? said
        .slice(0, MOST_ARRIVALS)
        .filter(
          (part: unknown): part is [string, number] =>
            Array.isArray(part) &&
            part.length === 2 &&
            typeof part[0] === 'string' &&
            typeof part[1] === 'number' &&
            Number.isFinite(part[1]),
        )
    : [];

/**
 * The page's word for where a Mac's traffic lights belong:
 * `[left, centreY, stripBottom]` in CSS pixels, measured off the strip that
 * is on screen (`TrafficLightSlot`). Main turns it into the system's points
 * at the page's zoom.
 */
export const TRAFFIC_LIGHTS_CHANNEL = 'window-traffic-lights';

/**
 * A double-click on a part of the titlebar that is not a drag handle, on a
 * Mac: main does what the listener chose in System Settings for a
 * double-click on a title bar (`titlebarDoubleClickAction`).
 */
export const TITLEBAR_DOUBLE_CLICK_CHANNEL = 'window-titlebar-double-click';

/** What main tells the page about its window, pushed and asked for alike. */
export interface IWindowState {
  isMaximized: boolean;
  isFullScreen: boolean;
  /**
   * Full screen that the listener asked the system for rather than the page:
   * a Mac's green button or its View menu, a development build's F11. The
   * whole app goes full screen then, windowed layout and all, the way every
   * Mac app does — and the page must not read it as a full screen it asked
   * for and forgot, which it takes straight back out. Absent from a main
   * started before it was said.
   */
  isSystemFullScreen?: boolean;
  /**
   * A hand is on the app window's edge, sizing it: the page shows what it has
   * laid out scaled to the window until it is let go (`windowSizing.ts`).
   * Said on Windows alone, and never of the player, whose size is its own
   * rows'. Absent from a main started before it was said.
   */
  isBeingSized?: boolean;
  mode: TWindowMode;
  /** The player's Always on top, whichever mode the window is in. */
  isPinned: boolean;
  /**
   * Chromium's own zoom, as the menu's Ctrl+/- leaves it.
   *
   * The page draws the window's edge itself, at the radius Windows clips the
   * corner to — and that radius is in the system's pixels while everything in
   * the page is in the zoom's. Without this the edge is drawn a fifth too
   * large at 1.2 and its four corners fall outside the clip.
   */
  zoom: number;
  /**
   * The listener's own zoom, one of the four sizes the main menu's Look
   * column names (`windowZoomSteps.ts`), on top of what the screen calls
   * for. Absent from a main started before it was said.
   */
  zoomStep?: number;
  /**
   * The window's content in its own pixels, before the zoom: what the page's
   * viewport becomes once a change of size has reached it. The switch between
   * the app and the player waits for the two to agree before the page comes
   * back up (`setWindowMode`). Absent from a main started before it was said.
   */
  contentSize?: { width: number; height: number };
  /**
   * The window is put away (`WINDOW_PUT_AWAY_CHANNEL`), for a page that asks:
   * one that loads behind a window already in the tray was told nothing.
   * Absent from a main started before it was said.
   */
  isPutAway?: boolean;
}

export interface IRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ISize {
  width: number;
  height: number;
}

/**
 * The full app's floor on a screen with this work area: 1024×800
 * (`WINDOW_MIN_WIDTH`, `WINDOW_MIN_HEIGHT`), or the whole work area of a
 * smaller screen.
 *
 * Capped because a floor larger than the screen is a window that cannot be
 * put on it: a 1366×768 laptop at 150% scaling has a work area about 910 by
 * 480, and there the app is simply as large as the screen allows. On a screen
 * the app is drawn larger for (`screenScale.ts`) the floor grows with it, or
 * the smallest window would hold two thirds of what it holds elsewhere.
 */
export const appMinimumSize = (workArea: ISize): ISize => {
  const scale = Math.max(1, screenScaleFor(workArea.width, workArea.height));
  return {
    width: Math.min(Math.round(WINDOW_MIN_WIDTH * scale), workArea.width),
    height: Math.min(Math.round(WINDOW_MIN_HEIGHT * scale), workArea.height),
  };
};

/**
 * The player's floor, in window units: the amp's one width, and one line of
 * height — the player folded.
 *
 * The page lays the player out in CSS pixels and the window is sized in the
 * system's, and the two differ by the page's zoom (Ctrl +/−), so the floor is
 * the CSS figure scaled by it. The width is the ceiling too: the amp is one
 * column of one width (`PLAYER_WIDTH`).
 */
export const playerMinimumSize = (zoom: number): ISize => ({
  width: Math.round(PLAYER_WIDTH * zoom),
  height: Math.ceil(PLAYER_FOLD_HEIGHT * zoom),
});

/** The player's size the first time it opens. */
export const playerFirstSize = (zoom: number): ISize => ({
  width: Math.round(PLAYER_WIDTH * zoom),
  height: Math.round(PLAYER_DEFAULT_HEIGHT * zoom),
});

/**
 * A rectangle moved and, if it must be, shrunk so all of it is inside the
 * work area — a window put partly off screen is one whose buttons cannot be
 * reached.
 */
export const clampInto = (rect: IRect, area: IRect): IRect => {
  const width = Math.min(rect.width, area.width);
  const height = Math.min(rect.height, area.height);
  const x = Math.min(Math.max(rect.x, area.x), area.x + area.width - width);
  const y = Math.min(Math.max(rect.y, area.y), area.y + area.height - height);
  return { x, y, width, height };
};

/**
 * A window of this size in the middle of the screen it is on.
 *
 * Where the player opens the first time (Ivan, 2026-09-22: "just in the
 * center of the screen"). It used to open in the top-right corner the app's
 * switch was in, which kept the switch under the pointer and put the amp
 * against the edge of the screen; the middle is where a window somebody has
 * not placed yet belongs, and the tray's recovery puts it there too.
 */
export const centreIn = (size: ISize, area: IRect): IRect =>
  clampInto(
    {
      x: area.x + Math.round((area.width - size.width) / 2),
      y: area.y + Math.round((area.height - size.height) / 2),
      width: size.width,
      height: size.height,
    },
    area,
  );

/**
 * Where the full app goes when there is nowhere to go back to: the same
 * top-right corner the player had.
 *
 * The switch sits beside the window buttons at the top right of both the app
 * and the player, so anchoring that corner leaves the switch under the
 * pointer that pressed it, and a second press takes the window straight back.
 */
export const placeAtTopRight = (
  anchor: IRect,
  size: ISize,
  area: IRect,
): IRect =>
  clampInto(
    {
      x: anchor.x + anchor.width - size.width,
      y: anchor.y,
      width: size.width,
      height: size.height,
    },
    area,
  );

/** Only a rectangle with a finite position and a real size is one to reuse. */
export const isUsableRect = (rect: Partial<IRect> | undefined): rect is IRect =>
  rect !== undefined &&
  [rect.x, rect.y, rect.width, rect.height].every(
    (value) => typeof value === 'number' && Number.isFinite(value),
  ) &&
  (rect.width ?? 0) > 0 &&
  (rect.height ?? 0) > 0;

/**
 * How far inside its screen's work area a player has to stop, each way, to
 * be one somebody sized: a maximised window overhangs the work area by its
 * invisible resize border (8px a side on Windows), and pulled back inside
 * (`clampInto`) it is the work area exactly.
 */
const SCREEN_SLACK = 16;

/**
 * The rule the player's bounds are written down by, in the window-state
 * file beside them.
 *
 * Before 2026-09-28 the file took the window's bounds whenever it was saved
 * in player mode — the picture's full screen, a switch halfway through, and
 * a window the amp's own width floor had stretched to the width of the
 * screen while the picture was up — so a player remembered by that rule is
 * no size anybody chose, and every switch opened the amp that big (Ivan,
 * 2026-09-28: "it always starts in fullscreen … it needs to always start at
 * amp mini narrow view"). Those records are dropped once and the amp opens
 * at its own size; from then on it is remembered at the size the listener
 * leaves it.
 */
export const PLAYER_BOUNDS_RULE = 2;

/** The player's bounds from the window-state file, if this rule wrote them. */
export const rememberedPlayer = (saved: {
  player?: Partial<IRect>;
  playerRule?: unknown;
}): IRect | undefined =>
  saved.playerRule === PLAYER_BOUNDS_RULE && isUsableRect(saved.player)
    ? {
        x: saved.player.x,
        y: saved.player.y,
        width: saved.player.width,
        height: saved.player.height,
      }
    : undefined;

/**
 * Whether a remembered player is one to open again: a real rectangle, and
 * not the whole of its screen.
 *
 * Nobody sizes the amp to fill the screen both ways: a player that big is
 * the bounds of a full screen or of a maximised window that got written
 * down as the player's, which is how the amp came to open the size of the
 * screen (`PLAYER_BOUNDS_RULE`). The rule keeps them from being written; this
 * keeps one from being opened again if Windows ever finds a way round it.
 * Such a record is as good as none, and the amp opens at its first size.
 */
export const isPlayerRect = (
  rect: Partial<IRect> | undefined,
  workArea: ISize,
): rect is IRect =>
  isUsableRect(rect) &&
  !(
    rect.width >= workArea.width - SCREEN_SLACK &&
    rect.height >= workArea.height - SCREEN_SLACK
  );
