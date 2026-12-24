/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IResolvedLook } from '../../common/customLooks';
import { isLightWindow } from '../utils/windowSide';
import type { IChartPointData } from './ChartController';
import { FINE_POINTS, spreadFiner } from './fineBand';
import type { ILiveFrame } from './liveFrameReader';

/**
 * The Analyzer with its detail left in (`fineBand.ts`), as the graph's frame
 * and its painters ask for it.
 */

/** Whether `look` is drawn so: the Analyzer, with the option on. */
export const isFineAnalyzer = ({
  style,
  tuning,
}: Pick<IResolvedLook, 'style' | 'tuning'>): boolean =>
  style === 'analyzer' && tuning.fineDetail;

/** What the graph draws this frame, on the finer axis. */
export const readFiner = (
  fresh: ILiveFrame | undefined,
  points: readonly IChartPointData[],
): readonly IChartPointData[] => {
  if (points.length < 2) {
    return points;
  }
  const fine =
    fresh && points === fresh.graphPoints ? fresh.readFine?.() : undefined;
  return fine && fine.length === FINE_POINTS ? fine : spreadFiner(points);
};

/**
 * The colours along the frequencies while the look follows the window's:
 * teal in the lows to pink in the highs through the window's own blue, and the
 * same walk in dark inks on a light window.
 */
const ALONG = {
  dark: ['#35eebb', '#00dbe6', '#26a4ff', '#6f78ff', '#b56bff', '#ff72cf'],
  light: ['#087a5c', '#007a88', '#0a63bf', '#4450d4', '#8332cf', '#b82a86'],
} as const;

export const fineColours = (): readonly string[] =>
  isLightWindow() ? ALONG.light : ALONG.dark;

/** A finer body keeps nearly all of its colours (`IAnalysisReading`). */
export const FINE_FILL_DEPTH = 0.06;
