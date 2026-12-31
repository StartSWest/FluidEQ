/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import {
  OUT_OF_SIGHT_DEFAULT,
  parseOutOfSight,
  type TOutOfSightChoice,
  type TOutOfSightChoices,
  type TOutOfSightPlayer,
} from 'common/outOfSight';

/**
 * What a video and a Karaoke song do when the window is put away
 * (`common/outOfSight.ts`), as their listener chose it: kept by the window,
 * since the players are the window's, and put back to "ask me" with every
 * other setting by Reset all settings (`settingsReset.ts`).
 */
export const OUT_OF_SIGHT_KEY = 'fluideq.outOfSight';

const read = (): TOutOfSightChoices => {
  try {
    const kept = window.localStorage.getItem(OUT_OF_SIGHT_KEY);
    return kept === null
      ? OUT_OF_SIGHT_DEFAULT
      : parseOutOfSight(JSON.parse(kept));
  } catch {
    // Storage that cannot be read, or what is in it: asked again, which
    // stops nothing by itself.
    return OUT_OF_SIGHT_DEFAULT;
  }
};

let choices = read();
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const readOutOfSight = (): TOutOfSightChoices => choices;

export const setOutOfSight = (
  player: TOutOfSightPlayer,
  choice: TOutOfSightChoice,
): void => {
  if (choices[player] === choice) {
    return;
  }
  choices = { ...choices, [player]: choice };
  try {
    window.localStorage.setItem(OUT_OF_SIGHT_KEY, JSON.stringify(choices));
  } catch {
    // Storage can be unavailable. The choice then lasts as long as the
    // window, which is better than refusing to take it at all.
  }
  listeners.forEach((listener) => listener());
};

export const useOutOfSight = (): TOutOfSightChoices =>
  useSyncExternalStore(subscribe, readOutOfSight, () => OUT_OF_SIGHT_DEFAULT);
