/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo, useState } from 'react';
import type { IDevicePlace } from '../device/devicePiece';
import { handleXInPlot } from './bandHandlePosition';
import type { IBandWidthEdit, IEditableChartPoint } from './ChartController';
import type { IGraphEqPlot } from './graphEqState';
import {
  NEAREST_GRIP,
  widthGrips,
  type IPlayedBand,
  type IWidthAxis,
  type TWidthGrips,
} from './widthGrips';

/** What the hand is doing with the grips, for the theme to draw them so. */
export type TWidthTouch = 'near' | 'held' | undefined;

/** Another band's node, which a grip may stand beside or upon. */
export interface IOtherNode {
  point: IEditableChartPoint;
  x: number;
  y: number;
}

/** The one band in hand's width, where the graph lays the hands on it. */
export interface IWidthInHand {
  point: IEditableChartPoint;
  edit: IBandWidthEdit;
  /** The Q it is set to, which is not always the one it plays at. */
  quality: number;
  played: IPlayedBand;
  axis: IWidthAxis;
  grips: TWidthGrips;
  /** Where its node is, from the scales' own corner. */
  x: number;
  y: number;
  others: readonly IOtherNode[];
  /** Switched off, or the whole EQ is: drawn at rest and not to be worked. */
  isResting: boolean;
  touch: TWidthTouch;
  onTouch: (touch: TWidthTouch) => void;
}

/**
 * The grips at the sides of the one band in hand, for a theme whose node has
 * them (`node.width` among its places). None with several bands in hand, which
 * have as many widths, and none on a graph whose bands are not edited so.
 */
const useWidthInHand = (
  points: readonly IEditableChartPoint[],
  place: IDevicePlace | undefined,
  { xScale, yScale, plotLeft, plotWidth }: IGraphEqPlot,
): IWidthInHand | undefined => {
  const [touch, onTouch] = useState<TWidthTouch>();
  const still = useMemo(() => {
    const picked = place ? points.filter(({ selected }) => selected) : [];
    const [point] = picked;
    if (
      !place ||
      picked.length !== 1 ||
      !point.width ||
      !point.parameters ||
      plotWidth <= 0
    ) {
      return undefined;
    }
    const { width: edit, parameters } = point;
    const { frequency, quality } = parameters;
    const [low, high] = xScale.domain().map(Number);
    const [from, to] = xScale.range();
    const half = place.w / 2;
    const axis = {
      hz: low,
      x: from,
      octave: (to - from) / Math.log2(high / low),
      left: plotLeft + half,
      right: plotLeft + plotWidth - half,
      least: place.least ?? NEAREST_GRIP,
    };
    const played = {
      frequency,
      quality: quality * edit.factor,
      sampleRate: edit.sampleRate,
    };
    const nodeOf = (one: IEditableChartPoint): IOtherNode => ({
      point: one,
      x: handleXInPlot(Number(xScale(one.data.x)) || 0, xScale.range()),
      y: Number(yScale(one.data.y)) || 0,
    });
    const { x, y } = nodeOf(point);
    return {
      point,
      edit,
      quality,
      played,
      axis,
      grips: widthGrips(played, axis, x),
      x,
      y,
      others: points.filter((one) => one !== point).map(nodeOf),
      isResting: !point.isEnabled || point.isLocked,
      onTouch,
    };
  }, [points, place, xScale, yScale, plotLeft, plotWidth]);
  return useMemo(() => still && { ...still, touch }, [still, touch]);
};

export default useWidthInHand;
