/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import { readStored, writeStored } from './graphStorage';
import { subscribeRoot } from './theme';

/**
 * Whose pane the sliders stand in (Ivan, 2026-12-13: "the slider pane brings
 * its texture too, user can choose if to use its texture or the app one"):
 * the texture a Store slider brings with it, or the app's own open floor.
 * One choice for the app and the compact player alike (Ivan, 2026-12-18:
 * "fix also amp UI, when the slider bg setting is using own app we don't
 * show it"): each kept its own, so the app's own chosen in the window left
 * the compact player on the slider's texture, and nothing in the window said
 * the player had a choice of its own. The handle's size stays each one's.
 */
export type TSliderPane = 'pack' | 'app';

export const SLIDER_PANES: readonly TSliderPane[] = ['pack', 'app'];

const KEY = 'fluideq.sliderPane';

/** A slider bought with its pane is worn with it until somebody says otherwise. */
const DEFAULT_PANE: TSliderPane = 'pack';

/**
 * On the document's root, `data-slider-pane="app"` while the app's own is
 * chosen: a pack's pane is written for every window that has not said so
 * (`controlsPackCss.ts`), so a window that never chose is styled by nothing
 * new.
 */
const publish = (value: TSliderPane) => {
  if (typeof document === 'undefined') {
    return;
  }
  const { dataset } = document.documentElement;
  if (value === DEFAULT_PANE) {
    delete dataset.sliderPane;
  } else {
    dataset.sliderPane = value;
  }
};

let chosen: TSliderPane = readStored(KEY) === 'app' ? 'app' : DEFAULT_PANE;
publish(chosen);
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

export const setSliderPane = (next: TSliderPane) => {
  if (next === chosen) {
    return;
  }
  chosen = next;
  writeStored(KEY, next);
  publish(next);
  notify();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/**
 * Whether a worn Store slider lays its own face on the window's bands: one is
 * worn (`data-slider-cap`, set only while the account has it) and its pane
 * is kept rather than given up for the app's. Read off the root, which says
 * what the stylesheets draw.
 */
const sliderFaceShown = () => {
  const { dataset } = document.documentElement;
  return dataset.sliderCap !== undefined && dataset.sliderPane !== 'app';
};

export const useSliderFaceShown = () =>
  useSyncExternalStore(subscribeRoot, sliderFaceShown, () => false);

export const useSliderPane = () =>
  useSyncExternalStore(
    subscribe,
    () => chosen,
    () => DEFAULT_PANE,
  );
