/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import { DEFAULT_PUNCH, type IPunch } from '../../common/punch';

/**
 * The Punch of the output being edited, as main last said it.
 *
 * A store of its own rather than one more field of the EQ's context: one
 * control in the side bar reads it, and the context's value is rebuilt for
 * every field it carries. `FluidEqContext` writes it wherever it takes the
 * state from main (`refreshState`), so it follows an output switch and a
 * profile put back like everything else that is the output's own.
 */
let saved: IPunch = DEFAULT_PUNCH;
const listeners = new Set<() => void>();

export const publishPunch = (next: IPunch | undefined): void => {
  const punch = next ?? DEFAULT_PUNCH;
  if (punch.db === saved.db && punch.character === saved.character) {
    return;
  }
  saved = punch;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useSavedPunch = (): IPunch =>
  useSyncExternalStore(subscribe, () => saved);
