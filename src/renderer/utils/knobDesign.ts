/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import { watchLookStore } from '../store/lookStoreState';
import { isPackChoice, ownedKnob, type TPackChoice } from './controlPack';
import { readStored, writeStored } from './graphStorage';

/**
 * What every dial in the app is drawn as: the flat skirt and cap it has had
 * since 2026-11-17 (`classic`, the app's own and what a new install wears),
 * or a knob from the Store (Ivan, 2026-12-12: "also sliders and knobs we
 * need them on store", "the basic ones stay, they have been like that
 * always"), drawn from its pack (`controlPack.ts`, `PackDial`). A look, not
 * a setting of the sound: kept in the window's own storage and chosen in
 * the titlebar menu's Controls (`ControlsPicker`), beside the sliders'
 * handle (`sliderHandle.ts`).
 */
export type TAppKnob = 'classic';
export type TKnobDesign = TAppKnob | TPackChoice;

/** The app's own. */
export const KNOB_DESIGNS: readonly TAppKnob[] = ['classic'];

/**
 * The amp keeps its own, as it keeps its own handle for the sliders: one
 * picker, remembered once for each mode, and the mode the window is in says
 * which one the dials wear (`applyKnobDesignScope`, from `App.tsx`).
 */
export type TKnobDesignScope = 'app' | 'player';

const KEYS: Record<TKnobDesignScope, string> = {
  app: 'fluideq.knobDesign',
  player: 'fluideq.knobDesign.player',
};

const DEFAULT_DESIGN: TAppKnob = 'classic';

/** A name the app no longer draws (a knob that left for the Store) is not a choice. */
const isKnobDesign = (value: string | null): value is TKnobDesign =>
  value === DEFAULT_DESIGN || (value !== null && isPackChoice(value));

const readDesign = (scope: TKnobDesignScope): TKnobDesign => {
  const stored = readStored(KEYS[scope]);
  return isKnobDesign(stored) ? stored : DEFAULT_DESIGN;
};

const chosen: Record<TKnobDesignScope, TKnobDesign> = {
  app: readDesign('app'),
  player: readDesign('player'),
};

let scope: TKnobDesignScope = 'app';

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

// A pack's knob is worn once the Store has the account's packs, and the
// app's own the moment it has not.
watchLookStore(notify);

/**
 * The window has become the app or the amp: wear that one's choice. Called
 * with the theme's own scope (`App.tsx`); nothing is written down here.
 */
export const applyKnobDesignScope = (next: TKnobDesignScope) => {
  if (next === scope) {
    return;
  }
  scope = next;
  notify();
};

export const setKnobDesign = (next: TKnobDesign) => {
  if (next === chosen[scope]) {
    return;
  }
  chosen[scope] = next;
  writeStored(KEYS[scope], next);
  notify();
};

/** Back to the app's own knob, from a pack's (`WornLooksSection`). */
export const takeOffKnobDesign = () => setKnobDesign(DEFAULT_DESIGN);

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/**
 * The look the window wears now: its mode's own choice, or the app's own
 * knob in place of a pack the account has not got. The choice is kept, so
 * the pack's knob comes back the moment the Store says it is there.
 */
export const getKnobDesign = (): TKnobDesign => {
  const choice = chosen[scope];
  return !isPackChoice(choice) || ownedKnob(choice) ? choice : DEFAULT_DESIGN;
};

/**
 * Read by every dial (`KnobView`), which is how the choice reaches them: a
 * dial is the app's own component or the Store's drawer, so there is
 * nothing for a stylesheet to switch on the root. It changes when somebody
 * picks another look, which is rarely.
 */
export const useKnobDesign = () =>
  useSyncExternalStore(subscribe, getKnobDesign, () => DEFAULT_DESIGN);
