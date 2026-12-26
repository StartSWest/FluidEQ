/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo, useState } from 'react';
import { selectionModeFromEvent } from '../../common/bandSelection';
import { MAX_QUALITY, MIN_QUALITY } from '../../common/constants';
import { requestBandMenu } from '../components/BandMenu';
import type { IDevicePlace } from '../device/devicePiece';
import { handleXInPlot } from './bandHandlePosition';
import type { IEditableChartPoint } from './ChartController';
import type { IGraphEqPlot } from './graphEqState';
import { NEAREST_GRIP, widthGrips } from './widthGrips';
import type { IWidthHold, TWidthTouch } from './widthHold';

/** Who draws the grips: a theme, in a box of its own, or FluidEQ with none. */
export interface IWidthPlaces {
  grip?: IDevicePlace;
}

/** FluidEQ's own node in hand (`.graph-edit-point--selected`, its halo). */
const OWN_NODE = 13;
/** From a node to the nearest FluidEQ's own grip comes: a hand between. */
const APART = 8;
/** Half of FluidEQ's own grip, and a pixel to the plot's edge. */
const OWN_GRIP = 3;

const nodeUnder = (id: string, grip: Element) =>
  grip
    .closest('svg')
    ?.querySelector(`.graph-edit-point[data-filter-id="${CSS.escape(id)}"]`);

/**
 * The grips at the sides of the one band in hand on the main graph, a theme's
 * or FluidEQ's own (`places`). None with several bands in hand, which have as
 * many widths, none on a graph whose bands are not edited so, and none where
 * `places` is undefined: a theme's nodes have none, or have not said yet.
 */
const useWidthInHand = (
  points: readonly IEditableChartPoint[],
  places: IWidthPlaces | undefined,
  { xScale, yScale, plotLeft, plotWidth }: IGraphEqPlot,
): IWidthHold | undefined => {
  const [touch, onTouch] = useState<TWidthTouch>();
  const still = useMemo(() => {
    const picked = places ? points.filter(({ selected }) => selected) : [];
    const [point] = picked;
    if (
      !places ||
      picked.length !== 1 ||
      !point.width ||
      !point.parameters ||
      plotWidth <= 0
    ) {
      return undefined;
    }
    const { width: edit, parameters } = point;
    const { frequency, quality } = parameters;
    const { grip } = places;
    const [low, high] = xScale.domain().map(Number);
    const [from, to] = xScale.range();
    const half = grip ? grip.w / 2 : OWN_GRIP;
    const axis = {
      hz: low,
      x: from,
      octave: (to - from) / Math.log2(high / low),
      left: plotLeft + half,
      right: plotLeft + plotWidth - half,
      least: grip ? (grip.least ?? NEAREST_GRIP) : OWN_NODE + APART,
    };
    const played = {
      frequency,
      quality: quality * edit.factor,
      sampleRate: edit.sampleRate,
    };
    const placeOf = ({ data }: IEditableChartPoint) => ({
      x: handleXInPlot(Number(xScale(data.x)) || 0, xScale.range()),
      y: Number(yScale(data.y)) || 0,
    });
    const { x, y } = placeOf(point);
    return {
      id: point.id,
      color: point.color,
      quality,
      factor: edit.factor,
      min: MIN_QUALITY,
      max: MAX_QUALITY,
      played,
      axis,
      grips: widthGrips(played, axis, x),
      x,
      y,
      reach: OWN_NODE,
      others: points
        .filter((one) => one !== point)
        .map((one) => ({
          id: one.id,
          ...placeOf(one),
          onPick: (event: Parameters<typeof selectionModeFromEvent>[0]) => {
            one.onSelect(selectionModeFromEvent(event), one.data);
            one.onCommit();
          },
        })),
      isResting: !point.isEnabled || point.isLocked,
      isOff: !point.isEnabled,
      isDrawn: grip === undefined,
      onTouch,
      onChange: edit.onChange,
      onHome: edit.onHome,
      onNotch: point.onQualityWheel,
      onCommit: point.onCommit,
      onMenu: (atX: number, atY: number) => requestBandMenu(point.id, atX, atY),
      nodeUnder,
    };
  }, [points, places, xScale, yScale, plotLeft, plotWidth]);
  return useMemo(() => still && { ...still, touch }, [still, touch]);
};

export default useWidthInHand;
