/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo, useSyncExternalStore } from 'react';

/**
 * A closer look at a stretch of frequencies, grid and scene together, over a
 * graph scene and nothing else (Ivan, 2026-12-06: "solo cuando esta la
 * escena plus, no cuando esta los analizers, si solo con escenas de
 * grafica"). A graph scene draws each frequency where the band it is handed
 * says (`common/sceneGraph.ts`), so narrowing the plot's frequencies widens
 * the band past the panel and the scene follows the grid exactly; any other
 * scene is a picture under the grid, which a zoom would only part from it.
 *
 * The window is the scene's alone: it is kept with the look it was made on,
 * goes back to the whole range when that scene leaves the graph, and is
 * never saved - a graph that opens zoomed in reads as broken.
 *
 * Every step is in log frequency, the plot's own measure, so a notch of the
 * wheel narrows an octave at 50 Hz as much as one at 5 kHz.
 */

export type TFrequencyWindow = readonly [number, number];

/** The narrowest stretch the plot shows: one octave across its width. */
const NARROWEST_SPAN = Math.log(2);
/** One notch of a mouse wheel (100 px of deltaY): the scene camera's step. */
const ZOOM_PER_PX = 0.0015;
/** Wider than the range less this, in log units, is the whole range. */
const WHOLE_SLACK = 1e-6;

/** `[low, high]` slid inside `range` without changing its span. */
const inside = (
  range: TFrequencyWindow,
  low: number,
  high: number,
): TFrequencyWindow | undefined => {
  const floor = Math.log(range[0]);
  const ceiling = Math.log(range[1]);
  const span = high - low;
  if (span >= ceiling - floor - WHOLE_SLACK) {
    return undefined;
  }
  const from = Math.min(ceiling - span, Math.max(floor, low));
  return [Math.exp(from), Math.exp(from + span)];
};

/**
 * `window` (the whole `range` when undefined) zoomed by `deltaY` pixels of
 * wheel about `atHz`, which stays under the pointer: up, negative, is closer.
 * Undefined is the whole range again.
 */
export const zoomedWindow = (
  range: TFrequencyWindow,
  window: TFrequencyWindow | undefined,
  deltaY: number,
  atHz: number,
): TFrequencyWindow | undefined => {
  const [low, high] = (window ?? range).map(Math.log);
  const at = Math.min(high, Math.max(low, Math.log(atHz)));
  const factor = Math.exp(deltaY * ZOOM_PER_PX);
  let from = at - (at - low) * factor;
  let to = at + (high - at) * factor;
  if (to - from < NARROWEST_SPAN) {
    // Held at an octave with the pointer's frequency where it was across it.
    const share = (at - from) / Math.max(to - from, Number.EPSILON);
    from = at - share * NARROWEST_SPAN;
    to = from + NARROWEST_SPAN;
  }
  return inside(range, from, to);
};

/**
 * `window` slid by `share` of its own width: positive towards the treble, as
 * a page scrolled right shows what lies right of it.
 */
export const pannedWindow = (
  range: TFrequencyWindow,
  window: TFrequencyWindow,
  share: number,
): TFrequencyWindow | undefined => {
  const [low, high] = window.map(Math.log);
  const step = share * (high - low);
  return inside(range, low + step, high + step);
};

/**
 * `window` as it fits `range`: the range may have changed under it (the View
 * menu, the grid switched off), and a window past its ends would draw a plot
 * of nothing.
 */
export const windowWithin = (
  range: TFrequencyWindow,
  window: TFrequencyWindow | undefined,
): TFrequencyWindow | undefined =>
  window && inside(range, Math.log(window[0]), Math.log(window[1]));

/**
 * The bands a plot looking at `window` draws a handle for: those inside it,
 * and a selected one wherever it is, so a drag that carries a band out keeps
 * hold of it. The rest leave the plot. A band past the scale stands on the
 * plot's edge (`handleXInPlot`), which holds for the odd band past a span's
 * end; looking at one octave, it stood a 15-band EQ there in two piles.
 */
export const bandsInWindow = <
  TBand extends { selected: boolean; data: { x: number } },
>(
  bands: TBand[],
  window: TFrequencyWindow | undefined,
): TBand[] =>
  window
    ? bands.filter(
        ({ selected, data }) =>
          selected || (data.x >= window[0] && data.x <= window[1]),
      )
    : bands;

let zoom: { lookId: string; window: TFrequencyWindow } | undefined;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** The window shown over the scene `lookId`; undefined is the whole range. */
export const setGraphSceneZoom = (
  lookId: string,
  window: TFrequencyWindow | undefined,
) => {
  zoom = window ? { lookId, window } : undefined;
  listeners.forEach((listener) => listener());
};

/** Back to the whole range, if `lookId` is the scene the window was made on. */
export const forgetGraphSceneZoom = (lookId: string) => {
  if (zoom?.lookId === lookId) {
    setGraphSceneZoom(lookId, undefined);
  }
};

/** The window over the graph scene `lookId`, or undefined for the whole range. */
export const useGraphSceneZoom = (
  lookId: string | undefined,
): TFrequencyWindow | undefined => {
  const read = () =>
    lookId !== undefined && zoom?.lookId === lookId ? zoom.window : undefined;
  return useSyncExternalStore(subscribe, read, () => undefined);
};

/**
 * The window the plot shows over the scene `lookId`, fitted to `range`, as
 * one object for as long as neither moves: a window rebuilt each render
 * rebuilds the frequency scale, and with it the scene's band, which restarts
 * the scene's frame loop.
 */
export const useGraphSceneWindow = (
  lookId: string | undefined,
  range: TFrequencyWindow,
): TFrequencyWindow | undefined => {
  const window = useGraphSceneZoom(lookId);
  return useMemo(() => windowWithin(range, window), [range, window]);
};
