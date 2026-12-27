/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import { WINDOW_PUT_AWAY_CHANNEL } from 'common/windowMode';
import type { IWindowState } from 'common/windowMode';

/**
 * Whether the listener has put the window away, minimised or closed to the
 * tray, as main says it (`main/windowAway.ts`).
 *
 * NOT `document.hidden`. Chromium calls a window hidden as soon as another
 * one covers it, and that one they are back at with a click, many times an
 * hour: what stops drawing may go by `document.hidden`, which costs nothing
 * to take up again. What is LET GO goes by this, because taking it up again
 * is work: a theme's devices each start a thread and open their pictures
 * anew (`device/deviceClient.ts`). Put away is a decision, and the window
 * stays there for hours.
 *
 * AND NEVER AWAY WHILE THE PAGE IS SEEN. What rests on this stops being
 * drawn, so a "back" that went missing would leave the window standing still
 * in front of its listener. The page coming into sight is said by the browser
 * itself (`visibilitychange`), whatever main has or has not said; going out
 * of sight again, it is away if main still says so. The browser's word cannot
 * stand in for main's the other way: a window that starts in the tray calls
 * itself visible until it has been shown once.
 *
 * One listener on main's line for the life of the page, begun by the first
 * who asks to be told.
 */

type TListener = (isPutAway: boolean) => void;

let isAway = false;
/** Main's last word, which the page coming into sight does not change. */
let mainSays = false;
let isListening = false;
const listeners = new Set<TListener>();

const take = (next: boolean) => {
  if (next === isAway) {
    return;
  }
  isAway = next;
  [...listeners].forEach((listener) => listener(next));
};

const listen = () => {
  const bridge = window.electron?.ipcRenderer;
  if (isListening || !bridge) {
    return;
  }
  isListening = true;
  let isTold = false;
  bridge.on(WINDOW_PUT_AWAY_CHANNEL, (...args: unknown[]) => {
    isTold = true;
    mainSays = args[0] === true;
    take(mainSays);
  });
  document.addEventListener('visibilitychange', () =>
    take(mainSays && document.hidden),
  );
  // A page that loads behind a window already put away was told nothing: it
  // asks once. What main has said meanwhile is newer than this answer, and a
  // main started before it said this answers without it.
  const answered = (state: Partial<IWindowState> | undefined) => {
    if (!isTold) {
      mainSays = state?.isPutAway === true;
      take(mainSays);
    }
  };
  bridge
    .getWindowState()
    .then(answered)
    // A main that is restarting answers nothing, and says it on its next load.
    .catch(() => undefined);
};

export const isWindowPutAway = (): boolean => isAway;

/** Told at each change, from now on; what it is now is `isWindowPutAway`. */
export const watchWindowPutAway = (listener: TListener): (() => void) => {
  listen();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** The same, for a component: drawn again at each change. */
export const useWindowPutAway = (): boolean =>
  useSyncExternalStore(watchWindowPutAway, isWindowPutAway, () => false);
