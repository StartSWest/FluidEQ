/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import { watchLookStore } from '../store/lookStoreState';
import {
  capNameOf,
  isPackChoice,
  ownedSlider,
  packIdOf,
  type TPackChoice,
} from './controlPack';
import { readStored, writeStored } from './graphStorage';

/**
 * What the EQ page's band sliders are held by: a round handle or a
 * rectangular fader cap (Ivan, 2026-09-26: "rec and circles for the
 * sliders", "user can change rec or circle there in menu settings"), the
 * app's own two, or a handle from the Store (2026-12-12: "also sliders and
 * knobs we need them on store", "the basic ones stay, they have been like
 * that always"), drawn from its pack (`controlPack.ts`). A look, not a
 * setting of the sound, so it is kept in the window's own storage and
 * chosen in the titlebar menu's Controls (`ControlsPicker`).
 */
export type TAppHandle = 'round' | 'rect';
export type TSliderHandle = TAppHandle | TPackChoice;

/** The app's own, in the order they have always stood. */
export const SLIDER_HANDLES: readonly TAppHandle[] = ['round', 'rect'];

/**
 * THE AMP KEEPS ITS OWN, as it keeps its own Brightness and Transparency
 * (Ivan, 2026-09-28: "the EQ knobs circle or rect setting need to be
 * different on amp and full app, each can have their own"): one picker,
 * remembered once for each mode, and the mode the window is in says which
 * one the root wears (`applySliderHandleScope`, from `App.tsx`).
 */
export type TSliderHandleScope = 'app' | 'player';

const KEYS: Record<TSliderHandleScope, string> = {
  app: 'fluideq.sliderHandle',
  player: 'fluideq.sliderHandle.player',
};

/**
 * What a new install starts on: the fader cap in the full app (Ivan,
 * 2026-09-26: "rect slider are the default when new app"), the round knob in
 * the amp (2026-09-29: "the amp player gets rounded slider knobs, not the
 * rectangle ones, and the app gets the rectangle ones by default"). Anybody
 * who has picked either keeps their pick.
 */
const DEFAULT_HANDLE: TAppHandle = 'rect';
const DEFAULT_PLAYER_HANDLE: TAppHandle = 'round';
const DEFAULTS: Record<TSliderHandleScope, TAppHandle> = {
  app: DEFAULT_HANDLE,
  player: DEFAULT_PLAYER_HANDLE,
};

/**
 * One of the app's two, or a pack's. A name the app no longer draws (one of
 * the handles that left for the Store on 2026-12-12) is not a choice, and
 * the window starts from its default.
 */
export const isSliderHandle = (value: unknown): value is TSliderHandle =>
  typeof value === 'string' &&
  (SLIDER_HANDLES.some((handle) => handle === value) || isPackChoice(value));

const readHandle = (scope: TSliderHandleScope): TSliderHandle => {
  const stored = readStored(KEYS[scope]);
  return isSliderHandle(stored) ? stored : DEFAULT_HANDLE;
};

/**
 * The amp's own pick, or — for somebody who picked one in the app before the
 * amp had a choice of its own — the app's, so nobody's amp changes shape on
 * the update that split them. Nothing picked anywhere is a new install, and
 * its amp starts round.
 */
const readPlayerHandle = (): TSliderHandle => {
  const stored = readStored(KEYS.player);
  if (isSliderHandle(stored)) {
    return stored;
  }
  const app = readStored(KEYS.app);
  return isSliderHandle(app) ? app : DEFAULT_PLAYER_HANDLE;
};

const chosen: Record<TSliderHandleScope, TSliderHandle> = {
  app: readHandle('app'),
  player: readPlayerHandle(),
};

let scope: TSliderHandleScope = 'app';

/**
 * What the window wears for a choice: a pack's handle while the account has
 * it, and the mode's own default otherwise. The choice itself is kept, so
 * the pack's handle comes back the moment the Store says it is there.
 */
const wornOf = (
  choice: TSliderHandle,
  inScope: TSliderHandleScope,
): TSliderHandle =>
  !isPackChoice(choice) || ownedSlider(choice) ? choice : DEFAULTS[inScope];

