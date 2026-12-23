/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TBandChannel } from '../../common/constants';
import type { IEqBandSettings, IEqSettings } from '../../common/dsp/chain';
import { curveShapeAt } from './curveShapes';
import { CURVE_TONE_STEPS } from './curveTone';
import { isHeardOn, rackPlaysEars } from './dspEqEars';
import { createEqResponses, type IEqResponses } from './dspEqResponses';
import { grainDepthAt, isDriven } from './driveGrain';
import { hasDynamicBand } from './eqEngagement';

/**
 * The Equaliser's curve as a theme's device is told of it. By what the page
 * says and not by a reading: readings come with the music, and a band is
 * moved in silence too. Only what a dynamic band does as it plays is a
 * reading (`device/readers/eq.ts`).
 *
 * The lines are dB at `CURVE_TONE_STEPS` + 1 points, from 20 Hz to 20 kHz
 * evenly along a logarithm.
 */
export interface IEqTone {
  /**
   * Five numbers a band, low to high: Hz, dB, Q, 1 or 0 for on, and its marks
   * (1 dynamic, 2 kept to the left ear, 4 to the right, and 8 times its
   * shape's place in `CURVE_SHAPES`).
   */
  bands: readonly number[];
  /** Every band at its full strength; the left ear, where the two differ. */
  full: readonly number[];
  /** With the dynamic bands at rest; none where no band is dynamic. */
  rest: readonly number[];
  /** The right ear's, while a band is kept to one ear. */
  fullRight: readonly number[];
  restRight: readonly number[];
  /** The subsonic cut alone, while there is one. */
  subsonic: readonly number[];
  /** How rough Saturation makes the curve at each point; none undriven. */
  grain: readonly number[];
}

/** How much of a band is applied, 0 to 1. */
type TShareOf = (band: IEqBandSettings, index: number) => number;

/** One ear's curve, with each band at its share. */
export const eqLine = (
  eq: IEqSettings,
  { hz, bands, subsonic }: IEqResponses,
  ear: TBandChannel,
  shareOf: TShareOf,
): number[] => {
  const twoEared = rackPlaysEars(eq);
  const heard = eq.bands.flatMap((band, index) => {
    const response = bands[index];
    return response && (!twoEared || isHeardOn(band, ear))
      ? [{ response, share: shareOf(band, index) }]
      : [];
  });
  return Array.from(hz, (_, point) =>
    heard.reduce(
      (sum, { response, share }) => sum + response[point] * share,
      subsonic?.[point] ?? 0,
    ),
  );
};

/** A thousandth of a decibel is a hundredth of a pixel, and a third of the text. */
const rounded = (value: number): number => Math.round(value * 1000) / 1000;

const marksOf = (band: IEqBandSettings, twoEared: boolean): number => {
  const ear = twoEared ? band.ear : undefined;
  return (
    (band.dynamic ? 1 : 0) +
    (ear === 'left' ? 2 : 0) +
    (ear === 'right' ? 4 : 0) +
    8 * curveShapeAt(band.type)
  );
};

const atFull: TShareOf = () => 1;
const atRest: TShareOf = ({ dynamic }) => (dynamic ? 0 : 1);

export const eqTone = (
  eq: IEqSettings,
  sampleRate: number,
  matched: boolean,
): IEqTone => {
  const responses = createEqResponses()(
    eq,
    sampleRate,
    matched,
    CURVE_TONE_STEPS,
  );
  const twoEared = rackPlaysEars(eq);
  const isMoving = hasDynamicBand(eq);
  const line = (ear: TBandChannel, shareOf: TShareOf) =>
    eqLine(eq, responses, ear, shareOf).map(rounded);
  return {
    bands: eq.bands.flatMap((band) => [
      band.frequency,
      band.gainDb,
      band.quality,
      band.enabled ? 1 : 0,
      marksOf(band, twoEared),
    ]),
    full: line('left', atFull),
    rest: isMoving ? line('left', atRest) : [],
    fullRight: twoEared ? line('right', atFull) : [],
    restRight: twoEared && isMoving ? line('right', atRest) : [],
    subsonic: responses.subsonic ? Array.from(responses.subsonic, rounded) : [],
    grain: isDriven(eq)
      ? Array.from(responses.hz, (hz) => rounded(grainDepthAt(eq, hz)))
      : [],
  };
};
