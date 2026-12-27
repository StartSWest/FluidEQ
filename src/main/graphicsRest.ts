/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * THE GRAPHICS PROCESS, GIVEN BACK EACH TIME THE WINDOW SLEEPS.
 *
 * A window whose page was let go (`windowPage.ts`) holds some 15 MB of its
 * own, and Chromium's graphics process still holds what it took to draw the
 * app and what it grew by when the window was minimised: 210 MB in a plain
 * window, 560 MB shown and 1,024 asked in a real FluidEQ with a theme and a
 * scene on. It gives none of it back by itself, whatever it is told: not
 * when its pages are told memory is short, not when the app's whole process
 * is gone. Ended, Chromium starts another at once, and the sleeper draws its
 * picture again on the new one with nobody looking: 25 MB where 130 stood,
 * as Task Manager counts them, in a plain window with a scene on. What
 * sounds is none of the graphics process's: the engine, the sound core, the
 * Library's host and main's own outputs never knew it.
 *
 * ENDED WITH THE EXIT CODE OF WORK THAT IS DONE, WHICH CHROMIUM DOES NOT
 * COUNT. It counts a graphics process that goes with any other as a crash,
 * and at the third stops drawing with the card for the rest of the run.
 * Measured in Electron 43.9.2 on a real card, 2026-12-27, the same window
 * and the same endings: with 1, which is what `process.kill` gives, the card
 * was given up at the third; with 0 (`endProcess.ts`), thirty in a row, and
 * Chromium went on drawing with the card, WebGL included, with not one of
 * them told of as a process that went (`child-process-gone`); the same in
 * 45.5.0. While they went with 1 they were rationed to one in two hours, and
 * never at a minimise, which is how most windows are put away.
 *
 * ONLY WHERE CHROMIUM KEEPS ITS DRAWING PROGRAMS ON DISK. A new graphics
 * process has none of them, and the window's own drawing asks for some 145.
 * Read from disk that is nothing. Built again it is a second and a half: the
 * window came back whole and stood frozen, its first frame 670 to 970 ms
 * late and two more of 200 to 300 after it, where a window whose graphics
 * were left alone never missed 70 ms. Electron 43 keeps none (it never told
 * Chromium where), 44, 45 and 46 do (electron/electron#54113). With 45.5.0,
 * the same window, twelve returns with the process ended each time and twelve
 * with it left alone: whole in 1.1 s in the middle of the ones and 0.95 of
 * the others, the longest wait for a frame after it 41 to 110 ms. So this asks for the folder those
 * programs are kept in, and with an Electron that has none it does nothing.
 *
 * FOR HALF A SECOND AFTER IT THE WINDOW HAS NOTHING TO SHOW, and nobody sees
 * that: a window that sleeps comes back unseen, and is shown when its page
 * is whole (`windowReturn.ts`), which takes longer.
 *
 * ONLY WHEN THE SLEEPER IS ALL THERE IS TO DRAW. Another window of FluidEQ's
 * in sight (the question about what plays, a game's card) would stand empty
 * for that half second, so it is waited for: the graphics process is ended
 * as the last of them leaves, if the window still sleeps then.
 *
 * And never again in a run in which the graphics process went by itself: a
 * card that fails is not one to start over and over.
 *
 * Windows only: it was measured nowhere else.
 */

export interface IGraphicsRestDeps {
  platform: NodeJS.Platform;
  /** The graphics process's id; none when Chromium has none running. */
  graphicsPid: () => number | undefined;
  /** Ends a process by its id, as one whose work is done; throws if it cannot. */
  end: (pid: number) => void;
  /**
   * The window sleeps, with nothing on its way to take the sleeper's place:
   * a page on its way back is one that needs its graphics.
   */
  isSleeping: () => boolean;
  /** Whether Chromium keeps its drawing programs on disk; see the note above. */
  keepsPrograms: () => boolean;
  /** Whether Chromium draws with the graphics card, and not in software. */
  isDrawnByTheCard: () => boolean;
  /** Whether any window of FluidEQ's but the main one is in sight. */
  hasOtherWindowInSight: () => boolean;
  log: (message: string) => void;
}

export interface IGraphicsRest {
  /**
   * The window has gone to sleep, its sleeper drawn: the graphics process is
   * ended, now or once no other window is in sight.
   */
  rest: () => void;
  /** Another window of FluidEQ's was hidden or closed. */
  otherWindowLeft: () => void;
  /**
   * The graphics process went, as Electron tells of every one that goes with
   * anything but 0: it went by itself, and this is over for the run.
   */
  wentByItself: () => void;
}

export const createGraphicsRest = ({
  platform,
  graphicsPid,
  end,
  isSleeping,
  keepsPrograms,
  isDrawnByTheCard,
  hasOtherWindowInSight,
  log,
}: IGraphicsRestDeps): IGraphicsRest => {
  let hasGoneByItself = false;
  /** This sleep's ending waits for another window to leave. */
  let isOwed = false;

  const rest = () => {
    isOwed = false;
    if (
      platform !== 'win32' ||
      hasGoneByItself ||
      !isSleeping() ||
      !keepsPrograms() ||
      !isDrawnByTheCard()
    ) {
      return;
    }
    if (hasOtherWindowInSight()) {
      isOwed = true;
      return;
    }
    const pid = graphicsPid();
    if (pid === undefined) {
      return;
    }
    try {
      end(pid);
    } catch (error) {
      log(
        `The graphics process could not be ended while the window sleeps: ${String(error)}`,
      );
      return;
    }
    log(
      'The window sleeps: the graphics process is ended, and Chromium starts a small one in its place.',
    );
  };

  return {
    rest,
    otherWindowLeft: () => {
      if (isOwed) {
        rest();
      }
    },
    wentByItself: () => {
      hasGoneByItself = true;
    },
  };
};
