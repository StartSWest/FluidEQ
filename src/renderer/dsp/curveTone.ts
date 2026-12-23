/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IEqSettings } from '../../common/dsp/chain';
import { curveShapeAt } from './curveShapes';
import { createEqResponses } from './dspEqResponses';

/**
 * The Curve as a theme's device is told of it. By what the page says and not
 * by a reading: readings come with the music, and a curve is changed in
 * silence too.
 */
export interface ICurveTone {
  /** Five numbers a band, as it is written: Hz, dB, Q, 1 or 0 for on, shape. */
  bands: readonly number[];
  /** dB at each of `CURVE_TONE_STEPS` + 1 points: what plays, at its strength. */
  heard: readonly number[];
  /** The same points at 100 %: the curve as it is written. */
  chosen: readonly number[];
  /** What it was changed from, at the strength; none while nothing is. */
  original: readonly number[];
  /** Where a genre has its numbered notes, in Hz and in their order. */
  pins: readonly number[];
}

/** Steps along a logarithm from 20 Hz to 20 kHz: eight in a third of an octave. */
export const CURVE_TONE_STEPS = 240;

/** No curve plays: a device draws its page at rest. */
export const NO_TONE: ICurveTone = {
  bands: [],
  heard: [],
  chosen: [],
  original: [],
  pins: [],
};

/** A thousandth of a decibel is a hundredth of a pixel, and a third of the text. */
const rounded = (db: number): number => Math.round(db * 1000) / 1000;

/** What a curve does, at the points a device draws it by. */
export const curveLine = (
  eq: IEqSettings,
  sampleRate: number,
  matched: boolean,
): number[] => {
  const { hz, bands, subsonic } = createEqResponses()(
    eq,
    sampleRate,
    matched,
    CURVE_TONE_STEPS,
  );
  return Array.from(hz, (_, point) =>
    rounded(
      bands.reduce((sum, band) => sum + (band?.[point] ?? 0), 0) +
        (subsonic?.[point] ?? 0),
    ),
  );
};

export const curveNumbers = ({ bands }: IEqSettings): number[] =>
  bands.flatMap(({ frequency, gainDb, quality, enabled, type }) => [
    frequency,
    gainDb,
    quality,
    enabled ? 1 : 0,
    curveShapeAt(type),
  ]);
