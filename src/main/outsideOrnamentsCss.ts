/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  isOrnamentEdge,
  isUprightEdge,
  type IOrnament,
} from '../common/lookPackOrnaments';
import type {
  IPlayerPiece,
  TPlayerPieceName,
  TPlayerPieces,
} from '../common/lookPackPlayer';

/** The strips that stand along the window, one on each side of it that has something. */
export const OUTSIDE_SIDES = ['top', 'foot', 'left', 'right'] as const;
export type TOutsideSide = (typeof OUTSIDE_SIDES)[number];

/**
 * How far a strip reaches past the window and how far over it, in the page's
 * CSS pixels: the tallest ornament on an edge stands outside whole, and half
 * the largest corner piece lies over the corner it is centred on.
 */
export const OUTSIDE_REACH = 64;
export const OUTSIDE_OVER = 32;

/** Which piece round the compact player stands on which side of it. */
const PIECE_ON: Partial<Record<TOutsideSide, TPlayerPieceName>> = {
  top: 'crown',
  foot: 'plinth',
};

export const pieceOn = (
  pieces: TPlayerPieces,
  side: TOutsideSide,
): IPlayerPiece | undefined => {
  const name = PIECE_ON[side];
  return name && pieces[name];
};

export interface IBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const sideOf = ({
  place,
}: Pick<IOrnament, 'place'>): TOutsideSide | undefined =>
  OUTSIDE_SIDES.find((side) => place.startsWith(`outside-${side}`));

/** Where a side's strip stands for a window at `window`, its page at `zoom`. */
export const stripBounds = (
  side: TOutsideSide,
  window: IBox,
  zoom: number,
): IBox => {
  const reach = Math.round(OUTSIDE_REACH * zoom);
  const over = Math.round(OUTSIDE_OVER * zoom);
  if (side === 'left' || side === 'right') {
    return {
      x: side === 'left' ? window.x - reach : window.x + window.width - over,
      y: window.y - reach,
      width: reach + over,
      height: window.height + reach * 2,
    };
  }
  return {
    x: window.x - reach,
    y: side === 'top' ? window.y - reach : window.y + window.height - over,
    width: window.width + reach * 2,
    height: reach + over,
  };
};

const placeCss = (ornament: IOrnament, side: TOutsideSide): string => {
  const { width, height, overlap = 0, past = 0, at = [0, 0] } = ornament;
  if (isOrnamentEdge(ornament.place)) {
    const end = OUTSIDE_REACH - past;
    if (side === 'left' || side === 'right') {
      const down = `top: ${end}px; bottom: ${end}px; width: ${width}px;`;
      return `${down} ${side === 'left' ? 'right' : 'left'}: ${OUTSIDE_OVER - overlap}px;`;
    }
    const across = `left: ${end}px; right: ${end}px; height: ${height}px;`;
    return side === 'top'
      ? `${across} bottom: ${OUTSIDE_OVER - overlap}px;`
      : `${across} top: ${OUTSIDE_OVER - overlap}px;`;
  }
  const [x, y] = at;
  const left = ornament.place.endsWith('-left')
    ? `${OUTSIDE_REACH + x}px`
    : `calc(100% - ${OUTSIDE_REACH - x}px)`;
  const line = side === 'top' ? OUTSIDE_REACH : OUTSIDE_OVER;
  return `left: ${left}; top: ${line + y}px; width: ${width}px; height: ${height}px; translate: -50% -50%;`;
};

/**
 * The sheet one strip is drawn by. Every value in it is a number this app
 * bounded or a picture's own base64, checked character by character
 * (`parsePictures`), so nothing a pack says is read as style.
 */
export const outsideOrnamentsCss = (
  ornaments: readonly IOrnament[],
  pictures: Record<string, string>,
  side: TOutsideSide,
  zoom: number,
): string =>
  [
    `html { zoom: ${zoom}; }`,
    ...ornaments
      .filter((ornament) => sideOf(ornament) === side)
      .flatMap((ornament, index) => {
        const nth = `i:nth-of-type(${index + 1})`;
        const { width, height } = ornament;
        // Whole tiles from end to end, as on a dialog (`ThemeOrnaments.scss`).
        const along = isUprightEdge(ornament.place)
          ? 'no-repeat round'
          : 'round no-repeat';
        const repeat = isOrnamentEdge(ornament.place) ? along : 'no-repeat';
        return [
          `${nth} { display: block; ${placeCss(ornament, side)} }`,
          ...[ornament.picture, ...(ornament.lights ?? [])].map(
            (name, layer) =>
              `${nth} b:nth-of-type(${layer + 1}) { display: block; background: url("${pictures[name]}") 0 0 / ${width}px ${height}px ${repeat}; }`,
          ),
        ];
      }),
  ].join('\n');

/**
 * How far a piece lies over the player's edge, px: at a scale like 125% the
 * two windows' edges round apart, and the desktop showed through as a hair
 * between the player and what stands on it.
 */
const PIECE_LAP = 1;

/**
 * The sheet a strip is drawn by while the window is the compact player: one
 * picture as wide as it, and over a crown the light behind its glass, as
 * bright as `lightCss` says.
 */
export const playerPieceCss = (
  { picture, light, height, past = 0 }: IPlayerPiece,
  pictures: Record<string, string>,
  side: TOutsideSide,
  zoom: number,
): string => {
  const across = OUTSIDE_REACH - past;
  const edge = side === 'top' ? 'bottom' : 'top';
  const drawn = (name: string, layer: number, more = '') =>
    `i:nth-of-type(1) b:nth-of-type(${layer}) { display: block; background: url("${pictures[name]}") 0 0 / 100% 100% no-repeat;${more} }`;
  return [
    `html { zoom: ${zoom}; }`,
    `i:nth-of-type(1) { display: block; left: ${across}px; right: ${across}px; height: ${height}px; ${edge}: ${OUTSIDE_OVER - PIECE_LAP}px; }`,
    drawn(picture, 1),
    ...(light === undefined
      ? []
      : [
          drawn(light, 2, ' animation: none; opacity: var(--player-light, 0);'),
        ]),
  ].join('\n');
};

/** How bright a crown's light is, on its own so the pictures are not written again. */
export const lightCss = (level: number): string =>
  `:root { --player-light: ${level}; }`;
