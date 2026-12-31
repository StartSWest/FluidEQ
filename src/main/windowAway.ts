/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Whether the listener has put the window away: minimised, or closed to the
 * tray. The page is told (`WINDOW_PUT_AWAY_CHANNEL`), and what only draws
 * there lets go of what it draws with until the window is back.
 *
 * NOT A WINDOW THAT HAS NOT BEEN PUT ON THE SCREEN YET. A window is made
 * unseen and shown once its page has drawn (`mainWindow.ts`), and it answers
 * `isVisible()` false all that while: read as away, every launch began with
 * the page letting go of what it was about to draw the first frame with. So a
 * window counts from the moment its launch is settled, shown or left in the
 * tray, and one that starts in the tray is away from that moment.
 *
 * A cloaked window (`windowDwm.ts`) answers `isVisible()` true and is not
 * away: it is drawing what it comes back as.
 */

/** What is read of a window; a `BrowserWindow` is one. */
export interface IAwayWindow {
  isMinimized: () => boolean;
  isVisible: () => boolean;
  isDestroyed: () => boolean;
  // A method, as the window's own overloads are: one event to each of them.
  on(
    event: 'minimize' | 'restore' | 'hide' | 'show' | 'focus',
    listener: () => void,
  ): unknown;
}

const settled = new WeakSet<IAwayWindow>();

export const isWindowPutAway = (window: IAwayWindow): boolean =>
  settled.has(window) &&
  !window.isDestroyed() &&
  (window.isMinimized() || !window.isVisible());

/**
 * Says each change from here on, and what it is now. Called once the window's
 * launch is settled; a second call for the same window is nothing.
 *
 * `restore` and `show` both, and the answer read each time: a window shown
 * while still minimised is not back, and a minimised one closed to the tray
 * was away already. Read again as it takes the keyboard too, which a window
 * that is away cannot: what rests on this stops being drawn, and a way back
 * that neither event reported would leave it standing still in front of its
 * listener.
 */
export const watchWindowPutAway = (
  window: IAwayWindow,
  say: (isPutAway: boolean) => void,
): void => {
  if (settled.has(window)) {
    return;
  }
  settled.add(window);
  let said = isWindowPutAway(window);
  const look = () => {
    const now = isWindowPutAway(window);
    if (now !== said) {
      said = now;
      say(now);
    }
  };
  window.on('minimize', look);
  window.on('restore', look);
  window.on('hide', look);
  window.on('show', look);
  window.on('focus', look);
  if (said) {
    say(true);
  }
};
