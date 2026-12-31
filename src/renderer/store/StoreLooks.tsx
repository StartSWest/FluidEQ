/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { TranslationKey } from 'common/i18n/en';
import {
  lookIsOut,
  lookIsTheirs,
  type ILookListing,
  type TLookListingKind,
} from '../../common/lookStore';
import { anyLiked, mostLikedFirst } from '../../common/lookLikes';
import { lookMatches, lookQueryWords } from '../../common/lookSearch';
import { lookItem } from '../../common/storeSteps';
import Glyph from '../community/Glyph';
import GalleryEmpty from '../plus/GalleryEmpty';
import { useGalleryNotice, type IGalleryNotice } from '../plus/galleryActions';
import GallerySearch from '../plus/GallerySearch';
import PlusToastStack from '../plus/PlusToastStack';
import { openPlusPlace } from '../plus/plusNavigation';
import SaleFrom from '../plus/saleFrom';
import { useTranslation } from '../utils/I18nContext';
import FeaturedFront, { type IFeaturedShelf } from './FeaturedFront';
import { GhostCard } from '../plus/GallerySkeleton';
import LookPage from './LookPage';
import LookCard from './LookCard';
import LooksPlusBand, { plusBandShows } from './LooksPlusBand';
import { useLookStandings } from './lookStandings';
import ShelfParade from './ShelfParade';
import ShelfSort, { type TShelfOrder } from './ShelfSort';
import {
  useBoughtScenes,
  YoursKindFilter,
  YoursShelf,
  yoursKinds,
  type TYoursFilter,
} from './StoreYours';
import {
  askWhenWindowReturns,
  clearLookPageRequest,
  openLookStore,
  refreshLookStore,
  useLookStore,
  useRequestedLook,
  useStoreRailVisit,
} from './lookStoreState';
import '../styles/Gallery.scss';

/** The Store's own places: what is featured, a shelf for each kind, and the account's. */
export const STORE_LOOK_PLACES = [
  'featured',
  'graphs',
  'knobs',
  'sliders',
  'waves',
  'meters',
  'rack',
  'theme',
  'yours',
] as const;
export type TStoreLookPlace = (typeof STORE_LOOK_PLACES)[number];

export const isStoreLookPlace = (place: string): place is TStoreLookPlace =>
  STORE_LOOK_PLACES.some((candidate) => candidate === place);

/**
 * The places with a search at the top right of their head: each kind's shelf
 * (Ivan, 2026-12-17: "Put the search bar on the top right") and Yours ("We
 * need a search on the yours to that page"). Featured is rows of every kind,
 * and has none.
 */
const SEARCHED: readonly TStoreLookPlace[] = [
  'graphs',
  'knobs',
  'sliders',
  'waves',
  'meters',
  'rack',
  'theme',
  'yours',
];

/**
 * Each shelf by the kind of look it holds, as the server names it. A kind
 * this app has no drawer for yet is simply not in its listing (it keeps only
 * kinds it draws), so its shelf says the looks are on their way until a
 * FluidEQ that draws them lists them.
 */
const SHELF_KIND: Readonly<
  Record<Exclude<TStoreLookPlace, 'featured' | 'yours'>, TLookListingKind>
> = {
  graphs: 'graph',
  knobs: 'knob',
  sliders: 'slider',
  waves: 'wave',
  meters: 'meter',
  rack: 'rack',
  theme: 'theme',
};
const SHELF_KINDS: readonly string[] = Object.values(SHELF_KIND);

/** The shelf a look of `kind` stands on; Yours for one of a kind this app has none for. */
export const shelfOfKind = (kind: string): TStoreLookPlace =>
  (Object.keys(SHELF_KIND) as (keyof typeof SHELF_KIND)[]).find(
    (place) => SHELF_KIND[place] === kind,
  ) ?? 'yours';

const HEAD: Record<
  TStoreLookPlace,
  { title: TranslationKey; lead: TranslationKey }
> = {
  featured: {
    title: 'lookStore.featured.title',
    lead: 'lookStore.place.featured.blurb',
  },
  graphs: { title: 'lookStore.place.graphs', lead: 'lookStore.graphs.lead' },
  knobs: { title: 'lookStore.place.knobs', lead: 'lookStore.knobs.lead' },
  sliders: { title: 'lookStore.place.sliders', lead: 'lookStore.sliders.lead' },
  waves: { title: 'lookStore.place.waves', lead: 'lookStore.waves.lead' },
  meters: { title: 'lookStore.place.meters', lead: 'lookStore.meters.lead' },
  rack: { title: 'lookStore.place.rack', lead: 'lookStore.rack.lead' },
  theme: { title: 'lookStore.place.theme', lead: 'lookStore.theme.lead' },
  yours: { title: 'lookStore.yours.title', lead: 'lookStore.yours.lead' },
};

/**
 * The looks a place lists: a shelf, what is sold and what the account may
 * wear (Plus's included); Yours, only what the account owns, bought with
 * credits or given (Ivan, 2026-12-17: "for users that have Plus, yours is
 * only the ones they purchased via coins"). An administrator owns every look
 * by the server's rule, so theirs lists them all.
 */
