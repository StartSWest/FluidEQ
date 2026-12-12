/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IOutputLevel } from '../graph/outputLevel';

/**
 * WHERE A KNOB EQ NEEDLE STANDS for an output level (`DspKnobEqNeedles`).
 *
 * A VU meter reads how loud the sound is, not how high its peaks reach, so
 * it reads the output's average (`IOutputLevel.averageDb`). Fed the peak, as
 * it first was, both needles lay against the top of the scale through any
 * mastered record, whose peaks stand within a decibel or two of full scale
 * whatever it sounds like (Ivan, 2026-12-11: "always at max like
 * distorting").
 */

/**
 * The average level that reads 0 VU, dBFS. A loud master left as it is
 * averages about -9 dBFS and touches the red in its choruses, as a console
 * driven well does; music the rack has levelled averages about -14 and
 * swings round the middle of the scale.
 */
export const ZERO_VU_DBFS = -10;

/** The top of the scale, VU. */
export const TOP_VU = 3;

/**
 * How far over its average a mastered record's peaks stand, dB. For a feed
 * that carries peaks alone (a sender's frames over Share Audio): the needle
 * reads the peak less this rather than lying at the top.
 */
export const TYPICAL_CREST_DB = 10;

/**
 * A level on the scale: 0 at rest, 1 at its top, spread as a meter's
 * movement spreads it, evenly in voltage and so crowded at the low end.
 */
export const shareOfVu = (vu: number): number =>
  Math.min(1, Math.max(0, 10 ** (vu / 20) / 10 ** (TOP_VU / 20)));

/** Where the needle stands for a channel's level. */
export const needleShareOf = (level: IOutputLevel | undefined): number => {
  if (level === undefined) {
    return 0;
  }
  const average = level.averageDb ?? level.levelDb - TYPICAL_CREST_DB;
  return shareOfVu(average - ZERO_VU_DBFS);
};
