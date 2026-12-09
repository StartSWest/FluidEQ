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
import type { TGraphTilt } from 'common/graphAnalysis';
import type { IScenePack } from 'common/scenePacks';
import {
  STUDIO_AGENT_SHAPES,
  type TStudioAgentShape,
} from 'common/studioAgent';
import { COMPACT_PLAYER_COVERED_SHARE } from 'common/stageShapes';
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
import {
  bandAboveControls,
  studioSpectrumRect,
  type IStudioWave,
} from './studioWave';

/**
 * The places the grid check (`common/sceneGridCheck.ts`) draws a graph
 * scene: every panel a graph is drawn on, every span the View menu offers,
 * the graph with its wave lowered and lifted, and the graph with its
 * analyser slope on. The band in each is the
 * graph's own (`studioPaper.ts`, its gutters worked out for that panel's
 * size, its floor and ceiling the dB scale's for that wave), so a scene that
 * passes here stands on the grid's lines and the scale's in each.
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

/**
 * The analyser slope the check turns on, in dB an octave: the View menu's
 * 4.5, the one a professional analyser draws pink noise flat at. Scenes hear
 * the slope (`sceneSlope.ts`, Ivan 2026-12-08), and it lets the bass down
 * by 19 dB at 50 Hz against 1 kHz and lifts the treble until the whole
 * spectrum has to come down to keep it in: a scene with a threshold of its
 * own, or a floor it lights only above some level, goes dark in the bass
 * there while every flat place passes.
 *
 * Only the tones are played with it. A level played across the band comes
 * out tilted by design - 1 kHz at -15 dB stands at -19.5 once the treble's
 * lift has let the spectrum down - so a height would have to be held to the
 * tilted target column by column, and the heights reader reads one reach
 * for the whole band's middle (`levelReach`). Held to the flat line it
 * fails a scene drawn exactly right. The slope changes only the texels a
 * scene reads, never how it draws them, so the flat places' heights already
 * say whether a reading stands at its height.
 */
export const GRID_CHECK_SLOPE: TGraphTilt = 4.5;

/**
 * What the Compact player's picture spans: the spectrum edge to edge. The
 * amp draws no grid and hands a scene its band across the whole picture,
 * standing on the transport (`PlayerStage`); the check used to draw this
 * place with the graph's gutters and scale, a band the amp never hands.
 */
const PLAYER_SPAN: readonly [number, number] = [20, 20000];

/** No case is drawn wider: the tones are read to a few pixels at this size. */
const MOST_DRAWN_WIDTH = 640;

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
    ownWave?: IStudioWave,
  ): IGridCheckCase => {
    const { width, height } = STUDIO_AGENT_SHAPES[shape];
    const drawnWidth = Math.min(MOST_DRAWN_WIDTH, width);
    const placeWave = ownWave ?? wave;
    return {
      shape,
      range,
      ...(ownWave ? { wave: ownWave } : {}),
      // At the panel's own size: the gutters are pixels, so a band worked
      // out at the drawn size would sit wider than the graph's. The Compact
      // player's is the amp's own.
      spectrumRect:
        shape === 'compact-player'
          ? bandAboveControls(
              studioSpectrumRect(pack, placeWave),
              COMPACT_PLAYER_COVERED_SHARE,
            )
          : studioPaper(width, height, pack, placeWave, range).spectrumRect,
      width: drawnWidth,
      height: Math.max(1, Math.round((drawnWidth * height) / width)),
    };
  };
  return [
    ...PANELS.map((shape) =>
      caseOf(shape, shape === 'compact-player' ? PLAYER_SPAN : span),
    ),
    ...GRAPH_FREQUENCY_RANGES.filter(
      (range) => range !== DEFAULT_GRAPH_FREQUENCY_RANGE,
    ).map((range) => caseOf('graph', GRAPH_FREQUENCY_SPANS[range])),
    ...WAVES.map((own) => caseOf('graph', span, own)),
  ];
};

export type TGridCheck =
  | { ok: true; readings: IGridCaseReading[] }
  | Extract<TGridMeasurement, { ok: false }>;

/**
 * The cases drawn again with the slope on, by their index in
 * `gridCheckCases`: the EQ graph at its usual span, the place the member
 * turns the slope on in.
 */
const SLOPE_CASES: readonly number[] = [0];

/**
 * The scene builds a whole check takes: one without a tone, one per tone,
 * one per level, and one per tone again with the slope on.
 */
export const GRID_CHECK_BUILDS =
  1 +
  GRID_CHECK_TONES.length +
  GRID_CHECK_LEVELS.length +
  (SLOPE_CASES.length > 0 ? GRID_CHECK_TONES.length : 0);

/**
 * Where `pack` lights up for every grid tone, how far up it reaches for
 * every grid level and how much of each strip past the spectrum it moves, in
 * every case, and where the tones light with the slope on, for the judge
 * (`judgeGrid`) - which main runs for the Studio's AI and Publish runs
 * before it lets a graph scene go.
 */
export const checkSceneGrid = async (
  pack: IScenePack,
  wave: IStudioWave,
  options: Omit<IGridMeasureOptions, 'levels' | 'slope'>,
): Promise<TGridCheck> => {
  const cases = gridCheckCases(pack, wave);
  const measured = await measureSceneGrid(
    pack,
    GRID_CHECK_TONES,
    cases.map(({ width, height, spectrumRect, range }) => ({
      width,
      height,
      spectrumRect,
      range,
    })),
    {
      ...options,
      levels: GRID_CHECK_LEVELS,
      slope: { dbPerOctave: GRID_CHECK_SLOPE, cases: SLOPE_CASES },
    },
  );
  if (!measured.ok) {
    return measured;
  }
  const { levelReadings, edgeReadings, slopeReadings } = measured;
  const flat = cases.map(
    ({ shape, range, wave: own, spectrumRect }, at): IGridCaseReading => ({
      shape,
      range,
      ...(own ? { wave: own } : {}),
      spectrumRect,
      tones: measured.readings[at],
      ...(levelReadings ? { levels: levelReadings[at] } : {}),
      ...(edgeReadings ? { edges: edgeReadings[at] } : {}),
    }),
  );
  const tipped = SLOPE_CASES.flatMap((at, slopeAt): IGridCaseReading[] => {
    const drawn = cases[at];
    const tones = slopeReadings?.[slopeAt];
    return drawn && tones
      ? [
          {
            shape: drawn.shape,
            range: drawn.range,
            ...(drawn.wave ? { wave: drawn.wave } : {}),
            slope: GRID_CHECK_SLOPE,
            spectrumRect: drawn.spectrumRect,
            tones,
          },
        ]
      : [];
  });
  return { ok: true, readings: [...flat, ...tipped] };
};
