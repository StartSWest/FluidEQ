/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { AxisScale, NumberValue } from 'd3';
import type { TBandChannel } from 'common/constants';
import type { IDeviceState } from '../device/devicePiece';
import { handleXInPlot } from './bandHandlePosition';
import { EQ_CURVE_ID, RIGHT_EAR_CURVE_ID } from './chartCurves';
import type { IChartPointData, IEditableChartPoint } from './ChartController';
import type { TWidthGrips } from './widthGrips';
import type { IWidthHold } from './widthHold';

/**
 * What the main graph tells the worn theme of its EQ (Ivan, 2026-12-24: "also
 * the graph nodes they aren't being themable ... so is not always same lines
 * and nodes with the circle inside and outside"): the line and the bands' nodes
 * where the graph itself would draw them, in the plot's own CSS pixels, so that
 * the theme's drawing stands exactly where the hand finds each band.
 */

/** The theme's piece that draws them, by the name its devices go by. */
export const GRAPH_EQ_DEVICE = 'graph-eq';

/** The curves it draws in the graph's place. */
export const THEMED_CURVES: ReadonlySet<string> = new Set([
  EQ_CURVE_ID,
  RIGHT_EAR_CURVE_ID,
]);

/** From this wide on, a plot is a large window's (`deviceFit.ts`). */
const LARGE_FROM = 1300;

/** One band's node, as the piece is told of it. */
export interface IGraphEqNode {
  x: number;
  y: number;
  /** As its slider is numbered: by frequency, from one. */
  number: number;
  isOn: boolean;
  isPicked: boolean;
  isNear: boolean;
  /** The one ear it plays on; none for both. */
  ear?: TBandChannel;
  color: string;
  /**
   * The one band in hand's, for a piece that has `node.width` among its
   * places: where its two grips stand, level with the node, one of them alone
   * at the plot's ends, and the Q they set.
   */
  width?: TWidthGrips & { quality: number; isNear: boolean; isHeld: boolean };
}

export interface IGraphEqCurves {
  /** The EQ's own line, the left ear's where the two differ. */
  line?: readonly IChartPointData[];
  right?: readonly IChartPointData[];
  /** The one band in hand by itself. */
  own?: readonly IChartPointData[];
}

export interface IGraphEqPlot {
  xScale: AxisScale<NumberValue>;
  yScale: AxisScale<NumberValue>;
  /** The box drawn on, and where the scales' own corner stands in it. */
  width: number;
  height: number;
  left: number;
  top: number;
  /** The scales' box, from that corner: no line is drawn past it. */
  plotWidth: number;
  plotHeight: number;
  plotLeft: number;
}

/** A curve as `x, y, x, y ...` in pixels. */
const pixelsOf = (
  points: readonly IChartPointData[] | undefined,
  { xScale, yScale, left, top }: IGraphEqPlot,
): Float32Array | undefined => {
  if (!points) {
    return undefined;
  }
  const at = new Float32Array(points.length * 2);
  points.forEach(({ x, y }, index) => {
    at[index * 2] = left + Number(xScale(x));
    at[index * 2 + 1] = top + Number(yScale(y));
  });
  return at;
};

const widthOf = (
  { grips: { low, high }, quality, touch }: IWidthHold,
  left: number,
): IGraphEqNode['width'] => ({
  ...(low === undefined ? {} : { low: left + low }),
  ...(high === undefined ? {} : { high: left + high }),
  quality,
  isNear: touch !== undefined,
  isHeld: touch === 'held',
});

const nodesOf = (
  points: readonly IEditableChartPoint[],
  { xScale, yScale, left, top }: IGraphEqPlot,
  inHand: IWidthHold | undefined,
): IGraphEqNode[] =>
  [...points]
    .sort((one, other) => one.data.x - other.data.x)
    .map(({ id, data, isEnabled, selected, hovered, ear, color }, index) => ({
      x: left + handleXInPlot(Number(xScale(data.x)) || 0, xScale.range()),
      y: top + (Number(yScale(data.y)) || 0),
      number: index + 1,
      isOn: isEnabled,
      isPicked: selected,
      isNear: hovered,
      ...(ear ? { ear } : {}),
      color,
      ...(inHand?.id === id ? { width: widthOf(inHand, left) } : {}),
    }));

/**
 * The whole of what the piece draws from. Off: the EQ is out of the chain.
 * `isLight` is the window's side: every other drawing of a theme brings its own
 * ground, and this one lies on the window's, where dark tapes stood as grey
 * bars over the curves of a white graph (2026-12-24).
 */
export const graphEqState = (
  curves: IGraphEqCurves,
  points: readonly IEditableChartPoint[],
  plot: IGraphEqPlot,
  isLight: boolean,
  inHand?: IWidthHold,
): IDeviceState => {
  const { width, height, left, top, plotLeft, plotWidth, plotHeight } = plot;
  return {
    win: width >= LARGE_FROM ? 'b' : 'a',
    // It writes no word, only the bands' numbers.
    lang: 'en',
    on: curves.line !== undefined,
    v: {
      'graph.box': [
        left + plotLeft,
        top,
        left + plotLeft + plotWidth,
        top + plotHeight,
      ],
      'graph.zero': top + Number(plot.yScale(0)),
      'graph.isLight': isLight,
      'graph.line': pixelsOf(curves.line, plot),
      'graph.right': pixelsOf(curves.right, plot),
      'graph.own': pixelsOf(curves.own, plot),
      'graph.nodes': nodesOf(points, plot, inHand),
    },
    x: {},
    w: {},
    was: {},
    size: { W: width, H: height },
  };
};
