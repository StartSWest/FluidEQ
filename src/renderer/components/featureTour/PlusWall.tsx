/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useRef, useState } from 'react';
import type { TranslationKey } from '../../../common/i18n';
import { lookPackName, type TLookPackKind } from '../../../common/lookPack';
import type { ILookListing } from '../../../common/lookStore';
import Glyph from '../../community/Glyph';
import PlusMark from '../../plus/PlusMark';
import { KIND_GLYPH } from '../../store/LookCard';
import LookCardFace from '../../store/LookCardFace';
import { kindKeyOf } from '../../store/LookParts';
import { LookStillsContext } from '../../store/useLookPreview';
import { useTranslation } from '../../utils/I18nContext';
import {
  WALL_LEADS,
  WALL_PIECES,
  WALL_SCENES,
  WALL_THEMES,
  type IWallPiece,
  type IWallScene,
  type IWallTheme,
} from './plusWallPieces';

type TShown = IWallScene | IWallTheme | IWallPiece;

const STILLS: ReadonlyMap<string, string> = new Map(
  WALL_PIECES.map(({ id, picture }) => [id, picture]),
);

/**
 * The wall's places and what each may show, in the order they change: a large
 * one, then a small one, so two neighbours never change one after the other.
 */
const PLACES = [
  { at: 'lead', from: WALL_LEADS },
  { at: 'piece-one', from: WALL_PIECES },
  { at: 'scene-one', from: WALL_SCENES },
  { at: 'theme', from: WALL_THEMES },
  { at: 'scene-two', from: WALL_SCENES },
  { at: 'piece-two', from: WALL_PIECES },
] as const satisfies readonly { at: string; from: readonly TShown[] }[];

/** The first of its own from `start` on that no other place is showing. */
const freeFrom = (
  from: readonly TShown[],
  start: number,
  shown: readonly TShown[],
): TShown => {
  const kinds = new Set(shown.map((each) => each.kind));
  const free = from.map((_, step) => from[(start + step) % from.length]);
  const isFree = (each: TShown) => shown.every(({ id }) => id !== each.id);
  // Two small pieces side by side are never of one kind, where they can.
  return (
    free.find(
      (each) =>
        isFree(each) &&
        (each.kind === 'scene' ||
          each.kind === 'theme' ||
          !kinds.has(each.kind)),
    ) ??
    free.find(isFree) ??
    free[0]
  );
};

/** A wall to open on: another one each time the page is opened. */
export const openingWall = (chance: () => number = Math.random): TShown[] =>
  PLACES.reduce<TShown[]>(
    (shown, { from }) => [
      ...shown,
      freeFrom(from, Math.floor(chance() * from.length), shown),
    ],
    [],
  );

/** The same wall with one of its places changed to its next. */
export const nextWall = (wall: readonly TShown[], turn: number): TShown[] => {
  const at = turn % PLACES.length;
  const { from } = PLACES[at];
  const others = wall.filter((_, index) => index !== at);
  const now = from.findIndex(({ id }) => id === wall[at].id);
  // Never itself again, though nothing else shows it.
  const next = freeFrom(from, now + 1, [...others, wall[at]]);
  return wall.map((each, index) => (index === at ? next : each));
};

/** A piece as the Store lists one; only its kind and picture are drawn. */
const listing = (piece: IWallPiece): ILookListing => ({
  id: piece.id,
  kind: piece.kind,
  version: 1,
  price: 0,
  names: {},
  previews: [{ sha12: 'shipped', width: piece.width, height: piece.height }],
  parts: [],
  owned: false,
  onSale: true,
});

/** What a place shows: its kind's glyph, and on a large one its name. */
function Kind({
  kind,
  named,
}: {
  kind: TLookPackKind | 'scene';
  named: boolean;
}) {
  const { t } = useTranslation();
  return (
    <span
      className={`look-card__kind tour-getplus__kind${kind === 'scene' ? ' is-of-plus' : ''}`}
    >
      <Glyph name={kind === 'scene' ? 'looks' : KIND_GLYPH[kind]} />
      {named && t(kind === 'scene' ? 'lookStore.kind.scene' : kindKeyOf(kind))}
    </span>
  );
}

