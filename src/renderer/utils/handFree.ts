/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Whether a press is being held, and a way to act once it is let go.
 *
 * For what takes the window by itself while somebody may be dragging a
 * slider or holding an arrow key: arriving mid-drag it would leave the
 * slider where the hand happened to be.
 */

const heldKeys = new Set<string>();
let isPointerHeld = false;
const waiting = new Set<() => void>();

const settle = () => {
  if (isPointerHeld || heldKeys.size > 0) {
    return;
  }
  const ready = [...waiting];
  waiting.clear();
  ready.forEach((act) => act());
};

// Capturing, so a control that keeps its own events to itself is seen too.
window.addEventListener(
  'pointerdown',
  () => {
    isPointerHeld = true;
  },
  true,
);
['pointerup', 'pointercancel'].forEach((name) =>
  window.addEventListener(
    name,
    () => {
      isPointerHeld = false;
      settle();
    },
    true,
  ),
);
window.addEventListener('keydown', (event) => heldKeys.add(event.code), true);
window.addEventListener(
  'keyup',
  (event) => {
    heldKeys.delete(event.code);
    settle();
  },
  true,
);
// Let go of over another window: the release is never heard here.
window.addEventListener('blur', () => {
  isPointerHeld = false;
  heldKeys.clear();
  settle();
});

/** Acts now, or on the release that frees the hand. Returns how to call it off. */
const onceHandIsFree = (act: () => void): (() => void) => {
  if (!isPointerHeld && heldKeys.size === 0) {
    act();
    return () => undefined;
  }
  waiting.add(act);
  return () => {
    waiting.delete(act);
  };
};

export default onceHandIsFree;
