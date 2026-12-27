/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * THE GRAPHICS PROCESS, GIVEN BACK WHILE THE WINDOW SLEEPS.
 *
 * A window whose page was let go (`windowPage.ts`) holds some 15 MB of its
 * own, and Chromium's graphics process still holds what it took to draw the
 * app and what it grew by when the window was minimised: 210 MB in a plain
 * window, 560 MB shown and 1,024 asked in a real FluidEQ with a theme and a
 * scene on. It gives none of it back by itself, whatever it is told: not
 * when its pages are told memory is short, not when the app's whole process
 * is gone. Ended, Chromium starts another at once, at 18 to 26 MB, and the
 * sleeper draws its picture again on the new one with nobody looking. The
 * whole of the plain window's Electron then stands at 101 to 112 MB, where
 * it stood at 300 with its page let go and at 570 to 595 minimised with its
 * page (a real Electron with the built window, the real card and this rule
 * wired as main wires it, 2026-12-27). What sounds is none of the graphics
 * process's: the engine, the sound core, the Library's host and main's own
 * outputs never knew it.
 *
 * CHROMIUM COUNTS EVERY ENDING AS A CRASH, and at three it stops drawing with
 * the card for the rest of the run; it forgives one for each hour gone by
 * (`gpu_process_host.cc`). So this is rationed, hard:
 *
 *  - once in two hours at most, which keeps what it adds to that count at
 *    one, ever;
 *  - never again in a run in which the graphics process went by itself: a
 *    card that crashes gets no help from here in reaching three;
 *  - never while Chromium is not drawing with the card anyway.
 *
 * FOR HALF A SECOND AFTER IT, THE WINDOW HAS NOTHING TO SHOW. Wanted in the
 * very instant its graphics are ended, a window stands on its bare ground
 * until the new process is up: no frame from 77 to 538 ms, measured, where
 * ten seconds later it comes back as if nothing had been done (81 to 93
 * pictures of it taken on the way, none bare, the first at 50 to 67 ms
 * where it is at 22 with no ending). So it is ended only when nobody is
 * about to want the window:
 *
 *  - at once when the window was closed to the tray, which nothing brings
 *    back within half a second;
 *  - not in the moments after it was minimised: a second click on its
 *    taskbar button brings it straight back. A window minimised for a while,
 *    whose page goes later (a song over, an assistant answered), was left;
 *  - and when the screen locks over a window that sleeps.
 *
 * AND ONLY WHEN THE SLEEPER IS ALL THERE IS TO DRAW. Another window of
 * FluidEQ's in sight would stand empty with it for that half second.
 *
 * Windows only: it was measured nowhere else.
 */

/** No more than one ending in this long; see the note above. */
export const GRAPHICS_REST_EVERY_MS = 2 * 60 * 60 * 1000;

/** For this long after a window is minimised, it may be wanted straight back. */
export const JUST_MINIMISED_MS = 10 * 1000;

/** How the window was left, at the moment its graphics could be given back. */
export type TWindowLeft =
  /** Closed to the tray, or started there. */
  | { how: 'tray' }
  /** Minimised to the taskbar, this long ago. */
  | { how: 'taskbar'; awayForMs: number }
  /** The screen locked over it. */
  | { how: 'locked' };

export interface IGraphicsRestDeps {
  platform: NodeJS.Platform;
  now: () => number;
  /** The graphics process's id; none when Chromium has none running. */
  graphicsPid: () => number | undefined;
  /** Ends a process by its id. */
  end: (pid: number) => void;
  /** Whether Chromium draws with the graphics card, and not in software. */
  isDrawnByTheCard: () => boolean;
  /** Whether any window of FluidEQ's but the main one is in sight. */
  hasOtherWindowInSight: () => boolean;
  log: (message: string) => void;
}

export interface IGraphicsRest {
  /**
   * The window sleeps, its sleeper drawn, and was left as `left` says: the
   * graphics process is ended if every rule above lets it be. Whether it was.
   */
  rest: (left: TWindowLeft) => boolean;
  /**
   * A graphics process went, as Electron tells of every one. Whether it was
   * the one ended here: any other went by itself, and ends this for the run.
   */
  gone: () => boolean;
}

const isLeftAlone = (left: TWindowLeft): boolean =>
  left.how !== 'taskbar' || left.awayForMs >= JUST_MINIMISED_MS;

export const createGraphicsRest = ({
  platform,
  now,
  graphicsPid,
  end,
  isDrawnByTheCard,
  hasOtherWindowInSight,
  log,
}: IGraphicsRestDeps): IGraphicsRest => {
  let endedAt: number | undefined;
  /** Ended here, and Electron has not told of its going yet. */
  let isEnding = false;
  let hasGoneByItself = false;

  const isDue = () =>
    endedAt === undefined || now() - endedAt >= GRAPHICS_REST_EVERY_MS;

  return {
    rest: (left) => {
      if (
        platform !== 'win32' ||
        hasGoneByItself ||
        isEnding ||
        !isLeftAlone(left) ||
        !isDue() ||
        hasOtherWindowInSight() ||
        !isDrawnByTheCard()
      ) {
        return false;
      }
      const pid = graphicsPid();
      if (pid === undefined) {
        return false;
      }
      try {
        end(pid);
      } catch (error) {
        // Gone already, or not ours to end: nothing was ended, nothing of
        // the ration is spent, and nothing is waited for.
        log(
          `The graphics process could not be ended while the window sleeps: ${String(error)}`,
        );
        return false;
      }
      isEnding = true;
      endedAt = now();
      log(
        'The window sleeps and nobody is about to want it: the graphics process is ended, and Chromium starts a small one in its place.',
      );
      return true;
    },
    gone: () => {
      if (isEnding) {
        isEnding = false;
        return true;
      }
      hasGoneByItself = true;
      return false;
    },
  };
};
