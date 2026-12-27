/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  WINDOW_REST_PARAM,
  WINDOW_REST_PICTURE_CHANNEL,
  WINDOW_REST_READY_CHANNEL,
  WINDOW_REST_SHOWN_CHANNEL,
  WINDOW_WAKE_CHANNEL,
  WINDOW_WOKE_CHANNEL,
} from 'common/windowMode';

/**
 * The page asleep (`common/windowMode.ts`, "The page let go"): loaded with
 * nothing of the app started, it shows the picture of the window as it was
 * left and waits to be woken. Then the app starts under that picture, which
 * is taken away once the app has drawn itself (`start.tsx`).
 *
 * This file and the window's entry are all that runs while it sleeps, so it
 * brings in nothing of the app's: whatever it imported would be started with
 * it, and held for as long as the window is put away.
 *
 * NEVER ASLEEP IN FRONT OF ITS LISTENER. Main says when to wake, and its word
 * may be late or lost; so the page also wakes by what it sees for itself: it
 * comes into sight, or a key or a pointer reaches it. Coming into sight is
 * the event and never the state: a window that starts in the tray calls
 * itself visible until it has been shown once.
 */

const PICTURE_ID = 'window-rest-picture';

/** Whether this page was loaded to sleep. */
export const isPageAsleep = (): boolean => {
  try {
    return new URLSearchParams(window.location.search).has(WINDOW_REST_PARAM);
  } catch {
    // An address that cannot be read is the app's.
    return false;
  }
};

/** A reload opens the app: the word is taken out of the address. */
const forgetRest = () => {
  try {
    const address = new URL(window.location.href);
    address.searchParams.delete(WINDOW_REST_PARAM);
    window.history.replaceState(window.history.state, '', address);
  } catch {
    // Only a reload reads the address, and it then sleeps until it is woken.
  }
};

/**
 * Over everything, from edge to edge whatever the page's zoom, and never in
 * the way of a hand: what is under it is not there yet.
 */
const pictureOf = (source: string): HTMLImageElement => {
  const picture = document.createElement('img');
  picture.id = PICTURE_ID;
  picture.alt = '';
  picture.setAttribute('aria-hidden', 'true');
  picture.draggable = false;
  Object.assign(picture.style, {
    position: 'fixed',
    inset: '0',
    width: '100%',
    height: '100%',
    zIndex: '2147483647',
    pointerEvents: 'none',
  });
  picture.src = source;
  return picture;
};

/** Settles when the page is to wake. Asks main at once what is wanted. */
export const sleepUntilWoken = (): Promise<void> =>
  new Promise((resolve) => {
    const bridge = window.electron?.ipcRenderer;
    const done = new AbortController();
    const stops: (() => void)[] = [];
    const wake = () => {
      if (done.signal.aborted) {
        return;
      }
      done.abort();
      stops.forEach((stop) => stop());
      forgetRest();
      resolve();
    };
    if (!bridge) {
      // Nobody to wake it: it is not left asleep.
      wake();
      return;
    }
    const wakeByItself = () => {
      bridge.sendMessage(WINDOW_WOKE_CHANNEL, []);
      wake();
    };
    stops.push(bridge.on(WINDOW_WAKE_CHANNEL, wake));
    stops.push(
      bridge.on(WINDOW_REST_PICTURE_CHANNEL, (...args: unknown[]) => {
        const [source] = args;
        if (
          typeof source !== 'string' ||
          source === '' ||
          document.getElementById(PICTURE_ID)
        ) {
          return;
        }
        const picture = pictureOf(source);
        document.body.append(picture);
        const shown = () => bridge.sendMessage(WINDOW_REST_SHOWN_CHANNEL, []);
        // Drawn once it is opened; one that cannot be opened is no picture,
        // and the window's own ground is what shows.
        picture.decode().then(shown, () => picture.remove());
      }),
    );
    const { signal } = done;
    document.addEventListener(
      'visibilitychange',
      () => {
        if (!document.hidden) {
          wakeByItself();
        }
      },
      { signal },
    );
    window.addEventListener('pointerdown', wakeByItself, { signal });
    window.addEventListener('keydown', wakeByItself, { signal });
    bridge.sendMessage(WINDOW_REST_READY_CHANNEL, []);
  });

/** The app has drawn itself: the picture over it is taken away. */
export const dropRestPicture = (): void => {
  document.getElementById(PICTURE_ID)?.remove();
};
