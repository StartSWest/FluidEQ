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
 * (`common/windowHold.ts`), and main holds it for what main knows first:
 * something asked of the page that it has not answered yet (`keepWindowPage`:
 * a tool of Tune with AI or of the Studio reading what plays or having a
 * scene drawn, for the app's own chat or for an assistant from outside; a
 * game come forward or over, or a song with a sound of its own starting in
 * another program, until the page has taken it up), and
 * the tray's menu while it is open, which shows what the page says of itself
 * and has the page do what is pressed there.
 *
 * SOMETHING GOING ON HOLDS IT, NEVER A SWITCH LEFT ON. The two doors an
 * assistant from outside comes in by used to hold the page for as long as
 * they stood open, which for anybody who uses an AI of their own is always:
 * on the first real window this ran in, the page was never once let go
 * (2026-12-27, "keeps its page for: library, games, studio-agent,
 * sound-agent"). A door is in main and needs no page to stand open. What
 * comes in by it wakes the page if it sleeps (`windowPage.ts`, `toApp`),
 * holds it while it answers, and lets it go again.
 *
 * A PAGE THAT HAS NOT SPOKEN HOLDS IT. Until the page loading says what it
 * holds, it is not idle, it is starting: a window that starts in the tray
 * waits for the page's first word, and a page that crashed or is reloading
 * holds it until the next one has spoken. A page let go is one that left
 * (`pageLeft`), and has not spoken either.
 *
 * PUT AWAY, NOTHING IS DECIDED UNTIL THE PAGE HAS SPOKEN AGAIN. What it said
 * before the window went is a moment old, and that moment is the one that
 * counts: a song started as the window was minimised reaches main after the
 * window's own news does, and a page let go on the older word stops it. The
 * page says its holds again when it is told the window is put away
 * (`renderer/shell/WindowHolds.tsx`), with what its listener was in the
 * middle of among them (`busy`), and that word is the one acted on. A page
 * that never answers is never let go.
 *
 * NOR AFTER SOMETHING WAS ASKED OF IT, until it has done it and said so. A
 * page had back because Next was pressed on the taskbar says that nothing
 * holds it, which was true until it was asked: it was let go again with the
 * song not started.
 *
 * WHAT THE PAGE SAID STANDS UNTIL IT LEAVES. Letting go takes a moment, in
 * which the window may be opened again and the page stay (`windowPage.ts`):
 * forgotten as it was asked to go, that page would count as loading for good
 * and never be let go again. So `unload` may be asked more than once for one
 * page, and is nothing the second time.
 */
import type { TWindowHold } from '../common/windowHold';

/** What main keeps the page for; see the note above. */
export type TMainWindowHold =
  'games' | 'songs' | 'sound-agent' | 'studio-agent' | 'tray';

export interface IWindowUnload {
  /**
   * The page's holds, every time they change, and the last asking of main's
   * it had answered when it said them (`asked`).
   */
  pageSaid: (holds: readonly TWindowHold[], answered?: number) => void;
  /**
   * Something was just asked of the page. What it holds because of it, it
   * says once it has done it, in answer to the number returned here
   * (`WINDOW_HOLD_ASK_CHANNEL`): until then nothing is decided.
   */
  asked: () => number;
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
  /** Something holds the page: if it was on its way out, it stays. */
  stay?: () => void;
  log: (message: string) => void;
}

export const createWindowUnload = ({
  unload,
  stay,
  log,
}: IWindowUnloadDeps): IWindowUnload => {
  /** What the page last said; `undefined` while no page has spoken. */
  let pageHolds: readonly TWindowHold[] | undefined;
  let isAway = false;
  /** Whether the page has said its holds since the window was put away. */
  let hasSpokenAway = false;
  /** How many times something was asked of a page, and the one unanswered. */
  let askings = 0;
  let owed = 0;
  const mainHolds = new Set<TMainWindowHold>();

  const holding = (): string[] => [
    ...(pageHolds ?? ['the page loading']),
    ...mainHolds,
  ];

  const decide = () => {
    if (!isAway || !hasSpokenAway || owed > 0) {
      return;
    }
    if (holding().length > 0) {
      stay?.();
      return;
    }
    unload();
  };

  return {
    pageSaid: (holds, answered = 0) => {
      pageHolds = holds;
      if (answered >= owed) {
        owed = 0;
      }
      if (isAway && !hasSpokenAway) {
        hasSpokenAway = true;
        const kept = holding();
        if (kept.length > 0) {
          // Said once each time it is put away, so a report can tell why a
          // window out of sight was still using memory.
          log(
            `The window is put away and keeps its page for: ${kept.join(', ')}.`,
          );
        }
      }
      decide();
    },
    asked: () => {
      askings += 1;
      owed = askings;
      return askings;
    },
    pageLeft: () => {
      pageHolds = undefined;
      // It answers nothing any more, and nothing waits on it.
      owed = 0;
    },
    putAway: (away) => {
      if (away === isAway) {
        return;
      }
      isAway = away;
      // Whatever the page said so far was said of a window in sight.
      hasSpokenAway = false;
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

/**
 * The page kept for as long as something asked of it is being answered, and
 * no longer: taken once for each thing asked, and let go by what it returns
 * as each is answered. A door standing open asks nothing and keeps nothing.
 */
const asked = new Map<TMainWindowHold, number>();

export const keepWindowPage = (reason: TMainWindowHold): (() => void) => {
  asked.set(reason, (asked.get(reason) ?? 0) + 1);
  holdWindowPage(reason, true);
  let isKept = true;
  return () => {
    if (!isKept) {
      return;
    }
    isKept = false;
    const left = (asked.get(reason) ?? 1) - 1;
    asked.set(reason, left);
    if (left === 0) {
      holdWindowPage(reason, false);
    }
  };
};

/** The controller that takes main's holds from here on, with those said so far. */
export const followMainHolds = (
  controller: Pick<IWindowUnload, 'hold'> | undefined,
): void => {
  following = controller;
  said.forEach((isHeld, reason) => controller?.hold(reason, isHeld));
};
