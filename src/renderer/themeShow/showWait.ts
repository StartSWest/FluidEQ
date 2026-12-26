/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * WAITING FOR A TIME SOMEBODY CHOSE, with nothing drawn meanwhile.
 *
 * The show changes its theme every so many seconds or days because its owner
 * said so: a time that is asked for, not a guess at when something is ready,
 * and the one thing no event of the app's can say. The wait is an animation
 * of nothing, spent whole in its delay: the browser asks for no frame until
 * it ends, and its end is the event (measured 2026-12-22 on a still page over
 * four seconds: no frame drawn and none asked for, against 958 of a painted-
 * frame loop). A loop on painted frames would keep a window at rest awake
 * for a change that may be days away; the scenes' Auto counted so, and now
 * waits here too (`graphAutoCycle.ts`).
 *
 * Its end is never taken as the time: whoever waits compares a stamp of its
 * own with the clock (`showPlayer.ts`), so a sleeping PC, or a page the
 * browser held back, is a wait that ends late and not a wrong one.
 */
export interface IShowWait {
  /** Lets the wait go: it never ends. */
  drop: () => void;
}

export type TShowWaiter = (ms: number, onEnd: () => void) => IShowWait;

export const waitByAnimation: TShowWaiter = (ms, onEnd) => {
  // The test runner's page has no animations: nothing waits there.
  if (typeof Animation !== 'function' || typeof KeyframeEffect !== 'function') {
    return { drop: () => undefined };
  }
  const wait = new Animation(
    new KeyframeEffect(null, null, { delay: Math.max(0, ms), duration: 0 }),
    document.timeline,
  );
  wait.onfinish = onEnd;
  wait.play();
  return {
    drop: () => {
      wait.onfinish = null;
      wait.cancel();
    },
  };
};
