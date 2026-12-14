/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState, type KeyboardEvent } from 'react';
import type { TranslationKey } from 'common/i18n/en';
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

/**
 * One piece the showcase holds: a look the Store sells, with the line its
 * shelf says what it changes in, or a scene.
 */
export type TFeaturedPiece =
  | { kind: 'look'; look: ILookListing; lead: TranslationKey }
  | { kind: 'scene'; scene: IGalleryScene };

/** Where pressing past either end of the showcase lands: round to the other. */
export const showcaseStep = (at: number, by: number, count: number): number =>
  (((at + by) % count) + count) % count;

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

/** One slide: the piece's words on the left, its picture on the right. */
function Slide({
  piece,
  name,
  shown,
  onOpen,
}: {
  piece: TFeaturedPiece;
  name: string;
  shown: boolean;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  // A look's picture for the window it is on (`lookPictureSide.ts`).
  const side = useLightWindow() ? 'light' : 'dark';
  const now = Date.now();
  const look = piece.kind === 'look' ? piece.look : undefined;
  const scene = piece.kind === 'scene' ? piece.scene : undefined;
  const isNew = look ? lookIsNew(look, now) : scene && isNewScene(scene, now);
  return (
    <div
      className={`look-showcase__slide look-showcase__slide--${look?.kind ?? 'scene'}`}
      // Only the slide in view is reachable; the others wait off the stage.
      inert={!shown}
    >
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
        <p className="look-showcase__lead">
          {t(piece.kind === 'look' ? piece.lead : 'lookStore.featured.scene')}
        </p>
        <div className="look-page__price look-showcase__terms">
          {look && <LookTerms look={look} />}
          {scene && <SceneTerms scene={scene} />}
        </div>
        <button
          type="button"
          className="button small look-showcase__open"
          onClick={onOpen}
        >
          {t('lookStore.open', { name })}
        </button>
      </div>
      {/* The picture opens it too. The key beside it is the keyboard's way
          in, so the picture is no second stop on the way through. */}
      <button
        type="button"
        className="look-showcase__art"
        tabIndex={-1}
        aria-hidden="true"
        onClick={onOpen}
      >
        {look && (
          <LookPicture
            pack={look.id}
            preview={previewsForSide(look.previews, side)[0]}
            kind={look.kind}
            fill
          />
        )}
        {scene && (
          <ScenePicture scene={scene} className="look-showcase__scene" />
        )}
      </button>
    </div>
  );
}

/**
 * The top of the Store's Featured (Ivan, 2026-12-14: showcase 1, "Cartel",
 * of the Featured mockups): one piece at a time across the whole shelf, its
 * kind, name, what it changes, its terms and the way to its page on the
 * left, its picture on the right, and arrows with a dot for each under it.
 *
 * It never turns by itself. It moves only under a hand: an arrow, a dot or
 * the keyboard's arrows, round from either end. Every slide stands in the
 * track from the first frame, so turning it moves nothing around it.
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
  const { t, locale } = useTranslation();
  const [chosen, setChosen] = useState(0);
  const count = pieces.length;
  // The pieces can shorten under an open Store: never a slide that is gone.
  const at = Math.min(chosen, count - 1);
  const shown = pieces[at];
  if (!shown) {
    return null;
  }
  const nameOf = (piece: TFeaturedPiece) =>
    piece.kind === 'look'
      ? lookPackName(piece.look.names, locale)
      : resolveSceneName(piece.scene, locale);
  const step = (by: number) => setChosen(showcaseStep(at, by, count));
  // The keyboard's arrows turn it from any of its own buttons, as a carousel's
  // row of dots does (WAI-ARIA's carousel pattern).
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    }
  };
  const open = (piece: TFeaturedPiece) =>
    piece.kind === 'look'
      ? onOpenLook(piece.look.id)
      : onOpenScene(piece.scene);
  return (
    <section
      className="look-showcase"
      aria-roledescription="carousel"
      aria-label={t('lookStore.featured.title')}
    >
      <div className="look-showcase__stage">
        <div
          className="look-showcase__track"
          style={{ transform: `translateX(${-at * 100}%)` }}
        >
          {pieces.map((piece, index) => (
            <Slide
              key={pieceId(piece)}
              piece={piece}
              name={nameOf(piece)}
              shown={index === at}
              onOpen={() => open(piece)}
            />
          ))}
        </div>
      </div>
      {/* Said as it turns, for whoever cannot see it turn. */}
      <p className="look-showcase__said" aria-live="polite">
        {t('lookStore.featured.slide', {
          number: at + 1,
          count,
          name: nameOf(shown),
        })}
      </p>
      {count > 1 && (
        <div className="look-showcase__nav">
          <button
            type="button"
            className="look-showcase__arrow"
            aria-label={t('lookStore.featured.previous')}
            onClick={() => step(-1)}
            onKeyDown={onKeyDown}
          >
            <Glyph name="chevron-left" />
          </button>
          <div className="look-showcase__dots">
            {pieces.map((piece, index) => (
              <button
                key={pieceId(piece)}
                type="button"
                className="look-showcase__dot"
                aria-pressed={index === at}
                aria-label={nameOf(piece)}
                onClick={() => setChosen(index)}
                onKeyDown={onKeyDown}
              />
            ))}
          </div>
          <button
            type="button"
            className="look-showcase__arrow"
            aria-label={t('lookStore.featured.next')}
            onClick={() => step(1)}
            onKeyDown={onKeyDown}
          >
            <Glyph name="chevron-right" />
          </button>
        </div>
      )}
    </section>
  );
}
