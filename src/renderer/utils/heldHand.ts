/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Whether a pointer is down anywhere in the window, and the moment it goes up:
 * for a control that treats a value under the hand otherwise than one that is
 * typed, stepped by a key or wheeled (`useHeldValue`).
 *
 * The window's own listeners, on the way down, so that what follows a release
 * is done before the control itself hears of it.
 */

let isDown = false;
const waiting = new Set<() => void>();

const letGo = () => {
  if (isDown) {
    isDown = false;
    [...waiting].forEach((listener) => listener());
  }
};

window.addEventListener(
  'pointerdown',
  () => {
    isDown = true;
  },
  true,
);
window.addEventListener('pointerup', letGo, true);
window.addEventListener('pointercancel', letGo, true);

export const isHandDown = (): boolean => isDown;

/** Told each time the hand lets go; what it returns stops the telling. */
export const onHandLetGo = (listener: () => void): (() => void) => {
  waiting.add(listener);
  return () => {
    waiting.delete(listener);
  };
};
