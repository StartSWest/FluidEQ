/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TPageArrivals } from '../common/windowMode';

/**
 * A WINDOW COMES BACK UNSEEN, AND IS SHOWN WHOLE. A window whose page was let
 * go (`windowPage.ts`) is loaded anew when it is wanted, and for a second
 * its listener watched it arrive: a still picture, a jump, then the sound's
 * state, the theme, the scene filling in. "I want it to restore back nicely
 * directly to the app moving, so we hide until fully loaded" (Ivan,
 * 2026-12-27). So it is cloaked as it is opened, and uncloaked when its page
 * says it is whole (`renderer/shell/appSettled.ts`).
 *
 * CLOAKED, NOT MADE TRANSPARENT, AND ONLY FROM THE MOMENT IT IS OPENED. Under
 * the desktop composer's cloak a window is composed and drawn as ever and
 * nobody sees it: its page calls itself visible and draws at full rate,
 * restored from a minimise too (241 to 245 frames a second, measured in
 * Electron 43.9.2 with Chromium's own reading of covered windows on). A
 * window made transparent does the same and stays a layered window for good,
 * under a backdrop that is not meant for one. And the cloak is never on
 * while the window sits minimised, where it is said to take it out of
 * Alt-Tab: it is put on in the moment Windows asks the window to open
 * (`WM_QUERYOPEN`, which a minimised window hears before anything of it is
 * shown, from the taskbar's click and from `restore()` alike), or by us
 * before we show one that was in the tray (`aboutToOpen`).
 *
 * NOTHING MAY LEAVE A WINDOW UNSEEN IN FRONT OF ITS LISTENER. The page's word
 * that it is whole is made of many parts, and a part that never came would
 * keep the cloak on. So it also comes off, with no timer anywhere, on what
 * its listener does next or what goes wrong: a key pressed, the window
 * losing the keyboard (a press anywhere else on the screen is that: a
 * cloaked window takes none), the window minimised again, its page failing
 * to load or its process gone. And a page that had to be shown that way is
 * not cloaked again: once is the most a fault here can cost.
 *
 * THE IMPATIENT SECOND CLICK. A click on the taskbar that seems to do nothing
 * gets a second one, which minimises the window again, and a third. The
 * page goes on loading meanwhile, minimised or not, so the third click
 * finds it further on; and it finds it uncloaked, by the rule above. A
 * window that was cloaked at every opening until its page spoke could be
 * clicked for ever by someone whose page never does.
 *
 * AND EVERY RETURN IS WRITTEN DOWN: how long the window was waited for, and
 * when each part of its page was there. The time a return takes is made of
 * that copy's disk, sound and looks, and is read off its own log.
 */

export interface IWindowReturnDeps {
  /** Puts the cloak on the window or takes it off; whether it is on then. */
  cloak: (isOn: boolean) => boolean;
  /** Minimised or hidden: a window in sight is never taken off the screen. */
  isAway: () => boolean;
  now: () => number;
  log: (message: string) => void;
}

export interface IWindowReturn {
  /**
   * The window is about to be opened, by Windows or by us: cloaked first, if
   * what it would show is not whole.
   */
  opening: () => void;
  /**
   * The page says it is whole and moving (`WINDOW_SETTLED_CHANNEL`), with
   * when each of its parts was there.
   */
  settled: (parts: TPageArrivals) => void;
  /** The document in the window is being replaced: what was whole is gone. */
  left: () => void;
  /**
   * Its listener did something while it stood unseen, minimising it again
   * included: it is shown as it is. `why` is for the log.
   */
  show: (why: string) => void;
  /** The document in the window went wrong: shown now, and never cloaked. */
  failed: (why: string) => void;
}

const partsOf = (parts: TPageArrivals): string =>
  parts.map(([name, at]) => `${name} ${at}`).join(', ');

export const createWindowReturn = ({
  cloak,
  isAway,
  now,
  log,
}: IWindowReturnDeps): IWindowReturn => {
  /** The document in the window has said it is whole. True at the launch: that showing is not this module's. */
  let isWhole = true;
  let isCloaked = false;
  /** This document is not cloaked, or not again: see the note above. */
  let isShownAsItIs = false;
  /** When the window was asked for, while that return is still on its way. */
  let askedAt: number | undefined;

  const giveUp = (why: string) => {
    isShownAsItIs = true;
    if (isCloaked) {
      isCloaked = false;
      log(
        `The window came back before its page said it was whole (${why}): shown as it is.`,
      );
      cloak(false);
    }
  };

  return {
    opening: () => {
      if (isWhole || isShownAsItIs || isCloaked || !isAway()) {
        return;
      }
      // A cloak that does not take (another system, an older Windows) is no
      // cloak: the window comes back as it always did.
      isCloaked = cloak(true);
      askedAt = now();
    },
    settled: (parts) => {
      isWhole = true;
      const waited =
        askedAt === undefined
          ? ''
          : `, ${Math.round(now() - askedAt)} ms after it was asked for`;
      askedAt = undefined;
      log(`The window is whole${waited}. Its page: ${partsOf(parts)}.`);
      if (isCloaked) {
        isCloaked = false;
        cloak(false);
      }
    },
    left: () => {
      isWhole = false;
      isShownAsItIs = false;
    },
    show: (why) => {
      if (isCloaked) {
        giveUp(why);
      }
    },
    failed: giveUp,
  };
};

/**
 * What each window does as it is about to be opened, for whoever shows a
 * window it only holds: the tray's click, a second launch, a link.
 */
const openings = new WeakMap<object, () => void>();

export const registerWindowOpening = (
  window: object,
  opening: () => void,
): void => {
  openings.set(window, opening);
};

/**
 * `window` is about to be shown by us. A hidden window hears nothing before
 * it is shown that a minimised one does, so whoever shows it says so first.
 */
export const aboutToOpen = (window: object): void => openings.get(window)?.();
