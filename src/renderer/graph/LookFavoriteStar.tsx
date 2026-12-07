/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import MenuIcon from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import { toggleLookFavorite } from '../utils/lookFavorites';

interface ILookFavoriteStarProps {
  /**
   * What the star is kept under: a scene's id, or a style's form
   * (`favoriteKeyOfStyle`), which outlives its palette.
   */
  favoriteKey: string;
  name: string;
  starred: boolean;
  /**
   * A Tab stop only on the tile the keyboard or the pointer is on, as the
   * grid's picks are one Tab stop between them: forty stars to Tab past is
   * no way past the grid. Arrows reach a tile, Tab its star.
   */
  tabbable: boolean;
}

/**
 * A look's star in the picker (`lookFavorites.ts`): beside the tile's pick,
 * never inside it - a button in a button is no control at all, and starring
 * a look must not play it. Over the picture only while the tile has the
 * pointer or the keyboard, and always once starred, so the Favorites a
 * listener chose can be picked out of the grid at a glance; at the end of
 * the row in Details. Filled when on, as the Library's own favourite star.
 */
export default function LookFavoriteStar({
  favoriteKey,
  name,
  starred,
  tabbable,
}: ILookFavoriteStarProps) {
  const { t } = useTranslation();
  const label = starred
    ? t('graph.picker.unstar', { name })
    : t('graph.picker.star', { name });
  // The spot lies over the picture exactly (`_lookPickerTiles.scss`), so the
  // star finds the picture's corner whatever the tile's width; the corners
  // it does not take are the flags', the trash can's and "Playing"'s.
  return (
    <span className="look-picker__star-spot">
      <button
        type="button"
        className={`look-picker__star${starred ? ' is-on' : ''}`}
        aria-pressed={starred}
        aria-label={label}
        title={label}
        tabIndex={tabbable ? 0 : -1}
        onClick={(event) => {
          event.stopPropagation();
          toggleLookFavorite(favoriteKey);
        }}
      >
        <MenuIcon name="star" className="look-picker__star-icon" />
      </button>
    </span>
  );
}
