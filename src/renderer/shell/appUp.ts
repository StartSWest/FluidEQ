/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * WHEN THE APP IS UP, which is what it tells main (`index.tsx`,
 * `RENDERER_READY_EVENT`): main shows the window on it at the launch, and
 * sends whatever was asked of a page that slept (`main/windowPage.ts`).
 *
 * In sight, that is two frames after it was asked to draw itself: the first
 * runs before the browser paints what React put in place, the second after
 * it, so the frame main shows is the first one with an interface in it.
 *
 * A PAGE NOBODY SEES DRAWS NO FRAME. Woken while its window stays put away -
 * the tray's menu wants its lists, an assistant of the member's own asks
 * what is playing - a page waiting on those two frames waits until somebody
 * opens the window, and main waits on it with the question kept back: a
 * tray menu with nothing in it, an assistant that is never answered
 * (2026-12-27, found before anybody met it: with the settings of the day no
 * page was ever let go). Out of sight there is nothing to show, so the app
 * is up once React has put it in place, which is when its listeners are.
 *
 * `painted` is the two frames alone, whenever they come: what stands over
 * the app until it has really been drawn (the picture a page slept behind)
 * is taken away on that, never on `up`.
 */
export interface IAppUp {
  /** The app can be asked things: drawn, or in place out of sight. */
  up: Promise<void>;
  /** The app has been drawn on the screen. */
  painted: Promise<void>;
  /** React has put the app in place for the first time. */
  committed: () => void;
}

const watchAppUp = (): IAppUp => {
  const painted = new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve());
    });
  });
  let committed: () => void = () => {};
  const inPlace = new Promise<void>((resolve) => {
    committed = resolve;
  });
  const watching = new AbortController();
  const unseen = new Promise<void>((resolve) => {
    if (document.hidden) {
      resolve();
      return;
    }
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) {
          resolve();
        }
      },
      { signal: watching.signal },
    );
  });
  const up = Promise.race([
    painted,
    Promise.all([unseen, inPlace]).then(() => undefined),
  ]).then(() => watching.abort());
  return { up, painted, committed };
};

export default watchAppUp;
