import type { ReactNode } from 'react';
import type { TranslationKey } from 'common/i18n';
import {
  MAX_GALLERY_QUERY,
  type TGallerySort,
  type TPlusCategory,
} from 'common/plusGallery';
import Glyph from '../community/Glyph';
import { useTranslation } from '../utils/I18nContext';
import GalleryCategoryPicker from './GalleryCategoryPicker';
import GallerySortMenu, { type IGallerySortItem } from './GallerySortMenu';
import type { TListApp } from './galleryListApp';
import { useBrowseCounts, useGalleryServerViews } from './galleryStore';
import type { IBrowseFilters } from './plusNavigation';

/** The orders every server answers, side by side as they always were. */
const BASIC_SORTS = ['liked', 'week', 'new'] as const;

/**
 * Which app's scenes: both, FluidEQ's (the gallery's own, as it always
 * opened), FluidWallpapers'. The apps' names are never translated.
 */
const APPS: readonly { app: TListApp | undefined; name?: string }[] = [
  { app: 'all' },
  { app: undefined, name: 'FluidEQ' },
  { app: 'wallpaper', name: 'FluidWallpapers' },
];

const SORT_KEYS: Record<(typeof BASIC_SORTS)[number], TranslationKey> = {
  liked: 'plus.gallery.sort.liked',
  week: 'plus.gallery.sort.week',
  new: 'plus.gallery.sort.new',
};

interface IGalleryToolbarProps {
  filters: IBrowseFilters;
  onFilters: (filters: IBrowseFilters) => void;
  /** Opens the member's own scenes. */
  onMine: () => void;
  /**
   * How many scenes that page holds (`useMyScenesCount`): `null` while it is
   * asked, its room kept so the button does not grow when it arrives;
   * absent, no count at all (signed out, or Help's drawing).
   */
  mineCount?: number | null;
  /** "Not mine yet" is offered only to somebody signed in. */
  signedIn?: boolean;
  /**
   * What stands at the end of the search's row: Create scene (Ivan,
   * 2026-12-16: "move to top right inside galery"), on the row's right, never
   * under it.
   */
  action?: ReactNode;
}

/**
 * The gallery's search, its sort, the way to the member's own scenes, and a
 * chip per category over the cards (`GalleryView`).
 *
 * Its own component, handed the filters rather than reading them, because
 * Help draws it too, over made-up scenes (`help/live/plusFigures`).
 */
export default function GalleryToolbar({
  filters,
  onFilters,
  onMine,
  mineCount,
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
    <>
      <div className="gallery-toolbar">
        <div className="gallery-search">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="7" cy="7" r="4.5" />
            <path d="M10.5 10.5L14 14" />
          </svg>
          <input
            type="search"
            value={filters.text}
            maxLength={MAX_GALLERY_QUERY}
            placeholder={t('plus.gallery.search')}
            aria-label={t('plus.gallery.search')}
            onChange={(event) =>
              onFilters({ ...filters, text: event.target.value })
            }
          />
        </div>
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
        {action}
      </div>

      {/* The categories behind one key with its panel, and which app's
          scenes, on one line whatever the width (Ivan, 2026-12-16: "that bar
          in the top is not maintainable"; "B boton y panel"). */}
      <div className="gallery-filters">
        <GalleryCategoryPicker
          category={filters.category}
          counts={counts}
          onPick={pickCategory}
        />
        <div
          className="segmented gallery-apps"
          role="group"
          aria-label={t('plus.gallery.app')}
        >
          {APPS.map(({ app, name }) => (
            <button
              key={app ?? 'fluideq'}
              type="button"
              className={`segmented__option${filters.app === app ? ' is-selected' : ''}`}
              aria-pressed={filters.app === app}
              onClick={() => onFilters({ ...filters, app })}
            >
              {name ?? t('plus.gallery.all')}
            </button>
          ))}
        </div>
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
              onClick={() =>
                onFilters({ ...filters, notMine: !filters.notMine })
              }
            >
              {filters.notMine && <Glyph name="check" />}
              {t('plus.gallery.notMine')}
            </button>
          </div>
        )}
        {/* Your scenes, at the filters' end on the right (Ivan, 2026-12-01:
            "Your Scenes, pone a la misma línea de los filtros, pero a la
            derecha"). */}
        <span className="gallery-toolbar__own">
          <button
            type="button"
            className="library-hero__button"
            onClick={onMine}
          >
            <Glyph name="upload" className="library-hero__glyph" />
            {t('plus.gallery.mine')}
            {/* The space is for the button's name ("Your scenes 4"); a flex
                row draws none. */}
            {typeof mineCount === 'number' && ' '}
            {mineCount !== undefined && (
              <span
                className="gallery-toolbar__count"
                aria-hidden={mineCount === null || undefined}
              >
                {mineCount ?? ''}
              </span>
            )}
          </button>
        </span>
      </div>
    </>
  );
}
