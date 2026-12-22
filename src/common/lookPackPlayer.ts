/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { refuseSilently, type TLookRefuse } from './lookPackRefuse';

/**
 * THE COMPACT PLAYER BETWEEN A CROWN AND A PLINTH (Ivan, 2026-12-22, of the
 * mockup: "ok la letra y el compacto van así"): two pictures that stand
 * outside its window, one on it and one under it, so the player looks like a
 * thing on the desk and not one control of it moves or changes.
 *
 * Main draws them (`outsideOrnaments.ts`), as it draws the lights round the
 * full window. Each is one picture as wide as the player, not a tile, and the
 * crown's glass has a light of its own that follows the music. Folded to its
 * line the player wears neither: a hat on a line.
 *
 * Read as the rest of a pack is: a piece this app cannot use is dropped and
 * the other is worn, and an app that predates both draws the player bare.
 */

export const PLAYER_PIECES = ['crown', 'plinth'] as const;
export type TPlayerPieceName = (typeof PLAYER_PIECES)[number];

/** Px. The heights are what the strips outside the window have room for. */
export const PLAYER_PIECE_LIMITS = {
  height: [8, 56],
  /** How far it runs past each side of the window. */
  past: [0, 40],
} as const;

export interface IPlayerPiece {
  picture: string;
  /** Laid over the crown at the same size, as bright as the music is loud. */
  light?: string;
  height: number;
  past?: number;
}

export type TPlayerPieces = Partial<Record<TPlayerPieceName, IPlayerPiece>>;

/** The page's word for how bright the crown's light is now: `[0 to 1]`. */
export const PLAYER_LIGHT_CHANNEL = 'player-light';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const within = (
  value: unknown,
  [low, high]: readonly [number, number],
): value is number =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value >= low &&
  value <= high;

const parsePiece = (
  value: unknown,
  name: TPlayerPieceName,
  pictures: Record<string, string>,
  refuse: TLookRefuse,
): IPlayerPiece | undefined => {
  const at = `theme.player.${name}`;
  if (!isRecord(value)) {
    refuse({ at, wrong: 'not-an-object' });
    return undefined;
  }
  const { picture, light, height, past } = value;
  const isPicture = (given: unknown): given is string =>
    typeof given === 'string' && pictures[given] !== undefined;
  const isDrawn = isPicture(picture);
  if (!isDrawn) {
    refuse({ at: `${at}.picture`, wrong: 'no-such-picture' });
  }
  const limits = PLAYER_PIECE_LIMITS;
  const isTall = within(height, limits.height);
  if (!isTall) {
    refuse({
      at: `${at}.height`,
      wrong: 'out-of-range',
      range: limits.height,
    });
  }
  if (!isDrawn || !isTall) {
    return undefined;
  }
  const isPast = within(past, limits.past);
  if (past !== undefined && !isPast) {
    refuse({ at: `${at}.past`, wrong: 'out-of-range', range: limits.past });
  }
  // The light is behind the crown's glass; a plinth has none to light.
  const isLit = name === 'crown' && isPicture(light);
  if (light !== undefined && !isLit) {
    refuse({
      at: `${at}.light`,
      wrong: name === 'crown' ? 'no-such-picture' : 'not-known',
    });
  }
  return {
    picture,
    height,
    ...(isPast ? { past } : {}),
    ...(isLit ? { light } : {}),
  };
};

/** What a theme stands round the compact player, or none it can stand. */
export const parsePlayerPieces = (
  value: unknown,
  pictures: Record<string, string>,
  refuse: TLookRefuse = refuseSilently,
): TPlayerPieces | undefined => {
  if (value === undefined) {
    return undefined;
  }
  if (!isRecord(value)) {
    refuse({ at: 'theme.player', wrong: 'not-an-object' });
    return undefined;
  }
  const pieces: TPlayerPieces = {};
  PLAYER_PIECES.filter((name) => value[name] !== undefined).forEach((name) => {
    const piece = parsePiece(value[name], name, pictures, refuse);
    if (piece !== undefined) {
      pieces[name] = piece;
    }
  });
  return Object.keys(pieces).length > 0 ? pieces : undefined;
};
