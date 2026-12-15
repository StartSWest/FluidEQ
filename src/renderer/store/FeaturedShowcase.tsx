/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IGalleryScene } from 'common/plusGallery';
import { resolveSceneName } from 'common/scenePacks';
import { isNewScene } from 'common/sceneVersionNote';
import { lookPackName } from '../../common/lookPack';
import {
  lookIsNew,
  previewsForSide,
  type ILookListing,
} from '../../common/lookStore';
import Glyph from '../community/Glyph';
import { ScenePicture } from '../plus/GalleryParts';
import PlusMark from '../plus/PlusMark';
import { useKeepsLook } from '../plus/sceneStore';
import { useTranslation } from '../utils/I18nContext';
import { useLightWindow } from '../utils/windowSide';
import { KIND_GLYPH } from './LookCard';
import { LookPicture, LookTerms, kindKeyOf } from './LookParts';

/** One piece the showcase holds: a look the Store sells, or a scene. */
export type TFeaturedPiece =
  | { kind: 'look'; look: ILookListing }
  | { kind: 'scene'; scene: IGalleryScene };

/** How many pieces the showcase shows, side by side. */
export const SHOWCASE_PIECES = 3;

/**
 * What the showcase shows: the newest scene, then the newest looks, one of a
 * kind each (`looks` is each kind's newest on sale), the latest put on sale
 * first and, put on sale the same moment, in the shelves' order; three in
 * all, a third look in the scene's place when the gallery has none.
 */
export const showcasePieces = (
  scene: IGalleryScene | undefined,
  looks: readonly ILookListing[],
): TFeaturedPiece[] => {
  const newest = looks
    .map((look, at) => ({ look, at }))
    .sort(
      (a, b) =>
        (b.look.soldSince ?? 0) - (a.look.soldSince ?? 0) || a.at - b.at,
    )
    .map(({ look }): TFeaturedPiece => ({ kind: 'look', look }));
  const first: TFeaturedPiece[] = scene ? [{ kind: 'scene', scene }] : [];
  return [...first, ...newest].slice(0, SHOWCASE_PIECES);
};

const pieceId = (piece: TFeaturedPiece) =>
  piece.kind === 'look' ? piece.look.id : piece.scene.lookId;

/** A scene's terms under its name: kept for good, or what Plus gives. */
function SceneTerms({ scene }: { scene: IGalleryScene }) {
  const { t } = useTranslation();
  const keeps = useKeepsLook(scene.lookId);
  return keeps ? (
    <span className="look-chip look-chip--owned">
      <Glyph name="check" />
      {t('store.scene.yours')}
    </span>
  ) : (
    <span className="look-chip look-chip--plus">
      <PlusMark />
      {t('lookStore.plus.included')}
    </span>
  );
}

/**
 * One piece: its picture across the whole tile, and over its foot its kind,
 * its name and its terms. The picture is the way in, named "See <name>" as a
 * card's is; the words over it let a press through to it.
 */
function Tile({
  piece,
  onOpen,
}: {
  piece: TFeaturedPiece;
  onOpen: () => void;
}) {
  const { t, locale } = useTranslation();
  // A look's picture for the window it is on (`lookPictureSide.ts`).
  const side = useLightWindow() ? 'light' : 'dark';
  const now = Date.now();
  const look = piece.kind === 'look' ? piece.look : undefined;
  const scene = piece.kind === 'scene' ? piece.scene : undefined;
  const name =
    piece.kind === 'look'
      ? lookPackName(piece.look.names, locale)
      : resolveSceneName(piece.scene, locale);
  const isNew = look ? lookIsNew(look, now) : scene && isNewScene(scene, now);
  return (
    <article
      className={`look-showcase__tile look-showcase__tile--${look?.kind ?? 'scene'}`}
      aria-label={name}
    >
      <button
        type="button"
        className="look-showcase__art"
        aria-label={t('lookStore.open', { name })}
        onClick={onOpen}
      >
        {look && (
          <LookPicture
            pack={look.id}
            preview={previewsForSide(look.previews, side)[0]}
            fill
          />
        )}
        {scene && (
          <ScenePicture scene={scene} className="look-showcase__scene" />
        )}
      </button>
      <div className="look-showcase__words">
        <div className="look-showcase__kind">
          <span className="look-showcase__eyebrow">
            <Glyph name={look ? KIND_GLYPH[look.kind] : 'looks'} />
            {t(look ? kindKeyOf(look.kind) : 'lookStore.kind.scene')}
          </span>
          {isNew && (
            <span className="look-showcase__new">{t('lookStore.new')}</span>
          )}
        </div>
        <h3 className="look-showcase__name">{name}</h3>
        <div className="look-showcase__terms">
          {look && <LookTerms look={look} />}
          {scene && <SceneTerms scene={scene} />}
        </div>
      </div>
    </article>
  );
}

/**
 * The top of the Store's Featured: three pieces side by side, the newest
 * scene and the newest looks, each its picture with its kind, name and terms
 * over its foot (Ivan, 2026-12-14, of the one-piece showcase it replaces: "I
 * dont like this perhaps we can put 3 things in the header since to much
 * space and waste"). Shorter than that showcase, no half of it empty, and
 * nothing to turn. Each tile's size comes from the shelf, never from its
 * picture, so nothing moves when the pictures arrive.
 */
export default function FeaturedShowcase({
  pieces,
  onOpenLook,
  onOpenScene,
}: {
  pieces: TFeaturedPiece[];
  onOpenLook: (id: string) => void;
  onOpenScene: (scene: IGalleryScene) => void;
}) {
  const { t } = useTranslation();
  if (pieces.length === 0) {
    return null;
  }
  return (
    <section
      className="look-showcase"
      aria-label={t('lookStore.featured.title')}
    >
      {pieces.map((piece) => (
        <Tile
          key={pieceId(piece)}
          piece={piece}
          onOpen={() =>
            piece.kind === 'look'
              ? onOpenLook(piece.look.id)
              : onOpenScene(piece.scene)
          }
        />
      ))}
    </section>
  );
}
