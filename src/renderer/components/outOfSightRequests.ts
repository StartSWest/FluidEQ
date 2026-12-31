/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

type TListener = () => void;

const listeners = new Set<TListener>();

/**
 * Opens "Out of sight" from anywhere in the window: What's New sends its
 * reader there, and the panel is the main menu's to hold (`ActionsMenu.tsx`).
 */
export const requestOutOfSight = () => {
  listeners.forEach((listener) => listener());
};

export const onOutOfSightRequest = (listener: TListener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
