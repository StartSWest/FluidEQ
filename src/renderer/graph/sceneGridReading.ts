/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  BAND_OCTAVES,
  spectrumU,
  type IGridToneReading,
  type TGridRect,
} from 'common/sceneGridCheck';
import { SPECTRUM_TEXELS } from 'common/sceneUniformContract';

/**
 * How the grid check (`common/sceneGridCheck.ts`) reads a scene: the tone it
 * plays it, and where the picture changed for it. Pure, so the worker that
 * draws (`sceneStillGrid.ts`) and the tests share every number.
 */

/**
 * The tone as the spectrum carries it: a peak an eighth of an octave either
 * side, near the top of the scale. Wider than an analyser draws a pure tone
 * (a twelfth of an octave), so a scene of bars that reads the spectrum only
 * at each bar's middle still sees a tone that falls between two of them, and
 * lights both by as much as each stands from it.
 */
const TONE_SIGMA_OCTAVES = 1 / 8;
const TONE_LEVEL = 0.9;
/** Past three sigmas the peak is under a level and is left at nothing. */
const TONE_REACH = 3;

/** `spectrum` silent, or carrying a pure tone at `hz`. */
export const fillToneSpectrum = (spectrum: Uint8Array, hz?: number) => {
  spectrum.fill(0);
  if (hz === undefined) {
    return;
  }
  const sigma = (TONE_SIGMA_OCTAVES / BAND_OCTAVES) * (SPECTRUM_TEXELS - 1);
  const centre = spectrumU(hz) * (SPECTRUM_TEXELS - 1);
  const from = Math.max(0, Math.floor(centre - TONE_REACH * sigma));
  const to = Math.min(
    SPECTRUM_TEXELS - 1,
    Math.ceil(centre + TONE_REACH * sigma),
  );
  for (let texel = from; texel <= to; texel += 1) {
    const away = (texel - centre) / sigma;
    spectrum[texel] = Math.round(
      255 * TONE_LEVEL * Math.exp(-(away * away) / 2),
    );
  }
};

/** Rec. 709 luminance of every pixel of `rgba`, 0..1, into `into`. */
export const luminanceOf = (rgba: Uint8Array, into: Float32Array) => {
  for (let pixel = 0; pixel < into.length; pixel += 1) {
    const at = pixel * 4;
    into[pixel] =
      (0.2126 * rgba[at] + 0.7152 * rgba[at + 1] + 0.0722 * rgba[at + 2]) / 255;
  }
};

const median = (values: Float32Array) => {
  const sorted = Float32Array.from(values).sort();
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
};

/**
 * How much each column of the picture changed for the tone: the mean change
 * of its pixels, either way - a bar can rise dark over a bright sky - less
 * what every column changed by. A scene that also brightens as a whole when
 * it hears anything moves every column alike, and that is taken off.
 */
export const columnChanges = (
  without: Float32Array,
  withTone: Float32Array,
  width: number,
  height: number,
): Float32Array => {
  const columns = new Float32Array(width);
  for (let row = 0; row < height; row += 1) {
    const start = row * width;
    for (let column = 0; column < width; column += 1) {
      columns[column] += Math.abs(
        withTone[start + column] - without[start + column],
      );
    }
  }
  for (let column = 0; column < width; column += 1) {
    columns[column] /= Math.max(1, height);
  }
  const floor = median(columns);
  return columns.map((change) => Math.max(0, change - floor));
};

/**
 * Under this, nothing lit: a column changing by a quarter of one level of
 * eight bits on average. The two frames are the same instant of the same
 * program, so a scene that does not answer the tone changes not one pixel.
 */
const LEAST_CHANGE = 0.25 / 255;

/** What lit is looked for this far either side of where most did. */
const REACH_OCTAVES = 1;

/**
 * Where a tone lit the picture: the middle, weighted by how much each column
 * changed, of every column within an octave of the brightest change that
 * changed half as much as it, and the width from the first of them to the
 * last. Two bars a tone falls between both count, so it reads between them,
 * where it is; a glow round a bar is under half and does not.
 */
export const litPlace = (
  changes: Float32Array,
  rect: TGridRect,
): IGridToneReading['lit'] => {
  const width = changes.length;
  let peak = 0;
  let peakAt = 0;
  changes.forEach((change, column) => {
    if (change > peak) {
      peak = change;
      peakAt = column;
    }
  });
  if (peak < LEAST_CHANGE) {
    return undefined;
  }
  const reach = Math.max(
    1,
    Math.round(
      (Math.abs(rect[1] - rect[0]) * width * REACH_OCTAVES) / BAND_OCTAVES,
    ),
  );
  let weight = 0;
  let moment = 0;
  let first = peakAt;
  let last = peakAt;
  const from = Math.max(0, peakAt - reach);
  const to = Math.min(width - 1, peakAt + reach);
  for (let column = from; column <= to; column += 1) {
    if (changes[column] >= peak / 2) {
      weight += changes[column];
      moment += changes[column] * (column + 0.5);
      first = Math.min(first, column);
      last = Math.max(last, column);
    }
  }
  return { x: moment / weight / width, width: (last - first + 1) / width };
};
