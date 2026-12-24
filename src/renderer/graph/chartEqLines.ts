/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { getStudioEqFilters, getStudioEqGraphic } from 'common/eqMode';
import {
  AutoEqFormat,
  IFilter,
  IState,
  isBandEnabled,
  isBandOnChannel,
  TBandChannel,
} from 'common/constants';
import type { IChartLineDataPointsById } from './ChartController';
import {
  getCombinedLineData,
  getDesignedFilterLineData,
  getGraphicEqLineData,
} from './utils';
import type { TLayerLines } from './layerLines';
import { drawBandLines, IBandLineCache } from './bandLines';
import type { IEqDrawing } from './chartCurveCache';

export interface IEqLineSource extends Pick<
  IState,
  'filters' | 'eqFormat' | 'graphicEq'
> {
  lines: TLayerLines;
  /** Whether the EQ is in the chain: switched off, it has no lines at all. */
  hasEq: boolean;
  sampleRate?: number;
  bandLineCache: IBandLineCache;
}

/**
 * The bands' lines: as the EQ curve draws them, and as the output curve adds
 * them up — the same bands, played as the EQ mode plays them.
 */
export const drawEqLines = ({
  filters,
  eqFormat,
  graphicEq,
  lines,
  hasEq,
  sampleRate,
  bandLineCache,
}: IEqLineSource): IEqDrawing => {
  const { strength, mainShape } = lines;
  const eqMatched = lines.matchedFor('eq');
  const bandLines = drawBandLines(
    filters,
    mainShape,
    eqMatched,
    sampleRate,
    bandLineCache,
  );

  // A switched-off EQ has no curve at all, like every other switched-off
  // layer. It used to be drawn flat, which is not the same claim: flat says
  // "these bands are doing nothing", and what is true is that they are not in
  // the chain. The output curve is where the difference shows.
  const nativeEqGraphic =
    hasEq && eqFormat === AutoEqFormat.GRAPHIC && graphicEq?.length
      ? graphicEq
      : undefined;
  let eqLines: IChartLineDataPointsById = {};
  if (hasEq) {
    eqLines = nativeEqGraphic
      ? { 'eq-graphic': getGraphicEqLineData(nativeEqGraphic) }
      : bandLines;
  }
  // The bands are drawn from zero, and the preamp is left to the output
  // curve: this curve is the thing being edited, its handles sit at the gains
  // they were given, and folding the preamp in slid the line off its own
  // handles whenever a band nowhere near them got louder.
  //
  // The cuts go to the output curve too, and only there. They were drawn on
  // this line while the Tone was fitted into the bands; the Tone is a curve
  // of its own now, this line shows the bands alone, and the cuts are the
  // Tone panel's (Ivan, 2026-09-23: "the cut applies only to final output
  // since the cyan eq line now doesn't get affected by tone so cuts
  // neither").
  // What the output curve sums for the EQ: the bands as the EQ mode plays
  // them. Both curves draw the bands at the width Band Q gives them; only
  // the strength (Studio's gain, Double's second pass) is the output's alone,
  // because the EQ curve's handles sit at the gains the bands were given.
  const allEnabledBands = Object.values(filters).filter(isBandEnabled);
  // Two ears drawn only while a band is actually kept to one: with every
  // band on both, the two curves are one curve. A GraphicEQ import has no
  // bands to keep to an ear.
  const isTwoEared =
    !nativeEqGraphic &&
    allEnabledBands.some((filter) => filter.channel !== undefined);
  // The output curve is the left ear's, the solid line the handles of
  // both-ear bands stand on; the right ear's dashed line runs beside it.
  const enabledBands = isTwoEared
    ? allEnabledBands.filter((filter) => isBandOnChannel(filter, 'left'))
    : allEnabledBands;
  const earLines = (ear: TBandChannel): IChartLineDataPointsById =>
    Object.fromEntries(
      Object.entries(eqLines).filter(([id]) => {
        const filter = filters[id];
        return filter === undefined || isBandOnChannel(filter, ear);
      }),
    );
  const drawBands = (bands: IFilter[]): IChartLineDataPointsById =>
    Object.fromEntries(
      bands.map((filter) => [
        filter.id,
        getDesignedFilterLineData(filter, eqMatched, sampleRate),
      ]),
    );
  let applied = isTwoEared ? earLines('left') : eqLines;
  if (hasEq && strength === 'studio') {
    applied = nativeEqGraphic
      ? {
          'eq-studio-graphic': getGraphicEqLineData(
            getStudioEqGraphic(nativeEqGraphic),
          ),
        }
      : drawBands(getStudioEqFilters(enabledBands, mainShape));
  } else if (hasEq) {
    // The band lines are already drawn at Band Q's width (`drawBandLines`).
    const shaped = isTwoEared ? earLines('left') : eqLines;
    applied =
      strength === 'double'
        ? { ...shaped, 'eq-second-pass': getCombinedLineData(0, shaped) }
        : shaped;
  }

  return {
    bands: hasEq && !nativeEqGraphic ? bandLines : {},
    applied,
    curve: getCombinedLineData(0, isTwoEared ? earLines('left') : eqLines),
    rightEar: isTwoEared
      ? getCombinedLineData(0, earLines('right'))
      : undefined,
  };
};
