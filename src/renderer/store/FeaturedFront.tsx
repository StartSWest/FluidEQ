/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, type ReactNode } from 'react';
import type { TranslationKey } from 'common/i18n/en';
import type { IGalleryScene } from 'common/plusGallery';
import type { ILookListing, TLookListingKind } from '../../common/lookStore';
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
import FeaturedShowcase, { type TFeaturedPiece } from './FeaturedShowcase';
import LookCard, { KIND_GLYPH } from './LookCard';

/** A shelf of looks as Featured shows it: a row of its newest. */
export interface IFeaturedShelf {
  place: TPlusPlace;
  kind: TLookListingKind;
  title: TranslationKey;
  /** What its looks change, said under a piece of it in the showcase. */
  lead: TranslationKey;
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
 * promised for the destacado"): what the mockups he was shown promised,
 * showcase 1 and grouping A. On top, one newest piece of every kind, a scene
 * among them, one at a time across the shelf (`FeaturedShowcase`); under it
 * a row for each kind, scenes first, with its newest four, how many it has
 * and the way to its whole shelf.
 *
 * The scenes come from the gallery's own newest list. Until it has answered
 * the showcase stands as a waiting stage of its own size and the scenes'
 * row as placeholder cards, so nothing moves when they come.
 */
export default function FeaturedFront({
  shelves,
  onOpen,
}: {
  shelves: IFeaturedShelf[];
  onOpen: (id: string) => void;
}) {
  const { t } = useTranslation();
  const me = useAccount().identity?.id;
  const { list } = useGalleryList(NEWEST);
  const localById = useGalleryLocalScenes();

  // The gallery's lists, a minute old, are asked again when shown; here too.
  useEffect(() => {
    refreshGalleryOnShow();
  }, []);

  const openScene = (scene: IGalleryScene) =>
    openGalleryPage({ kind: 'scene', scene, from: NEWEST });
  const scenes = list.scenes.slice(0, ROW);
  const [newestScene] = scenes;
  const pieces: TFeaturedPiece[] = [
    ...(newestScene ? [{ kind: 'scene' as const, scene: newestScene }] : []),
    ...shelves.flatMap(({ looks, lead }) => {
      const look = looks.find(({ onSale }) => onSale);
      return look ? [{ kind: 'look' as const, look, lead }] : [];
    }),
  ];

  return (
    <div className="look-front">
      {list.loaded ? (
        <FeaturedShowcase
          pieces={pieces}
          onOpenLook={onOpen}
          onOpenScene={openScene}
        />
      ) : (
        <div
          className="look-showcase look-showcase--waiting"
          role="status"
          aria-label={t('store.loading')}
        >
          <div className="look-showcase__stage" />
          <div className="look-showcase__nav" />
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

      {shelves
        .filter(({ looks }) => looks.length > 0)
        .map(({ place, kind, title, looks }) => (
          <Row
            key={place}
            glyph={KIND_GLYPH[kind]}
            title={t(title)}
            count={looks.length}
            place={place}
          >
            {looks.slice(0, ROW).map((look) => (
              <LookCard key={look.id} look={look} onOpen={onOpen} />
            ))}
          </Row>
        ))}
    </div>
  );
}
