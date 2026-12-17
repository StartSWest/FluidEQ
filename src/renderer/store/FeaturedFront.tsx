/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, type ReactNode } from 'react';
import type { TranslationKey } from 'common/i18n/en';
import type { IGalleryScene } from 'common/plusGallery';
import {
  lookIsComing,
  type ILookListing,
  type TLookListingKind,
} from '../../common/lookStore';
import { useAccount } from '../account/accountStore';
import Glyph, { type TCommunityGlyph } from '../community/Glyph';
import GalleryCard from '../plus/GalleryCard';
import { GhostCard } from '../plus/GallerySkeleton';
import { refreshGalleryOnShow, useGalleryList } from '../plus/galleryStore';
import {
  openGalleryPage,
  openPlusPlace,
  type TPlusPlace,
} from '../plus/plusNavigation';
import useGalleryLocalScenes from '../plus/useGalleryLocalScenes';
import { useTranslation } from '../utils/I18nContext';
import FeaturedShowcase, {
  SHOWCASE_PIECES,
  showcasePieces,
} from './FeaturedShowcase';
import FeaturedParade from './FeaturedParade';
import { useLookStore } from './lookStoreState';
import ThemesPlusBand from './ThemesPlusBand';
import LookCard, { KIND_GLYPH } from './LookCard';

/** A shelf of looks as Featured shows it: a row of its newest. */
export interface IFeaturedShelf {
  place: TPlusPlace;
  kind: TLookListingKind;
  title: TranslationKey;
  looks: ILookListing[];
}

/** How many of each kind a row shows: the newest four. */
const ROW = 4;

/** The scenes Featured shows: the gallery's own newest, FluidEQ's included. */
const NEWEST = { sort: 'new' } as const;

/** One row: its kind, how many it has, the way to all of them, its cards. */
function Row({
  glyph,
  title,
  count,
  place,
  children,
}: {
  glyph: TCommunityGlyph;
  title: string;
  count?: number;
  place: TPlusPlace;
  children: ReactNode;
}) {
  const { t, locale } = useTranslation();
  return (
    <section className="look-row" aria-label={title}>
      <div className="look-row__head">
        <h3 className="look-row__title">
          <Glyph name={glyph} />
          {title}
        </h3>
        {count !== undefined && (
          <span className="look-row__count">
            {new Intl.NumberFormat(locale).format(count)}
          </span>
        )}
        <button
          type="button"
          className="look-row__all"
          onClick={() => openPlusPlace(place)}
        >
          {t('lookStore.featured.seeAll')}
          <Glyph name="chevron-right" />
        </button>
      </div>
      <div className="gallery-grid gallery-grid--row look-row__cards">
        {children}
      </div>
    </section>
  );
}

/**
 * The Store's Featured (Ivan, 2026-12-14: "dude this is not what you
 * promised for the destacado"): grouping A of the mockups he was shown. On
 * top, three pieces side by side, the newest scene and the newest looks
 * (`FeaturedShowcase`; it was one piece at a time across the shelf until he
 * found it "to much space and waste"); under them a row for each kind,
 * scenes first, with its newest four after the header's, how many it has and
 * the way to its whole shelf.
 *
 * Above them all, the window themes Plus includes (`ThemesPlusBand`), shown
 * only once a theme is in Plus.
 *
 * The scenes come from the gallery's own newest list. Until it has answered
 * the showcase stands as three waiting tiles of their own size and the
 * scenes' row as placeholder cards, so nothing moves when they come.
 */
