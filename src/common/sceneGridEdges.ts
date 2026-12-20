/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TGridRect } from './sceneGridCheck';

/**
 * Whether a graph scene carries on past the spectrum it reads, out to the
 * plot's ends: the grid check's third part, beside the frequencies
 * (`sceneGridCheck.ts`) and the heights (`sceneGridHeights.ts`).
 *
 * `uSpectrum`, the shared points, runs from 20 Hz to 20 kHz, and the graph's
 * View menu draws wider than that: 10 Hz to 20 kHz by default, and 10 Hz to
 * 30 kHz at its widest (`graphFrequencyRanges.ts`). The whole spectrum,
 * `uSpectrumFull` (`sceneSpectrumFull.ts`), carries the music out there as
 * far as it was measured. A scene that draws only between r.x and r.y
 * leaves an empty strip at the plot's side - Ivan's screenshot of
 * "Afterglow Wave" on 2026-12-09, its wave and its body starting at 20 Hz
 * with nothing in the octave under it - and the check passed it, because
 * every tone it plays is well inside the band and a tone near a place's
 * edge is not judged at all.
 *
 * The window plays the whole band at each of the check's levels and reads,
 * in each strip, how much of it moved with the music against the band's own
 * middle (`edgeCoverage` in `sceneGridReading.ts`), on both spectra. A
 * scene that reads the whole spectrum out there, or lets its body fall away
 * towards the plot's side by design, moves most of the strip; a scene that
 * stops at 20 Hz moves none of it. One that carries `uSpectrum`'s edge
 * reading on moves it too - a level is everywhere - and is caught by the
 * tones past each end instead (`GRID_CHECK_TONES`), which light nothing in
 * it.
 */

export type TGridEdgeSide = 'low' | 'high';

/**
 * The check plays music measured at 48 kHz, the commonest output: the whole
 * spectrum it hands a scene stops at Nyquist, 24 kHz, with nothing above, as
 * a listener's graph usually does. Above it there is nothing for a scene to
 * move with, so a strip is judged only up to it.
 */
export const GRID_CHECK_NYQUIST_HZ = 24000;

/** The spectrum's own ends: what the band's two sides stand for. */
export const SPECTRUM_LOW_HZ = 20;
export const SPECTRUM_HIGH_HZ = 20000;

/**
 * Under this, a plot's end past the spectrum is not a strip to judge: a
 * sliver the panel's own edge and a scene's anti-aliasing account for.
 * Every span the View menu offers has either none or a quarter of an octave
 * and more (10 Hz is an octave under 20 Hz; the check's 24 kHz Nyquist, under
 * the 30 kHz span, 0.26 over 20 kHz).
 */
const LEAST_STRIP_OCTAVES = 1 / 4;

/** One end of a plot that lies past the spectrum. */
export interface IGridEdgeStrip {
  side: TGridEdgeSide;
  /** The plot's end and the spectrum's, low to high, in Hz. */
  fromHz: number;
  toHz: number;
  /** The same two across the panel, 0..1 from its left, left first. */
  left: number;
  right: number;
}

/** Where `hz` stands across the panel, on the band's own log scale. */
const panelX = (rect: TGridRect, hz: number) =>
  rect[0] +
  ((rect[1] - rect[0]) * Math.log(hz / SPECTRUM_LOW_HZ)) /
    Math.log(SPECTRUM_HIGH_HZ / SPECTRUM_LOW_HZ);

/**
 * The strips of a plot spanning `range` that lie past the spectrum, given
 * where the band stands (`rect`), the high one up to the check's Nyquist at
 * most. None on a span inside 20 Hz-20 kHz.
 */
export const edgeStripsOf = (
  range: readonly [number, number],
  rect: TGridRect,
): IGridEdgeStrip[] => {
  const strips: IGridEdgeStrip[] = [];
  const strip = (side: TGridEdgeSide, fromHz: number, toHz: number) => {
    const a = panelX(rect, fromHz);
    const b = panelX(rect, toHz);
    strips.push({
      side,
      fromHz,
      toHz,
      left: Math.min(a, b),
      right: Math.max(a, b),
    });
  };
  if (Math.log2(SPECTRUM_LOW_HZ / range[0]) >= LEAST_STRIP_OCTAVES) {
    strip('low', range[0], SPECTRUM_LOW_HZ);
  }
  const top = Math.min(range[1], GRID_CHECK_NYQUIST_HZ);
  if (Math.log2(top / SPECTRUM_HIGH_HZ) >= LEAST_STRIP_OCTAVES) {
    strip('high', SPECTRUM_HIGH_HZ, top);
  }
  return strips;
};

/**
 * How much of one strip moved with the music, 0..1, against how much of the
 * band's middle did: 1 where the strip moves as the band does, gaps between
 * bars and all. Absent where it could not be read (no level rose in the band
 * itself).
 */
export interface IGridEdgeReading {
  side: TGridEdgeSide;
  covered?: number;
}

/**
 * The share of a strip that has to move with the music, against the band. A
 * strip carried on at the edge's value moves as the band does; a body that
 * falls away towards the plot's side by design - linearly to nothing at the
 * very end - still moves three quarters of it under the quarter-of-the-band
 * bar a column has to clear (`EDGE_SHARE_OF_BAND`). Half is where a scene
 * that runs on stops and one that stops runs on: a glow spilling past a line
 * that ends at 20 Hz lights a few columns next to it, never half an octave.
 * Measured on FluidEQ's own scenes on 2026-12-09: Alpine and Neon City, which
 * carry on, 65 to 100% (Alpine's least on the ultra-wide graph); the
 * starter's bars 94 to 96%; Jellyfish, whose strands start at 20 Hz, 0%.
 */
export const LEAST_EDGE_COVERED = 0.5;

export interface IGridEdgeVerdict extends IGridEdgeStrip {
  /** As read; absent where it could not be. */
  covered?: number;
  ok: boolean;
}

export interface IGridEdgesVerdict {
  /** Every strip the case has, low first. */
  strips: IGridEdgeVerdict[];
  ok: boolean;
}

/**
 * Each strip held to `LEAST_EDGE_COVERED`. A strip that could not be read
 * fails: the band's middle did not move for any level, which the heights
 * already call out, and a pass here would say the scene carries on.
 */
export const judgeGridEdges = (
  range: readonly [number, number],
  rect: TGridRect,
  readings: readonly IGridEdgeReading[],
): IGridEdgesVerdict => {
  const strips = edgeStripsOf(range, rect).map((strip): IGridEdgeVerdict => {
    const covered = readings.find(({ side }) => side === strip.side)?.covered;
    return {
      ...strip,
      ...(covered === undefined ? {} : { covered }),
      ok: covered !== undefined && covered >= LEAST_EDGE_COVERED,
    };
  });
  return { strips, ok: strips.every(({ ok }) => ok) };
};
