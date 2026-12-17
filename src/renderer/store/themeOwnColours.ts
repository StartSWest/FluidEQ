/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { lookPackName } from '../../common/lookPack';
import { useTranslation } from '../utils/I18nContext';
import { setThemeShadeInBothWindows, useThemeShade } from '../utils/theme';
import {
  setWindowTint,
  setWindowTintColour,
  setWindowTintSecondary,
  useWindowTint,
  useWindowTintColour,
  useWindowTintSecondary,
} from '../utils/windowTint';
import { ownedLookPack, useLookStore } from './lookStoreState';
import { tintOf } from './themePutOn';
import { useWornLooks } from './wornLooks';

/** The worn theme's own Brightness and Tint, and whether the window still wears them. */
export interface IThemeOwnColours {
  /** The theme's name, in the window's language. */
  name: string;
  /** Whether the window's Brightness is the theme's own. */
  isOwnShade: boolean;
  /** Whether the window's Tint is the theme's own. */
  isOwnTint: boolean;
  /** Puts the theme's own Brightness back, in both windows as wearing it does. */
  restoreShade: () => void;
  /** Puts the theme's own Tint back: its colours, or the window's own where it brings none. */
  restoreTint: () => void;
}

/**
 * A worn theme's Brightness and Tint, to go back to (Ivan, 2026-12-15, the
 * main menu's look column with a theme worn, Brightness and Tint circled:
 * "allow to restore tint and brightness from original applied theme").
 * Putting a theme on sets both (`wornLooks.ts`, `applyTheme`); moved, the
 * theme's own were gone until it was taken off and put on again. Nothing
 * with no theme worn: the window's own colours are its first launch's,
 * which taking a theme off already puts back.
 */
const useThemeOwnColours = (): IThemeOwnColours | undefined => {
  const { locale } = useTranslation();
  const { theme } = useWornLooks();
  // Subscribed for its changes: the pack is read from the store's state.
  useLookStore();
  const shade = useThemeShade();
  const hue = useWindowTint();
  const colour = useWindowTintColour();
  const second = useWindowTintSecondary();
  const pack = ownedLookPack(theme);
  const recipe = pack?.theme;
  if (!pack || !recipe) {
    return undefined;
  }
  const tint = tintOf(pack);
  // As `setWindowTintColour` stores them: lower case, the hue whole.
  // And its second colour where it brings one; one it leaves out is the
  // window's own whatever it is.
  const isOwnFirst = tint
    ? colour === tint.tint.toLowerCase() &&
      hue === ((Math.round(tint.hue) % 360) + 360) % 360
    : colour === undefined && hue === undefined;
  const isOwnTint =
    isOwnFirst &&
    (recipe.tintSecond === undefined || second === recipe.tintSecond);
  return {
    name: lookPackName(pack.names, locale),
    isOwnShade: shade === recipe.shade,
    isOwnTint,
    restoreShade: () => setThemeShadeInBothWindows(recipe.shade),
    restoreTint: () => {
      if (tint) {
        setWindowTintColour(tint.tint, tint.hue);
      } else {
        setWindowTint(undefined);
      }
      if (recipe.tintSecond) {
        setWindowTintSecondary(recipe.tintSecond);
      }
    },
  };
};

export default useThemeOwnColours;
