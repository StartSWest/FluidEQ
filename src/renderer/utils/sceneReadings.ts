/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ISceneDrawStat, TSceneDrawPlace } from './sceneDrawStats';

/** One scene being drawn, as the Processes list says it. */
export interface ISceneReading {
  place: TSceneDrawPlace;
  name: string;
  fps: number;
  /** The GPU's own time a frame, where the scene has a clock for it. */
  costMs?: number;
  /** The pixels it is drawn at, and the panel's own. */
  drawn: string;
  shown: string;
}

/**
 * A scene's frames a second, counted: the frames it put on the canvas between
 * two answers of the list, over the scene's own clock. The list used to say
 * the pace a scene is allowed, rounded to the nearest five, which stays at 60
 * while a heavy scene shows 40.
 */
const framesPerSecond = (
  { shown, intervalMs }: ISceneDrawStat['report'],
  last: ISceneDrawStat['report']['shown'],
): number => {
  // A scene built again counts from nothing; until there are two counts of
  // the same one, the pace it is allowed is the best there is.
  if (!shown || !last || shown.frames < last.frames) {
    return 1000 / intervalMs;
  }
  const span = shown.atMs - last.atMs;
  return span > 0 ? ((shown.frames - last.frames) * 1000) / span : 0;
};

/** Reads the scenes being drawn, each beside what it was the time before. */
export const createSceneReadings = () => {
  let before = new Map<TSceneDrawPlace, ISceneDrawStat['report']['shown']>();

  return (stats: readonly ISceneDrawStat[]): ISceneReading[] => {
    const readings = stats.map(({ place, name, report }): ISceneReading => ({
      place,
      name,
      fps: Math.round(framesPerSecond(report, before.get(place))),
      ...(report.costMs === undefined ? {} : { costMs: report.costMs }),
      drawn: `${report.drawnWidth}×${report.drawnHeight}`,
      shown: `${report.outputWidth}×${report.outputHeight}`,
    }));
    before = new Map(stats.map(({ place, report }) => [place, report.shown]));
    return readings;
  };
};
