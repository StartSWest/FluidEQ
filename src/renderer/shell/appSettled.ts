/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect } from 'react';
import type { TPageArrivals } from 'common/windowMode';

/**
 * WHEN THE WINDOW IS WHOLE, which is what it tells main on its way back and
 * at its launch (`index.tsx`, `WINDOW_SETTLED_CHANNEL`; `mainWindow.ts`,
 * "when the window appears"). A window whose page was let go
 * comes back loaded anew, and for a second its parts arrive one after
 * another under its listener's eyes: the app in place, then what main knows
 * of the sound, the open page, the theme's pictures, the scene. So it comes
 * back unseen (`main/windowReturn.ts`), and is shown when nothing of it is
 * still on its way: "I want it to restore back nicely directly to the app
 * moving, so we hide until fully loaded" (Ivan, 2026-12-27).
 *
 * MADE OF THE THINGS THEMSELVES, AND OF NO DURATION. Each part that arrives
 * late says so while it is on its way (`useSettling`, `settling`) and stops
 * saying so when it is there, or when it gives up, or when it is gone: a
 * scene that cannot be drawn is taken off the graph, and with it its word.
 * The window is whole once the app is in place, its letters are loaded,
 * nothing says it is on its way, and two frames have been drawn after that
 * with still nothing on its way: the first of the two is drawn before the
 * browser paints what the last part put in place, the second after.
 *
 * A PART THAT NEVER ARRIVES WOULD KEEP THE WINDOW UNSEEN, which is the one
 * thing this must not do. So every part ends its word in its own clean-up,
 * whatever happened to it, and main shows the window regardless at the first
 * key, when it loses the keyboard, or when its page fails
 * (`main/windowReturn.ts`).
 *
 * AND IT SAYS WHAT ITS ARRIVING WAS MADE OF: when each part was there,
 * counted from the page's own beginning, which main writes in the log beside
 * how long the window was waited for. A return that feels slow is then read
 * off the log of the copy it happened in, not guessed at from another.
 */

/** Each part on its way, by a token of its own, with its name. */
const onTheirWay = new Map<symbol, string>();
const watchers = new Set<() => void>();
/**
 * When each part was last there, by name, until the window has said it is
 * whole. By name, so it holds as many entries as there are kinds of part.
 */
let arrivals: Map<string, number> | undefined = new Map();

const changed = () => {
  watchers.forEach((watcher) => watcher());
};

/**
 * Says `name` is on its way. Answers what ends that word, once: called
 * again, it does nothing.
 */
export const settling = (name: string): (() => void) => {
  const token = Symbol(name);
  onTheirWay.set(token, name);
  changed();
  return () => {
    if (onTheirWay.delete(token)) {
      arrivals?.set(name, performance.now());
      changed();
    }
  };
};

/** `work`, on its way under `name` until it is done or has failed. */
export const settlingUntil = <T>(
  name: string,
  work: Promise<T>,
): Promise<T> => {
  const here = settling(name);
  work.then(here, here);
  return work;
};

/** `name` is on its way for as long as `isOnItsWay`, and no longer than its component lives. */
export const useSettling = (name: string, isOnItsWay: boolean): void => {
  useEffect(
    () => (isOnItsWay ? settling(name) : undefined),
    [name, isOnItsWay],
  );
};

/**
 * What a page shows while its own code is still on its way: nothing, and
 * the word that it is. Its going is the page's arriving.
 */
export const StillComing = (): null => {
  useSettling('page', true);
  return null;
};

/** What is still on its way, by name. */
export const stillOnTheirWay = (): string[] => [...onTheirWay.values()];

/** The pictures already waited for: each is watched once. */
let watchedPictures = new WeakSet<HTMLImageElement>();

/** Whether a picture is this computer's: the app's own files, or its data. */
const isAtHand = ({ currentSrc, src }: HTMLImageElement): boolean => {
  const address = new URL(currentSrc || src, window.location.href);
  return (
    !/^https?:$/.test(address.protocol) ||
    address.origin === window.location.origin
  );
};

/**
 * Every picture in the page that has not loaded yet is on its way until it
 * has, or cannot. Not one that waits to be scrolled to: it would wait for a
 * listener who cannot see the window. Nor one from the network, an account's
 * picture or a gallery's: the window would wait for somebody's server, and
 * with none answering for as long as the system takes to say so.
 */
const watchPictures = () => {
  const found = [...document.images].filter(
    (picture) =>
      !picture.complete &&
      picture.loading !== 'lazy' &&
      isAtHand(picture) &&
      !watchedPictures.has(picture),
  );
  // All of them first: each one's word below has the window looked at again,
  // which comes back here, and would wait a second time for the rest.
  found.forEach((picture) => watchedPictures.add(picture));
  found.forEach((picture) => {
    const here = settling('picture');
    picture.addEventListener('load', here, { once: true });
    picture.addEventListener('error', here, { once: true });
  });
};

export interface IAppSettled {
  /**
   * The window is whole: resolved once, with when each of its parts was
   * there, and never rejected.
   */
  settled: Promise<TPageArrivals>;
  /** React has put the app in place for the first time. */
  inPlace: () => void;
}

/**
 * Watches for the window being whole, from the app being put in place.
 * `letters` is the page's own promise that its fonts are loaded.
 */
const watchAppSettled = (
  letters: Promise<unknown> = document.fonts.ready,
): IAppSettled => {
  let say: (parts: TPageArrivals) => void = () => {};
  const settled = new Promise<TPageArrivals>((resolve) => {
    say = resolve;
  });
  const heard = arrivals ?? new Map<string, number>();
  arrivals = heard;
  watchedPictures = new WeakSet();
  let isInPlace = false;
  let isLooking = false;
  let isSaid = false;

  const look = () => {
    if (!isInPlace || isLooking || isSaid) {
      return;
    }
    // What the last part put in place may hold pictures of its own.
    watchPictures();
    if (onTheirWay.size > 0) {
      return;
    }
    isLooking = true;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        isLooking = false;
        watchPictures();
        if (onTheirWay.size > 0) {
          // Something set out meanwhile: looked at again when it is here.
          return;
        }
        isSaid = true;
        watchers.delete(look);
        heard.set('whole', performance.now());
        arrivals = undefined;
        say(
          [...heard]
            .map(([name, at]): [string, number] => [name, Math.round(at)])
            .sort(([, one], [, other]) => one - other),
        );
      });
    });
  };
  watchers.add(look);

  // Letters that cannot be loaded are drawn in the next of the stack: there.
  settlingUntil('letters', letters).catch(() => undefined);
  const inPlace = () => {
    if (isInPlace) {
      return;
    }
    isInPlace = true;
    heard.set('in place', performance.now());
    look();
  };
  return { settled, inPlace };
};

export default watchAppSettled;
