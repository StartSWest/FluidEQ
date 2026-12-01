import type { ReactNode } from 'react';
import type { TranslationKey } from 'common/i18n';
import {
  MAX_GALLERY_QUERY,
  PLUS_CATEGORIES,
  type TGallerySort,
  type TPlusCategory,
} from 'common/plusGallery';
import Glyph from '../community/Glyph';
import OverflowArrow from '../components/OverflowArrow';
import { useOverflowScroll } from '../utils/useOverflowScroll';
import { useTranslation } from '../utils/I18nContext';
import { categoryKey } from './GalleryParts';
import GallerySortMenu, { type IGallerySortItem } from './GallerySortMenu';
import { useGalleryServerKinds, useGalleryServerViews } from './galleryStore';
import { showsWallpapers, type IBrowseFilters } from './plusNavigation';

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
  /** Said at the top bar's end: what the desktop background is doing. */
  status?: ReactNode;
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
  status,
}: IGalleryToolbarProps) {
  const { t } = useTranslation();
  // The week's new and updated scenes, Most used and "Not mine yet" are
  // offered only once the server has shown it answers them.
  const views = useGalleryServerViews();
  // The live wallpapers, once the server has shown it knows a scene's type.
  const kinds = useGalleryServerKinds();
  const wallpapers = showsWallpapers(filters);
  const showNotMine = signedIn && (views || filters.notMine === true);
  const showWallpapers = kinds || filters.wallpapers !== undefined;
  // The categories that do not fit scroll, with the app's fade and round
  // arrows to them (as the Gaming Lab's filters), never cut without a word.
  const categoryScroll = useOverflowScroll(showNotMine || showWallpapers);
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
      ...(category ? { category } : {}),
      ...(filters.wallpapers === undefined
        ? {}
        : { wallpapers: filters.wallpapers }),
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
        {/* What the desktop background is doing, at the top bar's end
            (Ivan, 2026-12-01: "pon eso arriba, tope"): a row of its own under
            the filters left a band of empty bar over the cards. */}
        {status}
      </div>

      {/* The categories scroll sideways in their track where the bar is too
          narrow; the switches stand beside it, outside the scroll, so a
          filter that narrows the list is always in sight (at 900px and even
          1280px the track hid them past its end). */}
      <div className="gallery-filters">
        {categoryScroll.canScrollBack && (
          <OverflowArrow
            direction="back"
            onPress={() => categoryScroll.scrollBy(-1)}
          />
        )}
        <div
          ref={categoryScroll.ref}
          onScroll={categoryScroll.onScroll}
          className={`gallery-chips${
            categoryScroll.canScrollBack ? ' has-back' : ''
          }${categoryScroll.canScrollForward ? ' has-forward' : ''}`}
          role="group"
          aria-label={t('plus.gallery.categories')}
        >
          <button
            type="button"
            className="gallery-chip"
            aria-pressed={!filters.category}
            onClick={() => pickCategory(undefined)}
          >
            {t('plus.gallery.all')}
          </button>
          {PLUS_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              className="gallery-chip"
              aria-pressed={filters.category === category}
              onClick={() =>
                pickCategory(
                  filters.category === category ? undefined : category,
                )
              }
            >
              {t(categoryKey(category))}
            </button>
          ))}
        </div>
        {categoryScroll.canScrollForward && (
          <OverflowArrow
            direction="forward"
            onPress={() => categoryScroll.scrollBy(1)}
          />
        )}
        {showNotMine || showWallpapers ? (
          <div className="gallery-switches">
            {/* Beside the categories, not among the orders: it narrows whatever
                order and category are chosen, rather than being one more way to
                order them. Only for somebody signed in: there is nothing of
                theirs to compare with otherwise. Always there while it is on,
                whatever the server has shown yet: a filter applied is a filter
                shown, or an empty list has nothing on screen to explain it. */}
            {showNotMine && (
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
            )}
            {/* The live wallpapers made in FluidWallpapers, beside the scenes
                made for FluidEQ (fluideq-premium 0130). A switch like "Not mine
                yet", for the same reason: it narrows whatever else is chosen.
                Offered once the server has shown it knows a scene's type, and
                always while it is not where a visit opens it. */}
            {showWallpapers && (
              <button
                type="button"
                className="gallery-chip gallery-chip--switch"
                aria-pressed={wallpapers}
                title={t('plus.gallery.wallpapersHint')}
                onClick={() =>
                  onFilters({ ...filters, wallpapers: !wallpapers })
                }
              >
                {wallpapers && <Glyph name="check" />}
                {t('plus.gallery.wallpapers')}
              </button>
            )}
          </div>
        ) : null}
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
