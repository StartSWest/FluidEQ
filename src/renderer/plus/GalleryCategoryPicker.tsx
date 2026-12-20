/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState } from 'react';
import {
  PLUS_CATEGORIES,
  type TCategoryCounts,
  type TPlusCategory,
} from 'common/plusGallery';
import Chevron from '../icons/Chevron';
import useChatPopover from '../studio/chat/useChatPopover';
import { useTranslation } from '../utils/I18nContext';
import AnchoredMenu from '../widgets/AnchoredMenu';
import CategoryMark from './CategoryMark';
import { categoryKey } from './GalleryParts';

/**
 * The gallery's categories behind one key (Ivan, 2026-12-16: "better
 * categories filter like the ones with icons we have in wallpapers but also
 * a better way to pick them because that bar in the top is not
 * maintainable"; his pick, "B boton y panel"). The key shows the chosen
 * category's mark and name; it opens a panel of all twenty-two, each with
 * its mark and how many scenes the list holds of it, a search for a name,
 * and All. One line in the toolbar however many categories there are; one
 * with none in the list is dimmed, never taken away, so the panel keeps its
 * shape. Counts are shown where the catalog on this computer said them.
 */
export default function GalleryCategoryPicker({
  category,
  counts,
  onPick,
}: {
  category: TPlusCategory | undefined;
  counts: TCategoryCounts | undefined;
  onPick: (category: TPlusCategory | undefined) => void;
}) {
  const { t, locale } = useTranslation();
  const menu = useChatPopover();
  const [find, setFind] = useState('');
  const folded = find.trim().toLocaleLowerCase(locale);
  const shown = PLUS_CATEGORIES.filter(
    (each) =>
      !folded ||
      t(categoryKey(each)).toLocaleLowerCase(locale).includes(folded),
  );
  const count = new Intl.NumberFormat(locale);
  const pick = (next: TPlusCategory | undefined) => {
    menu.close();
    setFind('');
    onPick(next);
  };
  return (
    <>
      <button
        ref={menu.setAnchor}
        type="button"
        className={`gallery-category${category ? ' is-chosen' : ''}`}
        aria-haspopup="dialog"
        aria-expanded={menu.isOpen}
        onClick={menu.toggle}
      >
        {category && (
          <CategoryMark
            category={category}
            className="category-mark gallery-category__mark"
          />
        )}
        <span className="gallery-category__name">
          {category
            ? t(categoryKey(category))
            : t('plus.gallery.allCategories')}
        </span>
        <Chevron />
      </button>
      <AnchoredMenu
        anchor={menu.anchor}
        isOpen={menu.isOpen}
        role="dialog"
        className="gallery-categories"
        ariaLabel={t('plus.gallery.categories')}
        align="left"
      >
        <div className="gallery-categories__head">
          <input
            type="search"
            className="gallery-categories__find"
            value={find}
            placeholder={t('plus.gallery.findCategory')}
            aria-label={t('plus.gallery.findCategory')}
            onChange={(event) => setFind(event.target.value)}
          />
          <button
            type="button"
            className="button small subtle"
            aria-pressed={!category}
            onClick={() => pick(undefined)}
          >
            {t('plus.gallery.all')}
          </button>
        </div>
        <div className="gallery-categories__grid">
          {shown.map((each) => {
            const held = counts?.[each];
            return (
              <button
                key={each}
                type="button"
                className={`gallery-categories__item${held === 0 ? ' is-empty' : ''}`}
                aria-pressed={category === each}
                onClick={() => pick(category === each ? undefined : each)}
              >
                <CategoryMark category={each} />
                <span className="gallery-categories__name">
                  {t(categoryKey(each))}
                </span>
                {held !== undefined && (
                  <span className="gallery-categories__count">
                    {count.format(held)}
                  </span>
                )}
              </button>
            );
          })}
          {shown.length === 0 && (
            <p className="gallery-categories__none">
              {t('plus.gallery.noCategory')}
            </p>
          )}
        </div>
      </AnchoredMenu>
    </>
  );
}
