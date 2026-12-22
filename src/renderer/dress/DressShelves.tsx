/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useState, type ReactNode } from 'react';
import type { TLookPackKind } from '../../common/lookPack';
import {
  lookInPlus,
  lookIsOut,
  type ILookListing,
} from '../../common/lookStore';
import { useGalleryList } from '../plus/galleryStore';
import {
  openPlusPlace,
  OPENING_SORT,
  type TPlusPlace,
} from '../plus/plusNavigation';
import { requestPlusTab } from '../plus/plusTabRequest';
import { useLookStore } from '../store/lookStoreState';
import { useTranslation } from '../utils/I18nContext';
import { LookTile, SceneTile } from './DressTiles';
import { closeDress } from './dressView';

/** The looks that open each shelf, in the order Ivan approved; the Store's own order follows. */
const FIRST: Partial<Record<TLookPackKind, readonly string[]>> = {
  theme: [
    'cathedral',
    'walnut-study',
    'lapis-gold',
    'synthwave',
    'spring-garden',
    'jade-temple',
  ],
  graph: ['graph-sakura', 'graph-stained-glass', 'graph-nebula'],
  knob: ['knob-jade', 'knob-walnut', 'knob-porcelain'],
  slider: ['handle-jade', 'handle-walnut', 'handle-neon', 'handle-glass'],
  meter: ['meter-neon', 'meter-vfd', 'meter-mercury'],
  wave: ['wave-aurora', 'wave-neon-tube', 'wave-cassette'],
  rack: ['walnut-valves', 'carbon-console'],
};

/**
 * What the default theme wears already, sold as looks of their own: nothing new
 * to anybody (Ivan, 2026-12-21, shown the Chronograph knob: "trata de poner
 * otras cosas"). In the Store as ever; only not offered here.
 */
const ALREADY_WORN: ReadonlySet<string> = new Set(['knob-chrono', 'meter-vu']);

/** How many of each kind stand here: a taste, with the Store's shelf after it. */
const SHOWN: Record<TLookPackKind, number> = {
  theme: 6,
  graph: 3,
  knob: 6,
  slider: 4,
  meter: 3,
  wave: 3,
  rack: 2,
};
const SCENES = 3;

/**
 * What Plus brings today: on sale, out, and in Plus already. Never one that
 * joins later, which the week could not put on, and never the look FluidEQ
 * comes with, which is everybody's.
 */
const shelfOf = (
  listing: readonly ILookListing[],
  kind: TLookPackKind,
  now: number,
): ILookListing[] => {
  const first = FIRST[kind] ?? [];
  const place = ({ id }: ILookListing) => {
    const at = first.indexOf(id);
    return at < 0 ? first.length : at;
  };
  return listing
    .filter(
      (look) =>
        look.kind === kind &&
        look.onSale &&
        !look.isDefault &&
        !ALREADY_WORN.has(look.id) &&
        lookIsOut(look, now) &&
        lookInPlus(look, now),
    )
    .sort((one, other) => place(one) - place(other))
    .slice(0, SHOWN[kind]);
};

const openShelf = (place: TPlusPlace) => {
  closeDress();
  openPlusPlace(place);
  requestPlusTab();
};

function Shelf({
  title,
  place,
  looks,
  children,
}: {
  title: string;
  place: TPlusPlace;
  looks: ILookListing[];
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  if (looks.length === 0 && !children) {
    return null;
  }
  return (
    <section className={`dress-shelf dress-shelf--${place}`}>
      <div className="dress-shelf__head">
        <h4>{title}</h4>
        <button
          type="button"
          className="dress-shelf__all"
          aria-label={`${t('dress.seeAll')}: ${title}`}
          onClick={() => openShelf(place)}
        >
          {t('dress.seeAll')}
        </button>
      </div>
      <div className="dress-shelf__tiles">
        {children}
        {looks.map((look) => (
          <LookTile key={look.id} look={look} />
        ))}
      </div>
    </section>
  );
}

/**
 * Every shelf: whole themes first and large, then the graph (its styles and
 * the scenes) and the knobs, and the other parts behind one press (Ivan,
 * 2026-12-21: themes first, "menos partes", the scenes with them).
 */
export default function DressShelves({ themesLast }: { themesLast: boolean }) {
  const { t } = useTranslation();
  const { listing } = useLookStore();
  const { list } = useGalleryList({ sort: OPENING_SORT });
  const [isMore, setIsMore] = useState(false);
  // One moment for every shelf: a look joining Plus in between is not half here.
  const [now] = useState(() => Date.now());
  const shelf = (kind: TLookPackKind) => shelfOf(listing, kind, now);
  const themes = (
    <Shelf
      title={t(themesLast ? 'dress.otherThemes' : 'lookStore.place.theme')}
      place="theme"
      looks={shelf('theme')}
    />
  );
  const scenes = list.scenes.slice(0, SCENES);
  return (
    <>
      {!themesLast && themes}
      <Shelf title={t('dress.graphs')} place="graphs" looks={shelf('graph')}>
        {scenes.length > 0 &&
          scenes.map((scene) => <SceneTile key={scene.lookId} scene={scene} />)}
      </Shelf>
      <Shelf
        title={t('lookStore.place.knobs')}
        place="knobs"
        looks={shelf('knob')}
      />
      {themesLast && themes}
      <button
        type="button"
        className="button small subtle dress-more"
        aria-expanded={isMore}
        onClick={() => setIsMore(!isMore)}
      >
        {t(isMore ? 'dress.less' : 'dress.more')}
      </button>
      {isMore && (
        <>
          <Shelf
            title={t('lookStore.place.sliders')}
            place="sliders"
            looks={shelf('slider')}
          />
          <Shelf
            title={t('lookStore.place.meters')}
            place="meters"
            looks={shelf('meter')}
          />
          <Shelf
            title={t('lookStore.place.waves')}
            place="waves"
            looks={shelf('wave')}
          />
          <Shelf
            title={t('lookStore.place.rack')}
            place="rack"
            looks={shelf('rack')}
          />
        </>
      )}
    </>
  );
}
