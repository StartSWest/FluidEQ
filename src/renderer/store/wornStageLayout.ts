/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import type { IRackLayout } from '../../common/lookPackLayout';
import { readStored, removeStored, writeStored } from '../utils/graphStorage';

/**
 * THE ARRANGEMENT THE WORN DSP SKIN BRINGS, and whether the listener wants it
 * (Ivan, 2026-12-22). A hand learns where a dial is, and with a theme every
 * dial moves: the DSP page says whose arrangement it draws, the theme's or
 * FluidEQ's own, and the answer is kept for every theme worn after.
 *
 * The skin's drawer (`wornLooks.ts`) sets the arrangement as it sets the
 * skin's sheet, so a card never has one without the other.
 */

const CHOICE_KEY = 'fluideq.stageLayout';
const OWN = 'own';

let brought: IRackLayout | undefined;
let isOwn = readStored(CHOICE_KEY) === OWN;
const listeners = new Set<() => void>();

const announce = () => listeners.forEach((listener) => listener());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** What the worn skin brings, or none: the drawer's to call, and no one else's. */
export const setWornStageLayout = (layout: IRackLayout | undefined) => {
  if (layout === brought) {
    return;
  }
  brought = layout;
  announce();
};

/** Keeps FluidEQ's own arrangement whatever is worn, or takes the skin's. */
export const keepOwnStageLayout = (keeps: boolean) => {
  if (keeps === isOwn) {
    return;
  }
  isOwn = keeps;
  if (keeps) {
    writeStored(CHOICE_KEY, OWN);
  } else {
    removeStored(CHOICE_KEY);
  }
  announce();
};

const wornLayout = () => (isOwn ? undefined : brought);

/** The arrangement to draw stages by, or none for FluidEQ's own. */
export const useWornStageLayout = (): IRackLayout | undefined =>
  useSyncExternalStore(subscribe, wornLayout);

const choice = () => {
  if (brought === undefined) {
    return 'none';
  }
  return isOwn ? 'own' : 'skin';
};

/** Whose arrangement is drawn; `none` while the worn skin brings none to choose. */
export const useStageLayoutChoice = (): 'none' | 'own' | 'skin' =>
  useSyncExternalStore(subscribe, choice);
