import type { ReactNode } from 'react';
import type { TranslationKey } from 'common/i18n';
import type { TGallerySort, TPlusCategory } from 'common/plusGallery';
import Glyph from '../community/Glyph';
import { useTranslation } from '../utils/I18nContext';
import GalleryAppMenu from './GalleryAppMenu';
import GalleryCategoryPicker from './GalleryCategoryPicker';
import GallerySearch from './GallerySearch';
import GallerySortMenu, { type IGallerySortItem } from './GallerySortMenu';
import { useBrowseCounts, useGalleryServerViews } from './galleryStore';
import type { IBrowseFilters } from './plusNavigation';

/** The orders every server answers, side by side as they always were. */
const BASIC_SORTS = ['liked', 'week', 'new'] as const;

const SORT_KEYS: Record<(typeof BASIC_SORTS)[number], TranslationKey> = {
  liked: 'plus.gallery.sort.liked',
  week: 'plus.gallery.sort.week',
  new: 'plus.gallery.sort.new',
};

interface IGalleryToolbarProps {
  filters: IBrowseFilters;
  onFilters: (filters: IBrowseFilters) => void;
  /** "Not mine yet" is offered only to somebody signed in. */
  signedIn?: boolean;
  /**
   * What stands at the end of the row: Create scene with its menu, where the
   * member's own scenes are (`CreateSceneButton`), on the row's right.
   */
  action?: ReactNode;
}

/**
 * The gallery's bar, ONE line (Ivan, 2026-12-17, picking it from three:
 * "vamos a usar la 3"): the categories, which app's scenes, "Not mine
 * yet", the orders, then at the right the search and Create scene.
 *
 * Its own component, handed the filters rather than reading them, because
 * Help draws it too, over made-up scenes (`help/live/plusFigures`).
 */
export default function GalleryToolbar({
  filters,
  onFilters,
  signedIn = false,
  action,
}: IGalleryToolbarProps) {
  const { t } = useTranslation();
  // The week's new and updated scenes, Most used and "Not mine yet" are
  // offered only once the server has shown it answers them.
  const views = useGalleryServerViews();
  const showNotMine = signedIn && (views || filters.notMine === true);
  const counts = useBrowseCounts();
  const pick = (sort: TGallerySort) => onFilters({ ...filters, sort });

  const likedItems: IGallerySortItem[] = [
    {
      sort: 'liked',
      name: t('plus.gallery.sort.liked'),
      chosen: t('plus.gallery.sort.liked'),
    },
    {
      sort: 'added',
      name: t('plus.gallery.sort.added'),
      chosen: t('plus.gallery.sort.added'),
      hint: t('plus.gallery.sort.addedHint'),
    },
  ];
  const weekItems: IGallerySortItem[] = [
    {
      sort: 'week',
      name: t('plus.gallery.sort.weekLiked'),
      chosen: t('plus.gallery.sort.week'),
    },
    {
      sort: 'week-new',
      name: t('plus.gallery.sort.weekNew'),
      chosen: t('plus.gallery.sort.weekNewChosen'),
      hint: t('plus.gallery.sort.weekNewHint'),
    },
    {
      sort: 'week-updated',
      name: t('plus.gallery.sort.weekUpdated'),
      chosen: t('plus.gallery.sort.weekUpdatedChosen'),
      hint: t('plus.gallery.sort.weekUpdatedHint'),
    },
  ];
  const plain = (sort: (typeof BASIC_SORTS)[number]) => (
    <button
      key={sort}
      type="button"
      className={`segmented__option${filters.sort === sort ? ' is-selected' : ''}`}
      aria-pressed={filters.sort === sort}
      onClick={() => pick(sort)}
    >
      {t(SORT_KEYS[sort])}
    </button>
  );

  const pickCategory = (category: TPlusCategory | undefined) =>
    onFilters({
      sort: filters.sort,
      text: filters.text,
      ...(filters.notMine ? { notMine: true } : {}),
      ...(filters.app ? { app: filters.app } : {}),
      ...(category ? { category } : {}),
    });

  return (
    <div className="gallery-toolbar">
      {/* The categories behind one key with its panel (Ivan, 2026-12-16:
          "B boton y panel"), and which app's scenes behind another. */}
      <GalleryCategoryPicker
        category={filters.category}
        counts={counts}
        onPick={pickCategory}
      />
      <GalleryAppMenu
        app={filters.app}
        onPick={(app) => onFilters({ ...filters, app })}
      />
      {/* Beside the categories, not among the orders: it narrows whatever
          order and category are chosen, rather than being one more way to
          order them. Only for somebody signed in: there is nothing of
          theirs to compare with otherwise. Always there while it is on,
          whatever the server has shown yet: a filter applied is a filter
          shown, or an empty list has nothing on screen to explain it. */}
      {showNotMine && (
        <div className="gallery-switches">
          <button
            type="button"
            className="gallery-chip gallery-chip--switch"
            aria-pressed={filters.notMine === true}
            onClick={() => onFilters({ ...filters, notMine: !filters.notMine })}
          >
            {filters.notMine && <Glyph name="check" />}
            {t('plus.gallery.notMine')}
          </button>
        </div>
      )}
      <div
        className="segmented gallery-sorts"
        role="group"
        aria-label={t('plus.gallery.sort')}
      >
        {views ? (
          <>
            <GallerySortMenu
              items={likedItems}
              label={t('plus.gallery.sort.liked')}
              sort={filters.sort}
              onPick={pick}
            />
            <GallerySortMenu
              items={weekItems}
              label={t('plus.gallery.sort.week')}
              sort={filters.sort}
              onPick={pick}
            />
            {plain('new')}
          </>
        ) : (
          BASIC_SORTS.map(plain)
        )}
      </div>
      {/* At the top right, where every Plus page has its search (Ivan,
          2026-12-17), then Create scene with its menu. */}
      <GallerySearch
        value={filters.text}
        label={t('plus.gallery.search')}
        onChange={(text) => onFilters({ ...filters, text })}
      />
      {action}
    </div>
  );
}