/**
 * On the document's root, which is where the stylesheets read it:
 * `data-slider-handle`, the box the handle is held by, which the band
 * sliders, the amp's faders and the graph's handles take their shape from
 * (`FrequencyBand.scss`, `_ampFaders.scss`, `App.scss`), and
 * `data-slider-cap`, the Store's handle drawn in that box, absent for the
 * app's own two (`SliderCaps.scss`, `controlsPackCss.ts`). The trees that
 * read them share no nearer ancestor. It changes when somebody picks
 * another look, which is rarely, so its restyle of the page is not a cost.
 */
let published: TSliderHandle | undefined;
const publish = () => {
  const worn = wornOf(chosen[scope], scope);
  if (worn === published || typeof document === 'undefined') {
    return;
  }
  published = worn;
  const { dataset } = document.documentElement;
  const slider = ownedSlider(worn);
  const id = packIdOf(worn);
  if (slider && id) {
    dataset.sliderHandle = slider.part.box;
    dataset.sliderCap = capNameOf(id);
  } else {
    dataset.sliderHandle = isPackChoice(worn) ? DEFAULTS[scope] : worn;
    delete dataset.sliderCap;
  }
};

publish();

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

// A pack's handle is worn once the Store has the account's packs, and the
// app's own the moment it has not.
watchLookStore(() => {
  publish();
  notify();
});

/**
 * The window has become the app or the amp: wear that one's choice. Called
 * with the theme's own scope (`App.tsx`); nothing is written down here.
 */
export const applySliderHandleScope = (next: TSliderHandleScope) => {
  if (next === scope) {
    return;
  }
  scope = next;
  publish();
  notify();
};

export const setSliderHandle = (next: TSliderHandle) => {
  if (next === chosen[scope]) {
    return;
  }
  chosen[scope] = next;
  writeStored(KEYS[scope], next);
  publish();
  notify();
};

/** Back to the app's own handle for this mode, from a pack's (`WornLooksSection`). */
export const takeOffSliderHandle = () => setSliderHandle(DEFAULTS[scope]);

/**
 * A WINDOW THEME DRESSES BOTH WINDOWS (Ivan, 2026-12-13: "each look need to
 * come with the amp version too"). The amp keeps its own choice when one is
 * made in it; a theme worn is the whole look in both, so it is written for
 * the app and the amp alike.
 */
export const setSliderHandleInBothWindows = (next: TSliderHandle) => {
  if (next === chosen.app && next === chosen.player) {
    return;
  }
  chosen.app = next;
  chosen.player = next;
  writeStored(KEYS.app, next);
  writeStored(KEYS.player, next);
  publish();
  notify();
};

/** Each window's own handle as chosen, drawn or not, for whoever keeps both. */
export const sliderHandlesChosen = (): Record<
  TSliderHandleScope,
  TSliderHandle
> => ({ ...chosen });

export const restoreSliderHandles = (
  kept: Record<TSliderHandleScope, TSliderHandle>,
) => {
  Object.assign(chosen, kept);
  writeStored(KEYS.app, kept.app);
  writeStored(KEYS.player, kept.player);
  publish();
  notify();
};

/**
 * A window theme taken off: in each window still wearing its handle, that
 * window's own default again. A window whose handle was changed since keeps
 * the change.
 */
export const takeOffSliderHandleWhereWorn = (choice: TSliderHandle) => {
  const worn = (['app', 'player'] as const).filter(
    (inScope) => chosen[inScope] === choice,
  );
  if (worn.length === 0) {
    return;
  }
  worn.forEach((inScope) => {
    chosen[inScope] = DEFAULTS[inScope];
    writeStored(KEYS[inScope], DEFAULTS[inScope]);
  });
  publish();
  notify();
};

/** Told each time it changes, or stops or starts being the account's. */
export const watchSliderHandle = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** The handle the window wears now: its mode's choice, or its default in place of a pack it has not got. */
export const getSliderHandle = () => wornOf(chosen[scope], scope);

export const useSliderHandle = () =>
  useSyncExternalStore(
    watchSliderHandle,
    getSliderHandle,
    () => DEFAULT_HANDLE,
  );

/**
 * The full app's handle whichever mode the window is in: the one the server
 * keeps as worn (`wornLooksReport.ts`), so turning into the amp, which
 * keeps its own, is not a handle put on.
 */
const getAppSliderHandle = () => wornOf(chosen.app, 'app');

export const useAppSliderHandle = () =>
  useSyncExternalStore(
    watchSliderHandle,
    getAppSliderHandle,
    () => DEFAULT_HANDLE,
  );
