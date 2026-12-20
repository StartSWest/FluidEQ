/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { OutputCard } from '../../../help/live/soundPanelFigures';
import type { IWalkDrawingProps } from '../walk/WalkFigure';
import type { IWalkShot } from '../walk/walkShots';
import TourEqPage from './window/TourEqPage';

/**
 * An output's own effects, walked: the panel at the right opened, its Output
 * card on a made-up headset, the maker's effects listed and switched off,
 * and Windows' spatial sound named under them (`OutputOwnEffects`,
 * `OutputSpatialSound`). Nothing in it asks Windows anything.
 */
const OWN = '.output-own';
const OWN_CLOSE = `${OWN}, .device-profiles__hint`;
export const OUTPUT_SHOTS: readonly IWalkShot[] = [
  { point: 1, seconds: 2.6, spot: '.right-content__fold', press: 'left' },
  { point: 1, seconds: 2.8, spot: '.device-profiles' },
  {
    point: 2,
    seconds: 2.6,
    focus: OWN_CLOSE,
    spot: '.output-own__fold',
    press: 'left',
  },
  {
    point: 2,
    seconds: 3.6,
    focus: OWN,
    spot: `${OWN} .switch`,
    press: 'left',
  },
  { point: 2, seconds: 3.4, focus: OWN, spot: '.output-own__list' },
  {
    point: 3,
    seconds: 4,
    focus: '.output-own, .output-spatial',
    spot: '.output-spatial',
  },
];
const OPEN = 1;
const LISTED = 3;
const OFF = 4;
/** The effects listed, switched off. */
export const OUTPUT_STILL = OFF;

export default function OutputLive({ shot }: IWalkDrawingProps) {
  return (
    <TourEqPage
      side={
        shot >= OPEN && (
          <OutputCard
            isOwnOpen={shot === LISTED || shot === OFF}
            ownOn={shot < OFF}
          />
        )
      }
    />
  );
}