/** Plus, said on a picture: the Store's own chip, with its pass. */
function PlusChip({ label }: { label: TranslationKey }) {
  const { t } = useTranslation();
  return (
    <span className="look-chip look-chip--plus tour-getplus__chip">
      <PlusMark />
      {t(label)}
    </span>
  );
}

/** A scene or a whole theme, across its place; large ones say their name. */
function Picture({
  shown,
  isLarge,
}: {
  shown: IWallScene | IWallTheme;
  isLarge: boolean;
}) {
  const { t, locale } = useTranslation();
  const name = (() => {
    if (shown.kind === 'theme') {
      return lookPackName(shown.names, locale);
    }
    return shown.name === undefined ? undefined : t(shown.name);
  })();
  return (
    <>
      <img src={shown.picture} alt="" draggable={false} />
      {isLarge ? (
        <span className="tour-getplus__caption">
          <Kind kind={shown.kind} named />
          {name !== undefined && <b>{name}</b>}
        </span>
      ) : (
        <Kind kind={shown.kind} named={false} />
      )}
      {isLarge && (
        <PlusChip
          label={
            shown.kind === 'scene'
              ? 'lookStore.plus.included'
              : 'tour.v27.getPlus.joins'
          }
        />
      )}
    </>
  );
}

/** A piece in the Store's card frame, coloured by its kind. */
function Piece({ piece }: { piece: IWallPiece }) {
  return (
    <span className={`look-card look-card--${piece.kind} tour-getplus__card`}>
      <span className="gallery-card__thumb look-card__thumb">
        <LookCardFace look={listing(piece)} />
      </span>
      <Kind kind={piece.kind} named={false} />
    </span>
  );
}

/** What one place shows, at the size that place has. */
function Shown({ at, piece }: { at: string; piece: TShown }) {
  if (piece.kind !== 'scene' && piece.kind !== 'theme') {
    return <Piece piece={piece} />;
  }
  return <Picture shown={piece} isLarge={at === 'lead' || at === 'theme'} />;
}

/**
 * One place on the wall. What comes fades in over what was there, which is
 * let go once it is covered: the place keeps its size and never shows its own
 * ground between two pictures.
 */
function Place({ at, shown }: { at: string; shown: TShown }) {
  const [now, setNow] = useState(shown);
  const [under, setUnder] = useState<TShown>();
  if (now.id !== shown.id) {
    setUnder(now);
    setNow(shown);
  }
  return (
    <span className={`tour-getplus__place is-${at}`}>
      {under && (
        <span key={under.id} className="tour-getplus__shown">
          <Shown at={at} piece={under} />
        </span>
      )}
      <span
        key={now.id}
        className={`tour-getplus__shown${under ? ' is-arriving' : ''}`}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget) {
            setUnder(undefined);
          }
        }}
      >
        <Shown at={at} piece={now} />
      </span>
    </span>
  );
}

/**
 * The Get Plus page's wall: a large picture, two scenes, a window theme and
 * two pieces of the Store, each saying what it is, and Plus said on the large
 * ones as the Store says it: every scene included, a look joining on its date.
 *
 * It never stands on the same six things (Ivan, 2026-12-22: "make this screen
 * to show different things"): each opening starts on another set, and while
 * the page is open one picture at a time gives its place to the next. The
 * pace is a style's own (`tour-getplus-turn`), so a window nobody sees turns
 * nothing, and with reduced motion the set it opened on stays.
 */
export default function PlusWall() {
  const [wall, setWall] = useState(() => openingWall());
  const turn = useRef(0);
  return (
    <LookStillsContext.Provider value={STILLS}>
      <div className="tour-getplus__wall" aria-hidden="true" inert>
        {PLACES.map(({ at }, index) => (
          <Place key={at} at={at} shown={wall[index]} />
        ))}
        <span
          className="tour-getplus__pace"
          onAnimationIteration={() => {
            const now = turn.current;
            turn.current += 1;
            setWall((shown) => nextWall(shown, now));
          }}
        />
      </div>
    </LookStillsContext.Provider>
  );
}