const shownIn = (
  place: TStoreLookPlace,
  listing: ILookListing[],
  plusMember: boolean,
): ILookListing[] => {
  if (place === 'yours') {
    const now = Date.now();
    return listing.filter((look) => look.owned && lookIsOut(look, now));
  }
  const drawn = listing.filter(({ kind }) => SHELF_KINDS.includes(kind));
  if (place === 'featured') {
    return drawn.filter(({ onSale }) => onSale);
  }
  const kind = SHELF_KIND[place];
  return drawn.filter(
    (look) =>
      look.kind === kind &&
      (look.onSale || lookIsTheirs(look, plusMember, Date.now())),
  );
};

/** Placeholder cards a shelf shows while its looks are on their way. */
const LOADING_CARDS = 8;

/** How many more of its kind a look's page shows under it. */
const MORE = 4;

/**
 * Featured's rows of looks, in the order of the mockup Ivan was shown: the
 * whole window first, then the controls, the graph and the DSP's cards.
 */
// Every kind the Store sells has its row on Featured, the top wave and the
// meter too (2026-12-14), after the controls they stand beside in the window.
const FRONT_SHELVES = [
  'theme',
  'knobs',
  'sliders',
  'waves',
  'meters',
  'graphs',
  'rack',
] as const;

/** Before the Store sells a look: said plainly, with the way to the scenes it has now. */
function Coming() {
  const { t } = useTranslation();
  return (
    <div className="look-coming">
      <span className="look-coming__mark" aria-hidden="true">
        <Glyph name="store" />
      </span>
      <h3>{t('lookStore.coming.title')}</h3>
      <p>{t('lookStore.coming.body')}</p>
      <button
        type="button"
        className="button small"
        onClick={() => openPlusPlace('visualizers')}
      >
        {t('lookStore.coming.scenes')}
      </button>
    </div>
  );
}

/**
 * The Store's own places (Ivan, 2026-12-11/12): Featured, DSP skins, window
 * themes, and the looks the account has. Every look is the server's; until
 * it sells one, each place says so and points at the scenes.
 */
