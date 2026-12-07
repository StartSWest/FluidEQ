/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TFrequencyWindow } from '../graph/graphSceneZoom';
import { MAX_FREQUENCY, MIN_FREQUENCY } from '../graph/liveSpectrumFrames';

/**
 * The arithmetic of a closer look at a graph scene's frequencies on the
 * Studio's stage (`useStudioSceneZoom.ts`): the band a stage with no grid
 * hands the scene while it looks closer, where the spectrum's ends stand on
 * the screen, and which frequency lies under the pointer.
 */

type TBand = readonly [number, number, number, number];

/** What a stage with no grid spans: every frequency the spectrum carries. */
export const SPECTRUM_RANGE: TFrequencyWindow = [MIN_FREQUENCY, MAX_FREQUENCY];

const SPECTRUM_SPAN = Math.log(MAX_FREQUENCY / MIN_FREQUENCY);

/** Where `hz` lies along the spectrum: 0 at 20 Hz, 1 at 20 kHz. */
const spectrumShare = (hz: number) =>
  Math.log(hz / MIN_FREQUENCY) / SPECTRUM_SPAN;

/**
 * The band a stage with no grid hands a graph scene looking at `window`: the
 * window fills the width the whole spectrum filled, so the spectrum's ends
 * move out past the sides, as the graph's do when its plot narrows
 * (`sceneSpectrumRectFor`). The heights are the band's own.
 */
export const windowedBand = (
  band: TBand,
  window: TFrequencyWindow | undefined,
): TBand => {
  if (!window) {
    return band;
  }
  const [left, right, bottom, top] = band;
  const low = spectrumShare(window[0]);
  const span = Math.max(spectrumShare(window[1]) - low, Number.EPSILON);
  const width = right - left;
  return [
    left - (low / span) * width,
    left + ((1 - low) / span) * width,
    bottom,
    top,
  ];
};

/**
 * Where 20 Hz and 20 kHz stand across the stage's screen, in its CSS pixels.
 * `band` is the band the scene is handed, in shares of `panel` - the left and
 * the width of the box the scene fills, in the screen's pixels before a
 * closer look at the canvas - and `view` is that closer look: the picture
 * drawn `scale` times larger and moved `x` along.
 */
export const spectrumEndsOnScreen = (
  band: TBand,
  panel: readonly [number, number],
  view: { scale: number; x: number },
): readonly [number, number] => {
  const at = (share: number) =>
    view.x + (panel[0] + share * panel[1]) * view.scale;
  return [at(band[0]), at(band[1])];
};

/** The frequency at `x`, where the spectrum's ends stand at `ends`. */
export const frequencyAt = (
  x: number,
  ends: readonly [number, number],
): number => {
  const share = (x - ends[0]) / Math.max(ends[1] - ends[0], Number.EPSILON);
  return MIN_FREQUENCY * Math.exp(share * SPECTRUM_SPAN);
};

/** How many of the screen's pixels `window` spans, the ends at `ends`. */
export const windowWidthOnScreen = (
  window: TFrequencyWindow,
  ends: readonly [number, number],
): number =>
  ((ends[1] - ends[0]) * Math.log(window[1] / window[0])) / SPECTRUM_SPAN;
