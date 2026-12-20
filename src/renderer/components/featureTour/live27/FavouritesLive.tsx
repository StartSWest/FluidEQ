/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { LookPickerAt, STARRED } from '../../../help/live/lookFigures';
import { StyleReel } from '../../../help/live/graphReels';
import type { IWalkDrawingProps } from '../walk/WalkFigure';
import type { IWalkShot } from '../walk/walkShots';
import TourEqPage from './window/TourEqPage';
import TourMenuAt from './window/TourMenuAt';

/**
 * Favourites, walked: the look picker opened from the look's name on the
 * graph's bar, a scene starred in it, and Favourites holding it with the
 * ones starred before. The picker is its own list (`LookPickerBody`) on
 * made-up scenes and stars, never this computer's.
 */
const NAME = '.graph-gallery-credit__title';
const STARRED_NOW = 'help-bloom';
/** Bloom's star: the scene's name is the same in every language. */
const STAR = '.look-picker__star[aria-label*="Bloom"]';
const PLACE = '.look-picker__place:nth-child(2)';
export const FAVOURITES_SHOTS: readonly IWalkShot[] = [
  { point: 1, seconds: 2.4, spot: '.graph-gallery-credit' },
  {
    point: 1,
    seconds: 2.4,
    focus: '.graph-gallery-reel',
    spot: NAME,
    press: 'left',
  },
  { point: 1, seconds: 2.4, spot: '.look-picker__menu' },
  {
    point: 2,
    seconds: 2.8,
    focus: '.look-picker__menu',
    spot: STAR,
    press: 'left',
  },
  { point: 2, seconds: 2.4, focus: '.look-picker__menu', spot: STAR },
  {
    point: 3,
    seconds: 2.4,
    focus: '.look-picker__menu',
    spot: PLACE,
    press: 'left',
  },
  { point: 3, seconds: 3.6, focus: '.look-picker__menu', spot: PLACE },
];
const OPEN = 2;
const STARS = 4;
const FAVOURITES = 6;
/** Favourites, holding what was starred. */
export const FAVOURITES_STILL = FAVOURITES;

export default function FavouritesLive({ shot }: IWalkDrawingProps) {
  return (
    <TourEqPage
      editor={230}
      graph={{ children: <StyleReel /> }}
      over={
        shot >= OPEN && (
          <TourMenuAt target={NAME} at="over">
            <LookPickerAt
              place={shot >= FAVOURITES ? 'favorites' : 'everything'}
              starred={shot >= STARS ? [...STARRED, STARRED_NOW] : STARRED}
            />
          </TourMenuAt>
        )
      }
    />
  );
}
