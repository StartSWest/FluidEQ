/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { BrowserWindow } from 'electron';
import { setWindowCloaked } from './windowDwm';

/**
 * THE WINDOW OFF THE SCREEN, FOR AS LONG AS ANYTHING WANTS IT THERE. Two
 * things take it off (`windowDwm.ts`, the cloak): a switch between the app
 * and the player, which changes its size unseen (`ipc/window.ts`), and a
 * return from being put away, which loads its page unseen
 * (`windowReturn.ts`). Each put the cloak on and took it off by itself, and
 * then one ending showed a window the other still wanted off the screen. So
 * each says its own reason here, and the window is seen when no reason is
 * left.
 *
 * And whoever stands round the window is told (`watchWindowCloak`): the
 * lights a theme hangs outside it are windows of their own, and with the
 * cloak known only to the switch they came back round a window that was
 * still loading unseen.
 */

/**
 * `switch`: between the app and the player. `return`: back from being put
 * away. `launch`: the first frames at the size the window is first shown at.
 */
export type TCloakReason = 'launch' | 'return' | 'switch';

export interface IWindowCloak {
  /**
   * Off the screen for `reason`, or no longer for it. Answers whether the
   * window is off the screen for that reason now: false where the cloak
   * does not take, which is no cloak.
   */
  hold: (reason: TCloakReason, isOn: boolean) => boolean;
  /** Off the screen, for any reason. */
  isOn: () => boolean;
}

/**
 * `set` puts the cloak on or takes it off and answers whether that took;
 * `changed` is told each time the window goes off the screen or comes back.
 */
export const createWindowCloak = (
  set: (isOn: boolean) => boolean,
  changed: () => void,
): IWindowCloak => {
  const reasons = new Set<TCloakReason>();
  return {
    hold: (reason, isOn) => {
      const wasOn = reasons.size > 0;
      if (!isOn) {
        reasons.delete(reason);
        if (wasOn && reasons.size === 0) {
          set(false);
          changed();
        }
        return false;
      }
      if (!wasOn && !set(true)) {
        return false;
      }
      reasons.add(reason);
      if (!wasOn) {
        changed();
      }
      return true;
    },
    isOn: () => reasons.size > 0,
  };
};

const cloaks = new WeakMap<BrowserWindow, IWindowCloak>();
const watchers = new Set<() => void>();

const cloakOf = (win: BrowserWindow): IWindowCloak => {
  const known = cloaks.get(win);
  if (known) {
    return known;
  }
  const made = createWindowCloak(
    (isOn) => setWindowCloaked(win, isOn),
    () => watchers.forEach((watcher) => watcher()),
  );
  cloaks.set(win, made);
  return made;
};

/** `win` off the screen for `reason`, or no longer for it: see `hold`. */
export const cloakWindow = (
  win: BrowserWindow,
  reason: TCloakReason,
  isOn: boolean,
): boolean => cloakOf(win).hold(reason, isOn);

/** Whether `win` is off the screen, for any reason. */
export const isWindowCloaked = (win: BrowserWindow): boolean =>
  cloaks.get(win)?.isOn() === true;

/** Told each time a window goes off the screen or comes back to it. */
export const watchWindowCloak = (watcher: () => void): void => {
  watchers.add(watcher);
};
