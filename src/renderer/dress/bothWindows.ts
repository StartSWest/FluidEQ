/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  isKnobDesign,
  knobDesignsChosen,
  restoreKnobDesigns,
  type TKnobDesign,
} from '../utils/knobDesign';
import {
  isSliderHandle,
  restoreSliderHandles,
  sliderHandlesChosen,
  type TSliderHandle,
} from '../utils/sliderHandle';
import { restoreThemeShades, themeShadesChosen } from '../utils/theme';

/**
 * WHAT THE APP AND THE COMPACT PLAYER EACH CHOSE: Brightness, slider and
 * knob, the three a theme writes over in both at once. Whoever keeps a window
 * to give it back keeps them as chosen and not as the window in front draws
 * them: kept from the player and put back in both, the app was given the
 * player's, and a Store knob asked back while signed out came back as the
 * app's own.
 */
export interface IPerWindow<T> {
  app: T;
  player: T;
}
export interface IBothWindows {
  shade: IPerWindow<number>;
  slider: IPerWindow<TSliderHandle>;
  knob: IPerWindow<TKnobDesign>;
}

export const bothWindowsNow = (): IBothWindows => ({
  shade: themeShadesChosen(),
  slider: sliderHandlesChosen(),
  knob: knobDesignsChosen(),
});

/** Puts each window's own back, over what a theme wrote in both. */
export const restoreBothWindows = ({ shade, slider, knob }: IBothWindows) => {
  restoreThemeShades(shade);
  restoreSliderHandles(slider);
  restoreKnobDesigns(knob);
};

const pairOf = <T>(
  value: unknown,
  is: (each: unknown) => each is T,
): IPerWindow<T> | undefined =>
  typeof value === 'object' &&
  value !== null &&
  'app' in value &&
  'player' in value &&
  is(value.app) &&
  is(value.player)
    ? { app: value.app, player: value.player }
    : undefined;

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

/** Both windows as they were stored, or nothing where any of it is not one. */
export const readBothWindows = (value: unknown): IBothWindows | undefined => {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  const shade = pairOf('shade' in value ? value.shade : undefined, isNumber);
  const slider = pairOf(
    'slider' in value ? value.slider : undefined,
    isSliderHandle,
  );
  const knob = pairOf('knob' in value ? value.knob : undefined, isKnobDesign);
  return shade && slider && knob ? { shade, slider, knob } : undefined;
};
