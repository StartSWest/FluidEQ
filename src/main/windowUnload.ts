/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A window put away lets its page go when nothing needs it, and has it again
 * when it is opened.
 *
 * Minimised or closed to the tray (`windowAway.ts`), the window is still a
 * whole Chromium page: its process, its graphics and every store it holds, for
 * somebody who has put it away and may not open it again until tomorrow. What
 * is heard does not come from it: the engine plays the system's sound, the
 * sound core holds the engine's line and the on/off key, main follows the
 * outputs and keeps the second ones playing. So a page that holds nothing is
 * let go, and nothing changes hands when it is: whatever was sounding was not
 * the page's.
 *
 * WHAT HOLDS IT. The page says what it is doing that only it can do
 * (`common/windowHold.ts`), and main holds it for what main knows first: the
 * two doors an assistant from outside comes in by (Tune with AI's and the
 * Studio's), whose tools ask the page what it hears and has it draw; and the
 * tray's menu while it is open, which shows what the page says of itself and
 * has the page do what is pressed there. Any one of them keeps the page,
 * exactly as it was kept before this existed.
 *
 * A PAGE THAT HAS NOT SPOKEN HOLDS IT. Until the page loading says what it
 * holds, it is not idle, it is starting: a window that starts in the tray
 * waits for the page's first word, and a page that crashed or is reloading
 * holds it until the next one has spoken. A page let go is one that left
 * (`pageLeft`), and has not spoken either.
 *
 * WHAT THE PAGE SAID STANDS UNTIL IT LEAVES. Letting go takes a moment, in
 * which the window may be opened again and the page stay (`windowPage.ts`):
 * forgotten as it was asked to go, that page would count as loading for good
 * and never be let go again. So `unload` may be asked more than once for one
 * page, and is nothing the second time.
 */
import type { TWindowHold } from '../common/windowHold';

/** What main keeps the page for; see the note above. */
export type TMainWindowHold = 'sound-agent' | 'studio-agent' | 'tray';

export interface IWindowUnload {
  /** The page's holds, every time they change. */
  pageSaid: (holds: readonly TWindowHold[]) => void;
  /** The page went: reloading, crashed, let go, or gone with its window. */
  pageLeft: () => void;
  /** Put away (true), or back (false). */
  putAway: (isAway: boolean) => void;
  /** One of main's own holds, on or off. */
  hold: (reason: TMainWindowHold, isHeld: boolean) => void;
}

export interface IWindowUnloadDeps {
  /** Lets the page go; main has it again when the window is opened. */
  unload: () => void;
  log: (message: string) => void;
}

export const createWindowUnload = ({
  unload,
  log,
}: IWindowUnloadDeps): IWindowUnload => {
  /** What the page last said; `undefined` while no page has spoken. */
  let pageHolds: readonly TWindowHold[] | undefined;
  let isAway = false;
  const mainHolds = new Set<TMainWindowHold>();

  const holding = (): string[] => [
    ...(pageHolds ?? ['the page loading']),
    ...mainHolds,
  ];

  const decide = () => {
    if (!isAway || holding().length > 0) {
      return;
    }
    unload();
  };

  return {
    pageSaid: (holds) => {
      pageHolds = holds;
      decide();
    },
    pageLeft: () => {
      pageHolds = undefined;
    },
    putAway: (away) => {
      if (away === isAway) {
        return;
      }
      isAway = away;
      const kept = holding();
      if (away && kept.length > 0) {
        // Said once each time it is put away, so a report can tell why a
        // window out of sight was still using memory.
        log(
          `The window is put away and keeps its page for: ${kept.join(', ')}.`,
        );
      }
      decide();
    },
    hold: (reason, isHeld) => {
      if (isHeld) {
        mainHolds.add(reason);
      } else {
        mainHolds.delete(reason);
      }
      decide();
    },
  };
};

/**
 * Main's own holds, said from wherever each is known. Kept here until the
 * window's controller exists and handed to it then: a door opens as FluidEQ
 * starts, before there is a window to hold.
 */
const said = new Map<TMainWindowHold, boolean>();
let following: Pick<IWindowUnload, 'hold'> | undefined;

export const holdWindowPage = (
  reason: TMainWindowHold,
  isHeld: boolean,
): void => {
  said.set(reason, isHeld);
  following?.hold(reason, isHeld);
};

/** The controller that takes main's holds from here on, with those said so far. */
export const followMainHolds = (
  controller: Pick<IWindowUnload, 'hold'> | undefined,
): void => {
  following = controller;
  said.forEach((isHeld, reason) => controller?.hold(reason, isHeld));
};
