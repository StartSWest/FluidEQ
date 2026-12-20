/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import { readStored, writeStored } from './graphStorage';

/**
 * How large the sliders' handles are drawn (Ivan, 2026-12-11: "we should
 * have like an extra size option just for the sliders"): a step smaller than
 * the app's own, the app's own, and two steps larger. Only the handle
 * changes; its travel, the scale beside it and the band it stands in stay as
 * they are (`SliderCaps.scss`). A look, kept in the window's own storage and
 * chosen in the titlebar menu's Controls beside the handle itself
 * (`ControlsPicker`, `sliderHandle.ts`).
 */
export type TSliderSize = 's' | 'm' | 'l' | 'xl';

export const SLIDER_SIZES: readonly TSliderSize[] = ['s', 'm', 'l', 'xl'];

/** The amp keeps its own, as it keeps its own handle. */
export type TSliderSizeScope = 'app' | 'player';

const KEYS: Record<TSliderSizeScope, string> = {
  app: 'fluideq.sliderSize',
  player: 'fluideq.sliderSize.player',
};

/** The size every handle has always had. */
const DEFAULT_SIZE: TSliderSize = 'm';

const isSliderSize = (value: string | null): value is TSliderSize =>
  SLIDER_SIZES.some((size) => size === value);

const readSize = (scope: TSliderSizeScope): TSliderSize => {
  const stored = readStored(KEYS[scope]);
  return isSliderSize(stored) ? stored : DEFAULT_SIZE;
};

/**
 * On the document's root, `data-slider-size`, where the stylesheets read it
 * for the EQ page's sliders and the amp's faders alike; absent at the app's
 * own size, so a window that never chose one is styled by nothing new.
 */
const publish = (value: TSliderSize) => {
  if (typeof document === 'undefined') {
    return;
  }
  const { dataset } = document.documentElement;
  if (value === DEFAULT_SIZE) {
    delete dataset.sliderSize;
  } else {
    dataset.sliderSize = value;
  }
};

const chosen: Record<TSliderSizeScope, TSliderSize> = {
  app: readSize('app'),
  player: readSize('player'),
};
let scope: TSliderSizeScope = 'app';
publish(chosen[scope]);
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

/** The window has become the app or the amp: wear that one's size. */
export const applySliderSizeScope = (next: TSliderSizeScope) => {
  if (next === scope) {
    return;
  }
  scope = next;
  publish(chosen[scope]);
  notify();
};

export const setSliderSize = (next: TSliderSize) => {
  if (next === chosen[scope]) {
    return;
  }
  chosen[scope] = next;
  writeStored(KEYS[scope], next);
  publish(next);
  notify();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useSliderSize = () =>
  useSyncExternalStore(
    subscribe,
    () => chosen[scope],
    () => DEFAULT_SIZE,
  );
