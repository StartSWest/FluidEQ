/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { MAX_GAIN, MIN_GAIN } from 'common/constants';
import { GRID_CHECK_NYQUIST_HZ } from 'common/sceneGridEdges';
import { levelFraction } from 'common/sceneGridHeights';
import {
  SPECTRUM_FULL_LOW_HZ,
  SPECTRUM_FULL_OCTAVES,
  SPECTRUM_FULL_TEXELS,
  fillSpectrumFullTexels,
  spectrumFullDataFor,
  spectrumFullTexelHz,
  spectrumFullU,
  type TSpectrumFullData,
} from 'common/sceneSpectrumFull';
import { TONE_LEVEL, TONE_REACH, TONE_SIGMA_OCTAVES } from './sceneGridReading';
import { createSceneSlope } from './sceneSlope';

/**
 * What the grid check (`common/sceneGridCheck.ts`) plays a scene on the whole
 * spectrum, `uSpectrumFull` (`common/sceneSpectrumFull.ts`), beside what
 * `sceneGridReading.ts` puts in `uSpectrum`: the same tone, the same level,
 * the same slope, out to 10 Hz and up to the check's Nyquist. Pure, so the
 * worker that draws (`sceneStillGrid.ts`) and the tests share every number.
 */

/**
 * The whole spectrum the check hands a scene (`uSpectrumFull`) holds music
 * from 10 Hz to the check's Nyquist, 24 kHz at 48 kHz, and nothing above.
 */
export const GRID_FULL_DATA: TSpectrumFullData = spectrumFullDataFor(
  SPECTRUM_FULL_LOW_HZ,
  GRID_CHECK_NYQUIST_HZ,
);

/** The last texel of the whole spectrum that holds the check's music. */
const LAST_GRID_TEXEL = Math.round(
  GRID_FULL_DATA[1] * SPECTRUM_FULL_TEXELS - 0.5,
);

/**
 * `full` (the whole spectrum's texels) silent, or carrying the same pure
 * tone `fillToneSpectrum` puts in `uSpectrum`, an eighth of an octave
 * either side, at `hz` on its own axis - under 20 Hz and over 20 kHz too,
 * where `uSpectrum` has nothing - and cut at the check's Nyquist, past
 * which nothing is measured. The data it holds.
 */
export const fillToneSpectrumFull = (
  full: Uint8Array,
  hz?: number,
): TSpectrumFullData => {
  full.fill(0);
  if (hz === undefined) {
    return GRID_FULL_DATA;
  }
  const sigma =
    (TONE_SIGMA_OCTAVES * SPECTRUM_FULL_TEXELS) / SPECTRUM_FULL_OCTAVES;
  // In texel coordinates, where texel i's centre is at i.
  const centre = spectrumFullU(hz) * SPECTRUM_FULL_TEXELS - 0.5;
  const from = Math.max(0, Math.floor(centre - TONE_REACH * sigma));
  const to = Math.min(LAST_GRID_TEXEL, Math.ceil(centre + TONE_REACH * sigma));
  for (let texel = from; texel <= to; texel += 1) {
    const away = (texel - centre) / sigma;
    full[texel] = Math.round(255 * TONE_LEVEL * Math.exp(-(away * away) / 2));
  }
  return GRID_FULL_DATA;
};

/**
 * `full` at one level from 10 Hz to the check's Nyquist, as
 * `fillLevelSpectrum` holds `uSpectrum`, and nothing above. The data it
 * holds.
 */
export const fillLevelSpectrumFull = (
  full: Uint8Array,
  db: number,
): TSpectrumFullData => {
  full.fill(0);
  full.fill(
    Math.round(255 * Math.min(1, Math.max(0, levelFraction(db)))),
    0,
    LAST_GRID_TEXEL + 1,
  );
  return GRID_FULL_DATA;
};

/**
 * The whole spectrum's texels as a scene hears them with the analyser slope
 * at `dbPerOctave`, as `tiltSpectrum` tips `uSpectrum`: each texel inside
 * `data` a point at its own frequency, through a slope of its own, laid back
 * exactly where it was (`fillSpectrumFullTexels` meets every point on its
 * texel's centre). Past `data` nothing is measured and nothing is tipped.
 */
export const tiltSpectrumFull = (
  full: Uint8Array,
  dbPerOctave: number,
  data: TSpectrumFullData,
) => {
  const first = Math.round(data[0] * SPECTRUM_FULL_TEXELS - 0.5);
  const last = Math.round(data[1] * SPECTRUM_FULL_TEXELS - 0.5);
  if (last < first) {
    return;
  }
  const points = Array.from({ length: last - first + 1 }, (_, at) => ({
    x: spectrumFullTexelHz(first + at),
    y: MIN_GAIN + ((MAX_GAIN - MIN_GAIN) * full[first + at]) / 255,
  }));
  fillSpectrumFullTexels(
    createSceneSlope().apply(points, dbPerOctave, MIN_GAIN, MAX_GAIN, 0),
    full,
    MIN_GAIN,
    MAX_GAIN,
  );
};
