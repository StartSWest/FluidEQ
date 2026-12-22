/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { lookPackName } from '../../common/lookPack';
import type { ILookListing } from '../../common/lookStore';
import MenuIcon from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import { addToShow, removeFromShow, useThemeShow } from './showStore';
import '../styles/FluidWallpapersPointers.scss';

/**
 * A theme put in the show or taken out, from its card on a shelf
 * (`place: 'card'`, at the picture's corner) and from its page. Any theme,
 * the account's or not: one it does not have waits in the show, marked, and
 * says there how to get it.
 */
export default function ThemeShowAdd({
  look,
  place,
}: {
  look: ILookListing;
  place: 'card' | 'page';
}) {
  const { t, locale } = useTranslation();
  const isIn = useThemeShow().items.some(({ id }) => id === look.id);
  const name = lookPackName(look.names, locale);
  const words =
    place === 'card' ? t('themeShow.card.add') : t('themeShow.page.add');
  return (
    <button
      type="button"
      className={`${
        place === 'card' ? 'theme-show-add' : 'button small subtle'
      }${isIn ? ' is-in' : ''}`}
      aria-pressed={isIn}
      aria-label={t('themeShow.addName', { name })}
      onClick={() =>
        isIn
          ? removeFromShow(look.id)
          : addToShow({ id: look.id, names: look.names })
      }
    >
      <MenuIcon name={isIn ? 'check' : 'plus'} />
      {isIn ? t('themeShow.in') : words}
    </button>
  );
}
