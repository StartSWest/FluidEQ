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
import { levelFraction } from 'common/sceneGridHeights';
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

/**
 * `spectrum` at one level across the whole band, `db` under the peak, on the
 * scale the live spectrum is packed on (`fillSpectrumTexels`: 0 at -40 dB,
 * 1 at the peak). The whole band, not a tone: a scene of towers reads each
 * tower at its middle, and a tone falling between two would stand both of
 * them lower than it is.
 */
export const fillLevelSpectrum = (spectrum: Uint8Array, db: number) => {
  spectrum.fill(Math.round(255 * Math.min(1, Math.max(0, levelFraction(db)))));
};

/**
 * Under this, a pixel did not change for the level: one of the eight-bit
 * picture's levels in twenty. A scene that rises for the music changes the
 * pixels it rises over by far more.
 */
const LEAST_PIXEL_CHANGE = 12 / 255;

/** Fewer columns than this share of the band changed: nothing rose. */
const LEAST_RISEN_SHARE = 0.25;

/**
 * Only the band's middle is read: its ends are where a scene tapers its
 * scenery into the panel's edges, by design.
 */
const BAND_END_SHARE = 0.2;

/**
 * How far past the band's floor, as a share of the band, a change is still
 * weighed as the graph's: a scene drawn up to ten decibels low still reads
 * as low, and scenery lit well under the band is not weighed at all.
 * Ridgeline's frozen lake lights under its band at every level, by more
 * than its summits' snow changes against a dusk sky; weighed with it, the
 * 0 dB summits of a half-height wave read 13 dB short, at their snow line,
 * where the dark rock starts.
 */
const UNDER_FLOOR_SHARE = 0.25;

/**
 * Across the columns, the reach that this share of them fall short of. A
 * row of peaks stands at its level on its summits, not in the dips between
 * them, and the middle column read Ridgeline's 0 dB at a half-height wave
 * 2.5 dB short: the band is 43 pixels tall there and the tolerance two. A
 * quarter of the columns standing higher (scenery in front of the graph, a
 * glow) still moves it no further than the highest of the rest.
 */
const REACH_SHARE = 0.75;

/**
 * How far up the panel the picture changed for a level, 0 at the bottom edge
 * to 1 at the top, or undefined when nothing rose: in each column of the
 * band's middle, the change furthest from the band's floor that is half the
 * largest in that column - so a tower's own top counts and the faint glow
 * round it does not - and across the columns the reach three in four fall
 * short of (`REACH_SHARE`). Only the rows the graph can stand in are
 * weighed: from a little under the floor to the panel's edge past the
 * ceiling. The luminance is as `readPixels` returns it, its first row the
 * bottom one.
 */
export const levelReach = (
  without: Float32Array,
  withLevel: Float32Array,
  width: number,
  height: number,
  rect: TGridRect,
): number | undefined => {
  const left = Math.max(0, Math.min(1, rect[0]));
  const right = Math.max(0, Math.min(1, rect[1]));
  const inset = (right - left) * BAND_END_SHARE;
  const from = Math.floor((left + inset) * width);
  const to = Math.min(width - 1, Math.ceil((right - inset) * width) - 1);
  if (to < from) {
    return undefined;
  }
  // From the ceiling's side towards the floor's: the band can be drawn
  // hanging from the top, its floor above its ceiling.
  const upright = rect[3] >= rect[2];
  const under = Math.abs(rect[3] - rect[2]) * UNDER_FLOOR_SHARE;
  const first = upright
    ? Math.max(0, Math.floor((rect[2] - under) * height))
    : 0;
  const last = upright
    ? height - 1
    : Math.min(height - 1, Math.ceil((rect[2] + under) * height) - 1);
  if (last < first) {
    return undefined;
  }
  const reaches: number[] = [];
  for (let column = from; column <= to; column += 1) {
    let most = 0;
    for (let row = first; row <= last; row += 1) {
      const at = row * width + column;
      most = Math.max(most, Math.abs(withLevel[at] - without[at]));
    }
    if (most >= LEAST_PIXEL_CHANGE) {
      for (let step = 0; step <= last - first; step += 1) {
        const row = upright ? last - step : first + step;
        const at = row * width + column;
        if (Math.abs(withLevel[at] - without[at]) >= most / 2) {
          reaches.push(upright ? (row + 1) / height : row / height);
          break;
        }
      }
    }
  }
  if (reaches.length < (to - from + 1) * LEAST_RISEN_SHARE) {
    return undefined;
  }
  // Further is up for a band standing on its floor, down for one hanging.
  reaches.sort((a, b) => (upright ? a - b : b - a));
  return reaches[Math.floor((reaches.length - 1) * REACH_SHARE)];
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
