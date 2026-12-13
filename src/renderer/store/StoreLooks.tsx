/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useState } from 'react';
import type { TranslationKey } from 'common/i18n/en';
import { lookPackName } from '../../common/lookPack';
import { lookIsTheirs, type ILookListing } from '../../common/lookStore';
import Glyph from '../community/Glyph';
import { openPlusPlace } from '../plus/plusNavigation';
import { useTranslation } from '../utils/I18nContext';
import LookPage from './LookPage';
import { LookCard, LookPicture, LookTerms, kindKeyOf } from './LookParts';
import {
  clearLookPageRequest,
  openLookStore,
  refreshLookStore,
  useLookStore,
  useRequestedLook,
} from './lookStoreState';
import '../styles/Gallery.scss';

/** The Store's own places: what is featured, a shelf for each kind, and the account's. */
export const STORE_LOOK_PLACES = [
  'featured',
  'graphs',
  'knobs',
  'sliders',
  'rack',
  'theme',
  'yours',
] as const;
export type TStoreLookPlace = (typeof STORE_LOOK_PLACES)[number];

export const isStoreLookPlace = (place: string): place is TStoreLookPlace =>
  STORE_LOOK_PLACES.some((candidate) => candidate === place);

/**
 * Each shelf by the kind of look it holds, as the server names it. A kind
 * this app has no drawer for yet is simply not in its listing (it keeps only
 * kinds it draws), so its shelf says the looks are on their way until a
 * FluidEQ that draws them lists them.
 */
const SHELF_KIND: Readonly<
  Record<Exclude<TStoreLookPlace, 'featured' | 'yours'>, string>
> = {
  graphs: 'graph',
  knobs: 'knob',
  sliders: 'slider',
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
    lead: 'lookStore.featured.lead',
  },
  graphs: { title: 'lookStore.place.graphs', lead: 'lookStore.graphs.lead' },
  knobs: { title: 'lookStore.place.knobs', lead: 'lookStore.knobs.lead' },
  sliders: { title: 'lookStore.place.sliders', lead: 'lookStore.sliders.lead' },
  rack: { title: 'lookStore.place.rack', lead: 'lookStore.rack.lead' },
  theme: { title: 'lookStore.place.theme', lead: 'lookStore.theme.lead' },
  yours: { title: 'lookStore.yours.title', lead: 'lookStore.yours.lead' },
};

/** The looks a place lists: what is sold, and what the account has, Plus's included. */
const shownIn = (
  place: TStoreLookPlace,
  listing: ILookListing[],
  plusMember: boolean,
): ILookListing[] => {
  if (place === 'yours') {
    const now = Date.now();
    return listing.filter((look) => lookIsTheirs(look, plusMember, now));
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
 * The newest look, as the shelf's first card at twice the size: two
 * columns and two rows of the same grid, the rest beside and under it.
 * It was a pane of its own across the whole Store, and on a wide window
 * that was one look over half the screen with every other one under the
 * fold (Ivan, 2026-12-13: "make top feature smaller is too big").
 */
function Hero({
  look,
  onOpen,
}: {
  look: ILookListing;
  onOpen: (id: string) => void;
}) {
  const { t, locale } = useTranslation();
  const name = lookPackName(look.names, locale);
  const kindKey = kindKeyOf(look.kind);
  return (
    <section className="look-hero">
      <button
        type="button"
        className="look-hero__picture"
        aria-label={t('lookStore.open', { name })}
        onClick={() => onOpen(look.id)}
      >
        <LookPicture pack={look.id} preview={look.previews[0]} />
      </button>
      <div className="look-hero__body">
        {kindKey && (
          <span className="eyebrow look-hero__kind">{t(kindKey)}</span>
        )}
        <h3 className="look-hero__name">{name}</h3>
        <div className="look-page__price">
          <LookTerms look={look} />
        </div>
        <div className="look-page__keys">
          <button
            type="button"
            className="button small"
            onClick={() => onOpen(look.id)}
          >
            {t('lookStore.open', { name })}
          </button>
        </div>
      </div>
    </section>
  );
}

/**
 * The Store's own places (Ivan, 2026-12-11/12): Featured, DSP skins, window
 * themes, and the looks the account has. Every look is the server's; until
 * it sells one, each place says so and points at the scenes.
 */
export default function StoreLooks({ place }: { place: TStoreLookPlace }) {
  const { t } = useTranslation();
  const { known, listing, failure, plusMember } = useLookStore();
  const [open, setOpen] = useState<string>();
  // Mounted once for all the shelves, so this is the Store being opened.
  useEffect(openLookStore, []);
  const requested = useRequestedLook();
  // A page asked for from elsewhere (a new look's notice) opens once the
  // listing holds it.
  useEffect(() => {
    if (requested && listing.some(({ id }) => id === requested)) {
      setOpen(requested);
      clearLookPageRequest();
    }
  }, [requested, listing]);
  const looks = shownIn(place, listing, plusMember);
  const opened =
    open === undefined ? undefined : listing.find(({ id }) => id === open);

  if (opened) {
    return (
      <div className="gallery-visualizers look-store">
        <LookPage look={opened} onBack={() => setOpen(undefined)} />
      </div>
    );
  }

  let content;
  if (!known) {
    content = (
      <p className="store-status look-store__status" role="status">
        <span className="store-status__spinner" aria-hidden="true" />
        {t('store.loading')}
      </p>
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
          onClick={() => refreshLookStore().catch(() => undefined)}
        >
          {t('lookStore.retry')}
        </button>
      </div>
    );
  } else if (looks.length === 0) {
    content =
      place === 'yours' ? (
        <p className="look-store__none">{t('lookStore.yours.none')}</p>
      ) : (
        <Coming />
      );
  } else {
    const [first, ...rest] = looks;
    content = (
      <div className="gallery-grid look-store__grid">
        {place === 'featured' && <Hero look={first} onOpen={setOpen} />}
        {(place === 'featured' ? rest : looks).map((look) => (
          <LookCard key={look.id} look={look} onOpen={setOpen} />
        ))}
      </div>
    );
  }

  return (
    <>
      <div className="gallery-pinned look-store__head">
        <h2 className="look-store__title">{t(HEAD[place].title)}</h2>
        <p className="look-store__lead">{t(HEAD[place].lead)}</p>
      </div>
      <div className="gallery-visualizers look-store">{content}</div>
    </>
  );
}