export default function StoreLooks({ place }: { place: TStoreLookPlace }) {
  const { t, locale } = useTranslation();
  // A search belongs to the page it was typed on: another shelf opens unsearched.
  const [search, setSearch] = useState<{
    place: TStoreLookPlace;
    text: string;
  }>({ place, text: '' });
  const query = search.place === place ? search.text : '';
  const words = lookQueryWords(query);
  // Yours' kind, as the search is kept: while Yours is the page, every kind
  // again once another page was opened.
  const [kindPick, setKindPick] = useState<{
    place: TStoreLookPlace;
    value: TYoursFilter;
  }>({ place, value: 'all' });
  const yoursFilter = kindPick.place === place ? kindPick.value : 'all';
  // How the shelves are ordered: the same on each while the Store is open.
  const [order, setOrder] = useState<TShelfOrder>('liked');
  const standings = useLookStandings();
  const notice = useGalleryNotice();
  const bought = useBoughtScenes();
  const { known, listing, failure, plusMember } = useLookStore();
  // A page belongs to the rail's visit it was opened in (`useStoreRailVisit`).
  const visit = useStoreRailVisit();
  const [page, setPage] = useState<{ id: string; visit: number }>();
  const open = page?.visit === visit ? page.id : undefined;
  const setOpen = (id: string | undefined) =>
    setPage(id === undefined ? undefined : { id, visit });
  const scroller = useRef<HTMLDivElement>(null);
  // A page opened from another page's foot starts at its top.
  useLayoutEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [open]);
  // Mounted once for all the shelves, so this is the Store being opened;
  // while it stays open it asks again as the window comes back.
  useEffect(() => {
    openLookStore();
    return askWhenWindowReturns();
  }, []);
  const requested = useRequestedLook();
  // A page asked for from elsewhere (a new look's notice) opens once the
  // listing holds it.
  useEffect(() => {
    if (requested && listing.some(({ id }) => id === requested)) {
      setPage({ id: requested, visit });
      clearLookPageRequest();
    }
  }, [requested, listing, visit]);
  const looks = shownIn(place, listing, plusMember);
  // Until the listing comes the orders hold their place; a server from before
  // likes (premium 0216) has none to order by, and the shelf is as it was.
  const isShelf = place !== 'featured' && place !== 'yours';
  const isSorted =
    isShelf && (!known || looks.some(({ likes }) => likes !== undefined));
  const isByLikes = place === 'featured' && anyLiked(looks, standings);
  const kinds = place === 'yours' ? yoursKinds(looks, bought) : [];
  const filter = kinds.some((kind) => kind === yoursFilter)
    ? yoursFilter
    : 'all';
  const opened =
    open === undefined ? undefined : listing.find(({ id }) => id === open);

  // What a heart or a scene's card said back, on every page of the Store.
  const toasts = (
    <PlusToastStack<IGalleryNotice>
      sources={{ gallery: notice }}
      text={(entry) => t(entry.key, entry.vars)}
    />
  );

  if (opened) {
    // More of its kind under it: what is sold or the account's, newest first.
    const now = Date.now();
    const more = listing
      .filter(
        (look) =>
          look.kind === opened.kind &&
          look.id !== opened.id &&
          (look.onSale || lookIsTheirs(look, plusMember, now)),
      )
      .slice(0, MORE);
    const shelf = shelfOfKind(opened.kind);
    return (
      <div className="gallery-visualizers look-store" ref={scroller}>
        <SaleFrom place="look-page" item={lookItem(opened.id)}>
          <LookPage
            key={opened.id}
            look={opened}
            onBack={() => setOpen(undefined)}
            onOpen={setOpen}
          />
        </SaleFrom>
        {more.length > 0 && (
          <section className="look-more">
            <h3 className="look-more__title">{t(HEAD[shelf].title)}</h3>
            <div className="gallery-grid gallery-grid--row">
              {more.map((look) => (
                <LookCard key={look.id} look={look} onOpen={setOpen} />
              ))}
            </div>
          </section>
        )}
        {toasts}
      </div>
    );
  }

  let content;
  if (!known) {
    // Cards still on their way, in the shape of the cards that replace them,
    // so a shelf reads as filling and not as empty.
    content = (
      <div
        className="gallery-grid look-store__grid"
        role="status"
        aria-label={t('store.loading')}
      >
        {Array.from({ length: LOADING_CARDS }, (_, at) => (
          <GhostCard key={at} />
        ))}
      </div>
    );
  } else if (
    failure !== undefined &&
    failure !== 'unavailable' &&
    listing.length === 0
  ) {
    content = (
      <div className="look-coming">
        <p role="alert">{t('lookStore.failed')}</p>
        <button
          type="button"
          className="button small subtle"
          onClick={() => refreshLookStore(true).catch(() => undefined)}
        >
          {t('lookStore.retry')}
        </button>
      </div>
    );
  } else if (place === 'featured') {
    // Featured holds scenes too: it has its rows even before any look sells.
    const shelves: IFeaturedShelf[] = FRONT_SHELVES.map((shelf) => ({
      place: shelf,
      kind: SHELF_KIND[shelf],
      title: HEAD[shelf].title,
      looks: shownIn(shelf, listing, plusMember),
    }));
    content = <FeaturedFront shelves={shelves} onOpen={setOpen} />;
  } else if (place === 'yours') {
    content = (
      <YoursShelf
        looks={looks}
        scenes={bought}
        filter={filter}
        words={words}
        query={query}
        onOpen={setOpen}
        onClear={() => setSearch({ place, text: '' })}
      />
    );
  } else if (looks.length === 0) {
    content = <Coming />;
  } else {
    // A kind's shelf: Plus at its head for somebody without it, its newest
    // for anybody else, then its cards.
    const kind = SHELF_KIND[place];
    let head: ReactNode = null;
    if (kind !== 'newer') {
      head = plusBandShows(plusMember, looks, Date.now()) ? (
        <LooksPlusBand kind={kind} looks={looks} onOpen={setOpen} />
      ) : (
        <ShelfParade kind={kind} looks={looks} onOpen={setOpen} />
      );
    }
    // The search narrows the cards only: the shelf's head stays where it
    // is, so typing never moves the page under the field.
    const ordered =
      isSorted && order === 'liked' ? mostLikedFirst(looks, standings) : looks;
    const found = ordered.filter((look) =>
      lookMatches(look.names, words, locale),
    );
    content = (
      <>
        {head}
        {found.length > 0 ? (
          <div className="gallery-grid look-store__grid">
            {found.map((look) => (
              <LookCard key={look.id} look={look} onOpen={setOpen} />
            ))}
          </div>
        ) : (
          <GalleryEmpty glyph="looks">
            <h2>{t('plus.gallery.empty.search', { query: query.trim() })}</h2>
            <button
              type="button"
              className="button small"
              onClick={() => setSearch({ place, text: '' })}
            >
              {t('lookStore.search.clear')}
            </button>
          </GalleryEmpty>
        )}
      </>
    );
  }

  return (
    <>
      <div className="gallery-pinned look-store__head">
        <div className="look-store__heading">
          <h2 className="look-store__title">{t(HEAD[place].title)}</h2>
          <p className="look-store__lead">
            {t(isByLikes ? 'lookStore.liked.lead' : HEAD[place].lead)}
          </p>
        </div>
        {place === 'yours' && (
          <YoursKindFilter
            kinds={kinds}
            value={filter}
            onPick={(value) => setKindPick({ place, value })}
          />
        )}
        {isSorted && <ShelfSort order={order} onPick={setOrder} />}
        {SEARCHED.includes(place) && (
          <GallerySearch
            value={query}
            label={t('lookStore.search')}
            onChange={(text) => setSearch({ place, text })}
          />
        )}
        {toasts}
      </div>
      <div className="gallery-visualizers look-store">{content}</div>
    </>
  );
}
