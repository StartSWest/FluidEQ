/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type {
  IChartCurveData,
  IChartGradientStop,
  IChartLineDataPointsById,
  IChartPointData,
} from './ChartController';
import type { TLayerLines } from './layerLines';

/**
 * What the graph remembers of its last drawing, layer by layer, so a change
 * to one layer draws that layer and the output it adds up to and nothing
 * else.
 *
 * Smart correction moves its layer by itself while the music plays, up to
 * twice a second, and every one of those steps used to rebuild every layer's
 * curve — the preset's, the headphone correction's, the driver's, the Tone's,
 * the bands' — through the same biquad sums, and hand every one of them to
 * the chart as a new curve, so each was laid out again as a path: 110 ms of
 * the window's main thread per step in the app harness (2026-11-28), for two
 * lines that had moved. A step now redraws the Smart line and the output.
 *
 * Kept outside React's memo on purpose. Each step is shown as a transition
 * (`smartEqLive.ts`), and React throws a transition's render away whenever
 * something more urgent arrives, its `useMemo` results with it, then renders
 * it again from the start: with the layers in a `useMemo` each the window
 * paid for the whole drawing as many times as the step was interrupted. An
 * answer here is kept by its inputs alone, so a render begun again — or one
 * React never commits — finds it, and can never be handed a stale one.
 */

/** One remembered answer, kept while each of its inputs is the same value. */
export type TKept<T> = (inputs: readonly unknown[], build: () => T) => T;

const keeper = <T>(): TKept<T> => {
  let last: { inputs: readonly unknown[]; value: T } | undefined;
  return (inputs, build) => {
    if (
      last !== undefined &&
      last.inputs.length === inputs.length &&
      last.inputs.every((input, index) => Object.is(input, inputs[index]))
    ) {
      return last.value;
    }
    const value = build();
    last = { inputs, value };
    return value;
  };
};

/** A layer's own lines, and the curve they add up to. */
export interface ILayerDrawing {
  lines: IChartLineDataPointsById;
  curve: IChartPointData[] | undefined;
}

/** The impulse's response, as a line of the sum and as a curve of its own. */
export interface IConvolutionDrawing {
  lines: IChartLineDataPointsById;
  points: IChartPointData[];
}

/**
 * The custom file's lines and its own preamp, and its curve where it draws
 * one: lines, or a preamp of its own.
 */
export interface ICustomDrawing {
  lines: IChartLineDataPointsById;
  preAmp: number;
  curve: IChartPointData[] | undefined;
}

/** The bands, as the EQ curve draws them and as the output sums them. */
export interface IEqDrawing {
  /** Each band's own line; none for a curve given whole, or a switched-off EQ. */
  bands: IChartLineDataPointsById;
  /** What the output curve adds for the EQ: the bands as the mode plays them. */
  applied: IChartLineDataPointsById;
  /** The EQ curve: both ears, or the left ear's while one band keeps to one. */
  curve: IChartPointData[];
  /** The right ear's curve, while a band is kept to one ear. */
  rightEar: IChartPointData[] | undefined;
}

/**
 * The curves handed to the chart, each the very object it was given last
 * time while nothing in it changed: the chart's `Curve` is memoised on that
 * object, so an unchanged layer is not laid out again as a path, and the
 * list itself is the same list while none of them changed.
 */
const keepUnchangedCurves = () => {
  let previous: IChartCurveData[] = [];
  const sameLine = (
    before: IChartCurveData['line'],
    after: IChartCurveData['line'],
  ) => {
    const keys = Object.keys(after) as Array<keyof IChartCurveData['line']>;
    return (
      keys.length === Object.keys(before).length &&
      keys.every((key) => Object.is(before[key], after[key]))
    );
  };
  return (next: IChartCurveData[]): IChartCurveData[] => {
    const byId = new Map(previous.map((curve) => [curve.id, curve]));
    const kept = next.map((curve) => {
      const before = byId.get(curve.id);
      return before !== undefined &&
        before.name === curve.name &&
        Object.is(before.controlPoint, curve.controlPoint) &&
        sameLine(before.line, curve.line)
        ? before
        : curve;
    });
    const isSameList =
      kept.length === previous.length &&
      kept.every((curve, index) => curve === previous[index]);
    if (!isSameList) {
      previous = kept;
    }
    return previous;
  };
};

/** One graph's memory: a new one per graph, kept for as long as it is drawn. */
export const createChartCurveCache = () => ({
  lines: keeper<TLayerLines>(),
  voicing: keeper<ILayerDrawing>(),
  driver: keeper<ILayerDrawing>(),
  headphone: keeper<ILayerDrawing>(),
  smart: keeper<ILayerDrawing>(),
  tone: keeper<ILayerDrawing>(),
  convolution: keeper<IConvolutionDrawing>(),
  custom: keeper<ICustomDrawing>(),
  eq: keeper<IEqDrawing>(),
  gradient: keeper<IChartGradientStop[]>(),
  output: keeper<IChartPointData[]>(),
  curves: keepUnchangedCurves(),
});

export type TChartCurveCache = ReturnType<typeof createChartCurveCache>;
