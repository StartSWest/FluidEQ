/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IChartPointData } from './ChartController';
import { sliceOfLongWindow, type IGraphBandLayout } from './graphSlices';

/**
 * THE FINER ANALYZER'S READING: the graph's own, with its grain left in
 * (Ivan, 2026-12-24: "I like the graph there is very fine").
 *
 * The graph reads a twelfth of an octave at a point, and a twelfth holds two
 * hundred lines of the long window at 10 kHz: added together they are a
 * smooth curve, and the notes and overtones inside it cannot be told apart.
 * Here a point is a forty-eighth, read as the LOUDEST LINE in it, which is
 * what keeps a single overtone a single hair.
 *
 * The ordinary reading stays the outline. The lines only say where inside it
 * the sound is: the loudest one of each twelfth stands where the graph
 * already draws that twelfth, and the others stand as far under it as they
 * are quieter. So the picture keeps its height, its slope and its timing when
 * the detail is switched on (a hit is up within the fast window,
 * `graphSlices.ts`), and a tone still reads its own level.
 *
 * NEVER FINER THAN THE CAPTURE. No point stands for less than three bins of
 * the long window, 9 Hz of it, and where a twelfth is itself no wider than
 * that (below 150 Hz) there is nothing inside it to tell apart: the outline is
 * drawn as it is.
 *
 * Costs nothing until it is asked for: it makes no transform of its own, only
 * a second look at the one the graph has just read.
 */

/** Ten octaves and a half of forty-eighths, and near two to each. */
export const FINE_POINTS = 960;

const FINE_OCTAVES = 1 / 48;
/** What the ordinary reading's points stand for, which the outline is. */
const OUTLINE_OCTAVES = 1 / 12;
/** The narrowest slice, in bins of the long window (`graphSlices.ts`). */
const FLOOR_BINS = 3;

/** An empty line, and as far under its outline as a gap is drawn. */
const SILENT_DB = -160;

export interface IFineBand {
  /** The frequency of each point: the graph's own span, laid finer. */
  axis: number[];
  /**
   * The levels, in the ordinary reading's decibels, from it and from the long
   * window's bins it was read from. The array is the same one every time.
   */
  read: (levels: Float64Array, lowData: Float32Array) => Float64Array;
}

/**
 * An ordinary reading laid on the finer axis: what is drawn where there is no
 * long window to read a second time - another PC's audio, a paused graph -
 * so the drawing keeps its size and its peaks as the music comes and goes.
 */
const spread: IChartPointData[] = [];
export const spreadFiner = (
  points: readonly IChartPointData[],
): IChartPointData[] => {
  const first = Math.log2(points[0].x);
  const octaves = Math.log2(points[points.length - 1].x) - first;
  for (let index = 0; index < FINE_POINTS; index += 1) {
    const share = index / (FINE_POINTS - 1);
    const at = share * (points.length - 1);
    const under = Math.min(points.length - 2, Math.floor(at));
    const from = points[under].y;
    spread[index] ??= { x: 0, y: 0 };
    spread[index].x = 2 ** (first + octaves * share);
    spread[index].y = from + (at - under) * (points[under + 1].y - from);
  }
  return spread;
};

/** The graph's own span, laid `points` fine. */
export const createFineAxis = (
  graphAxis: readonly number[],
  points: number = FINE_POINTS,
): number[] => {
  const first = Math.log2(graphAxis[0]);
  const octaves = Math.log2(graphAxis[graphAxis.length - 1]) - first;
  return Array.from(
    { length: points },
    (_value, index) => 2 ** (first + (octaves * index) / (points - 1)),
  );
};

export const createFineBand = (
  graph: IGraphBandLayout,
  points: number = FINE_POINTS,
): IFineBand => {
  const { binHz } = graph.low;
  const octaves =
    Math.log2(graph.axis[graph.axis.length - 1]) - Math.log2(graph.axis[0]);
  const axis = createFineAxis(graph.axis, points);
  // The bins of each point's own forty-eighth; none where it is narrower than
  // the floor, and there it is read as the graph reads one: three bins.
  const from = new Int32Array(points);
  const to = new Int32Array(points);
  /** How much of the grain is real at each point: none, up to all of it. */
  const grain = new Float64Array(points);
  axis.forEach((frequency, index) => {
    const bins = (frequency * FINE_OCTAVES * Math.LN2) / binHz;
    if (bins > FLOOR_BINS) {
      from[index] = Math.round(frequency / binHz - bins / 2);
      to[index] = Math.round(frequency / binHz + bins / 2);
    }
    const outline = (frequency * OUTLINE_OCTAVES * Math.LN2) / binHz;
    grain[index] = Math.min(
      1,
      Math.max(0, (outline - FLOOR_BINS) / FLOOR_BINS),
    );
  });
  /** How many points either side of one its twelfth reaches. */
  const reach = Math.round((OUTLINE_OCTAVES / 2 / octaves) * (points - 1));
  const step = (graph.axis.length - 1) / (points - 1);
  const lines = new Float64Array(points);
  const fine = new Float64Array(points);

  return {
    axis,
    read: (levels, lowData) => {
      for (let index = 0; index < points; index += 1) {
        if (to[index] === 0) {
          lines[index] =
            grain[index] > 0
              ? sliceOfLongWindow(graph, axis[index], FLOOR_BINS)
              : 0;
        } else {
          let loudest = SILENT_DB;
          const last = Math.min(to[index], lowData.length - 1);
          for (let bin = from[index]; bin <= last; bin += 1) {
            if (lowData[bin] > loudest) {
              loudest = lowData[bin];
            }
          }
          lines[index] = loudest;
        }
      }
      for (let index = 0; index < points; index += 1) {
        const at = index * step;
        const under = Math.min(levels.length - 2, Math.floor(at));
        const outline =
          levels[under] + (at - under) * (levels[under + 1] - levels[under]);
        let relief = 0;
        if (grain[index] > 0) {
          let loudest = lines[index];
          const last = Math.min(points - 1, index + reach);
          for (let near = Math.max(0, index - reach); near <= last; near += 1) {
            // Next to where the grain begins the points hold no line yet.
            if (grain[near] > 0 && lines[near] > loudest) {
              loudest = lines[near];
            }
          }
          relief = (lines[index] - loudest) * grain[index];
        }
        fine[index] = outline + relief;
      }
      return fine;
    },
  };
};
