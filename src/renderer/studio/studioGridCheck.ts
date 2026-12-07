/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  GRID_CHECK_TONES,
  type IGridCase,
  type IGridCaseReading,
} from 'common/sceneGridCheck';
import { GRID_CHECK_LEVELS } from 'common/sceneGridHeights';
import type { IScenePack } from 'common/scenePacks';
import {
  STUDIO_AGENT_SHAPES,
  type TStudioAgentShape,
} from 'common/studioAgent';
import {
  DEFAULT_GRAPH_FREQUENCY_RANGE,
  GRAPH_FREQUENCY_RANGES,
  GRAPH_FREQUENCY_SPANS,
} from '../graph/graphFrequencyRanges';
import {
  measureSceneGrid,
  type IGridDrawCase,
  type IGridMeasureOptions,
  type TGridMeasurement,
} from '../graph/sceneGridMeasure';
import { studioPaper } from './studioPaper';
import type { IStudioWave } from './studioWave';

/**
 * The places the grid check (`common/sceneGridCheck.ts`) draws a graph
 * scene: every panel a graph is drawn on, every span the View menu offers,
 * looking closer at the bass, the low mids, the middle and the treble, and
 * the graph with its wave lowered and lifted. The band in each is the
 * graph's own (`studioPaper.ts`, its gutters worked out for that panel's
 * size, the plot's frequencies narrowed for a closer look, its floor and
 * ceiling the dB scale's for that wave), so a scene that passes here stands
 * on the grid's lines and the scale's in each.
 */

/**
 * The panels a graph is drawn on, whole: the graph, the ultra-wide graph,
 * the Compact player's picture and full screen. Each moves the band
 * differently against the panel's edges, so a scene that placed its
 * frequencies by the panel instead of the band misses on all but one.
 */
const PANELS: readonly TStudioAgentShape[] = [
  'graph',
  'ultra-wide-graph',
  'compact-player',
  'full-screen',
];

/**
 * The closer looks, on the graph at its default span: about a frequency,
 * that many times closer. Each holds two tones or more a third of an octave
 * clear of its ends, so each can say "stretched" as well as "shifted".
 */
const CLOSER: readonly { hz: number; times: number }[] = [
  { hz: 70, times: 4 },
  { hz: 316, times: 5 },
  { hz: 1000, times: 4 },
  { hz: 6000, times: 3.5 },
];

/**
 * The wave lowered to half the panel, and lowered and lifted to the middle:
 * the dB scale on the graph's right shrinks and moves with the wave
 * (`liveLevelScaleFor`) and so does the scene's band, so a scene that drew
 * its own heights stays on the scale at the full wave alone (Ivan,
 * 2026-12-07: "if user reduces it we need to scale the graph down too so it
 * always matches the dbs on the right").
 */
const WAVES: readonly IStudioWave[] = [
  { height: 0.5, position: 0 },
  { height: 0.5, position: 0.5 },
];

/** No case is drawn wider: the tones are read to a few pixels at this size. */
const MOST_DRAWN_WIDTH = 640;

/** `range` looked at `times` closer about `hz`, slid to lie inside it. */
export const closerRange = (
  range: readonly [number, number],
  hz: number,
  times: number,
): readonly [number, number] => {
  const floor = Math.log(range[0]);
  const ceiling = Math.log(range[1]);
  const span = (ceiling - floor) / times;
  const from = Math.min(
    ceiling - span,
    Math.max(floor, Math.log(hz) - span / 2),
  );
  return [Math.exp(from), Math.exp(from + span)];
};

export interface IGridCheckCase extends IGridCase, IGridDrawCase {}

/** Every case, in the order they are reported. */
export const gridCheckCases = (
  pack: Pick<IScenePack, 'spectrumRange'>,
  wave: IStudioWave,
): IGridCheckCase[] => {
  const span = GRAPH_FREQUENCY_SPANS[DEFAULT_GRAPH_FREQUENCY_RANGE];
  const caseOf = (
    shape: TStudioAgentShape,
    range: readonly [number, number],
    closer?: { hz: number; times: number },
    ownWave?: IStudioWave,
  ): IGridCheckCase => {
    const { width, height } = STUDIO_AGENT_SHAPES[shape];
    const drawnWidth = Math.min(MOST_DRAWN_WIDTH, width);
    return {
      shape,
      range,
      ...(closer ? { closer } : {}),
      ...(ownWave ? { wave: ownWave } : {}),
      // At the panel's own size: the gutters are pixels, so a band worked
      // out at the drawn size would sit wider than the graph's.
      spectrumRect: studioPaper(width, height, pack, ownWave ?? wave, range)
        .spectrumRect,
      width: drawnWidth,
      height: Math.max(1, Math.round((drawnWidth * height) / width)),
    };
  };
  return [
    ...PANELS.map((shape) => caseOf(shape, span)),
    ...GRAPH_FREQUENCY_RANGES.filter(
      (range) => range !== DEFAULT_GRAPH_FREQUENCY_RANGE,
    ).map((range) => caseOf('graph', GRAPH_FREQUENCY_SPANS[range])),
    ...CLOSER.map((closer) =>
      caseOf('graph', closerRange(span, closer.hz, closer.times), closer),
    ),
    ...WAVES.map((own) => caseOf('graph', span, undefined, own)),
  ];
};

export type TGridCheck =
  | { ok: true; readings: IGridCaseReading[] }
  | Extract<TGridMeasurement, { ok: false }>;

/**
 * Where `pack` lights up for every grid tone, and how far up it reaches for
 * every grid level, in every case, for the judge (`judgeGrid`) - which main
 * runs for the Studio's AI and Publish runs before it lets a graph scene go.
 */
export const checkSceneGrid = async (
  pack: IScenePack,
  wave: IStudioWave,
  options: Omit<IGridMeasureOptions, 'levels'>,
): Promise<TGridCheck> => {
  const cases = gridCheckCases(pack, wave);
  const measured = await measureSceneGrid(
    pack,
    GRID_CHECK_TONES,
    cases.map(({ width, height, spectrumRect }) => ({
      width,
      height,
      spectrumRect,
    })),
    { ...options, levels: GRID_CHECK_LEVELS },
  );
  if (!measured.ok) {
    return measured;
  }
  return {
    ok: true,
    readings: cases.map(
      ({ shape, range, closer, wave: own, spectrumRect }, at) => ({
        shape,
        range,
        ...(closer ? { closer } : {}),
        ...(own ? { wave: own } : {}),
        spectrumRect,
        tones: measured.readings[at],
        ...(measured.levelReadings
          ? { levels: measured.levelReadings[at] }
          : {}),
      }),
    ),
  };
};