export default function FeaturedFront({
  shelves,
  onOpen,
}: {
  shelves: IFeaturedShelf[];
  onOpen: (id: string) => void;
}) {
  const { t, locale } = useTranslation();
  const me = useAccount().identity?.id;
  const { list } = useGalleryList(NEWEST);
  // A member, an admin included, opens on the parade; anybody else on the
  // themes in Plus and the three newest pieces (`ThemesPlusBand`).
  const { plusMember } = useLookStore();
  const localById = useGalleryLocalScenes();

  // The gallery's lists, a minute old, are asked again when shown; here too.
  useEffect(() => {
    refreshGalleryOnShow();
  }, []);

  const openScene = (scene: IGalleryScene) =>
    openGalleryPage({ kind: 'scene', scene, from: NEWEST });
  const [newestScene] = list.scenes;
  const now = Date.now();
  // Looks still to come stand in a row of their own, soonest first, and in
  // no other row or tile, so none is shown twice (premium 0166).
  const coming = shelves
    .flatMap(({ looks }) => looks)
    .filter((look) => lookIsComing(look, now) && (look.onSale || look.owned))
    .sort((a, b) => (a.opensAt ?? 0) - (b.opensAt ?? 0));
  const isComing = new Set(coming.map(({ id }) => id));
  // The newest look of each kind on sale, in the shelves' order.
  const newestLooks = shelves.flatMap(({ looks }) => {
    const look = looks.find(({ id, onSale }) => onSale && !isComing.has(id));
    return look ? [look] : [];
  });
  const pieces = showcasePieces(newestScene, newestLooks);
  // What the header shows is not shown again right under it: its scene and
  // its looks leave their rows, which go on with the next newest. Until the
  // gallery answers, a scene is counted on for the header's first place, so
  // a row loses a look then only if the gallery has none.
  const headerLooks = pieces.flatMap((piece) =>
    piece.kind === 'look' ? [piece.look.id] : [],
  );
  // A member's parade holds the newest of every kind (`FeaturedParade`):
  // none of them is shown again in its row, whether the gallery has answered
  // or not, so no row changes when it does.
  let inHeader = new Set(
    list.loaded ? headerLooks : headerLooks.slice(0, SHOWCASE_PIECES - 1),
  );
  if (plusMember) {
    inHeader = new Set(newestLooks.map(({ id }) => id));
  }
  const scenes = list.scenes
    .filter((scene) => scene !== newestScene)
    .slice(0, ROW);
  const rows = shelves.map((shelf) => ({
    ...shelf,
    shown: shelf.looks
      .filter(({ id }) => !inHeader.has(id) && !isComing.has(id))
      .slice(0, ROW),
  }));

  const themes = shelves.find(({ kind }) => kind === 'theme')?.looks ?? [];

  return (
    <div className="look-front">
      <ThemesPlusBand themes={themes} onOpen={onOpen} />
      {coming.length > 0 && (
        <section
          className="look-row look-row--coming"
          aria-label={t('lookStore.soon.title')}
        >
          <div className="look-row__head">
            <h3 className="look-row__title">
              <Glyph name="looks" />
              {t('lookStore.soon.title')}
            </h3>
            <span className="look-row__count">
              {new Intl.NumberFormat(locale).format(coming.length)}
            </span>
          </div>
          <div className="gallery-grid gallery-grid--row look-row__cards">
            {coming.slice(0, ROW).map((look) => (
              <LookCard key={look.id} look={look} onOpen={onOpen} />
            ))}
          </div>
        </section>
      )}
      {plusMember && (
        <FeaturedParade
          scene={newestScene}
          looks={newestLooks}
          ready={list.loaded}
          onOpenLook={onOpen}
          onOpenScene={openScene}
        />
      )}
      {!plusMember && list.loaded && (
        <FeaturedShowcase
          pieces={pieces}
          onOpenLook={onOpen}
          onOpenScene={openScene}
        />
      )}
      {!plusMember && !list.loaded && (
        <div
          className="look-showcase look-showcase--waiting"
          role="status"
          aria-label={t('store.loading')}
        >
          {Array.from({ length: SHOWCASE_PIECES }, (_, at) => (
            <div key={at} className="look-showcase__tile" />
          ))}
        </div>
      )}

      {(!list.loaded || scenes.length > 0) && (
        <Row
          glyph="looks"
          title={t('lookStore.place.scenes')}
          place="visualizers"
        >
          {list.loaded
            ? scenes.map((scene) => (
                <GalleryCard
                  key={scene.lookId}
                  scene={scene}
                  me={me}
                  local={localById.get(scene.lookId)}
                  onOpen={openScene}
                  onMaker={(maker) => openGalleryPage({ kind: 'maker', maker })}
                />
              ))
            : Array.from({ length: ROW }, (_, at) => <GhostCard key={at} />)}
        </Row>
      )}

      {rows
        .filter(({ shown }) => shown.length > 0)
        .map(({ place, kind, title, looks, shown }) => (
          <Row
            key={place}
            glyph={KIND_GLYPH[kind]}
            title={t(title)}
            count={looks.length}
            place={place}
          >
            {shown.map((look) => (
              <LookCard key={look.id} look={look} onOpen={onOpen} />
            ))}
          </Row>
        ))}
    </div>
  );
}
