/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IThemeRecipe } from '../../common/lookPack';
import {
  DARK_END_SHADE,
  THEME_SHADE_MAX,
  THEME_SHADE_MIN,
  clampThemeShade,
} from './themeShade';

/**
 * THE SIDE OF BRIGHTNESS A WORN THEME KEEPS THE WINDOW ON (Ivan, 2026-12-16,
 * Arcade at 100%, the whole window washed light: "some themes shall not
 * allow set light and some dark", then "each theme will decide if it allows
 * it and the app needs to enforce that to the user"). A theme says it in its
 * pack (`brightness`, `lookPack.ts`); the slider's two stretches meet at
 * `DARK_END_SHADE`, where the words change side (`themeShade.ts`), and a
 * dark theme keeps to the one below it, a light theme to the one above.
 */
export type TShadeSide = 'dark' | 'light' | 'both';

export interface IShadeRange {
  min: number;
  max: number;
}

export const shadeRangeOf = (side: TShadeSide): IShadeRange => {
  if (side === 'dark') {
    return { min: THEME_SHADE_MIN, max: DARK_END_SHADE };
  }
  if (side === 'light') {
    return { min: DARK_END_SHADE + 1, max: THEME_SHADE_MAX };
  }
  return { min: THEME_SHADE_MIN, max: THEME_SHADE_MAX };
};

/** `shade` on the slider, kept on `side`: the nearest end of it where it is off. */
export const shadeOnSide = (shade: number, side: TShadeSide): number => {
  const { min, max } = shadeRangeOf(side);
  return Math.min(max, Math.max(min, clampThemeShade(shade)));
};

/**
 * The side a theme keeps to. A theme whose own Brightness stands off the
 * side it names contradicts itself, and keeps none: putting it on could
 * never show the window it was made in.
 */
export const shadeSideOf = (recipe: IThemeRecipe | undefined): TShadeSide => {
  const side = recipe?.brightness;
  if (!recipe || side === undefined) {
    return 'both';
  }
  return shadeOnSide(recipe.shade, side) === clampThemeShade(recipe.shade)
    ? side
    : 'both';
};
