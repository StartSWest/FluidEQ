/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useRef, useState } from 'react';
import {
  GRID_CHECK_TONES,
  judgeGrid,
  spectrumU,
  type IGridCaseReading,
  type IGridVerdict,
  type TGridRect,
} from '../../../../common/sceneGridCheck';
import {
  BAND_DEPTH_DB,
  GRID_CHECK_LEVELS,
  levelFraction,
} from '../../../../common/sceneGridHeights';
import {
  DEFAULT_GRAPH_FREQUENCY_RANGE,
  GRAPH_FREQUENCY_SPANS,
} from '../../../graph/graphFrequencyRanges';
import { SceneReel } from '../../../help/live/graphReels';
import { HelpStudioChat } from '../../../help/live/studioBench';
import type { TPublishGridState } from '../../../studio/usePublishGridCheck';
import useTourFrames from '../useTourFrames';
import type { IWalkDrawingProps } from '../walk/WalkFigure';
import type { IWalkShot } from '../walk/walkShots';
import TourEqPage from './window/TourEqPage';
import TourPublishDialog from './window/TourPublishDialog';
import TourStudioKnobs from './window/TourStudioKnobs';
import TourStudioPage, { TourStudioWelcome } from './window/TourStudioPage';
import neonCity from '../../../../../assets/tour/scene-neon-city.jpg';

/**
 * Graph scenes on the grid, walked: a scene on the graph with every tower
 * over its own frequency, Publish pressed on one in the Studio, and the
 * check it runs - the scene found drawn 6 dB low, what it says and its fix
 * checked again. The verdicts are the judge's own (`judgeGrid`), from
 * made-up readings; nothing is drawn by a scene.
 */
const CHECK = '.studio-publish-grid';
export const GRID_SHOTS: readonly IWalkShot[] = [
  { point: 1, seconds: 2.6, spot: '.graph-plot' },
  {
    point: 1,
    seconds: 3.4,
    focus: '.graph-plot',
    spot: '.chart-axis--inside-bottom',
  },
  {
    point: 2,
    seconds: 2.4,
    spot: '.studio-ship__publish',
    press: 'left',
  },
  { point: 2, seconds: 2, focus: '.dialog-frame', spot: '.dialog-frame' },
  { point: 2, seconds: 3.4, focus: CHECK, spot: CHECK },
  {
    point: 3,
    seconds: 3.4,
    focus: CHECK,
    spot: `${CHECK}__line`,
  },
  {
    point: 3,
    seconds: 2.4,
    focus: CHECK,
    spot: `${CHECK}__actions .button:first-child`,
    press: 'left',
  },
  { point: 3, seconds: 3.4, focus: CHECK, spot: `${CHECK}__status` },
];
const STUDIO = 2;
const CHECKING = 3;
const FAILED = 5;
const PASSED = 7;
/** The scene on its grid, every place green. */
export const GRID_STILL = PASSED;
/** How long the check takes, over its two moments. */
const CHECK_SECONDS = 5;

/** The graph's own span, and where 20 Hz to 20 kHz fall across its plot. */
const RANGE = GRAPH_FREQUENCY_SPANS[DEFAULT_GRAPH_FREQUENCY_RANGE];
const BAND_LEFT = Math.log(20 / RANGE[0]) / Math.log(RANGE[1] / RANGE[0]);
const RECT: TGridRect = [BAND_LEFT, 1, 0, 1];

/**
 * A graph scene's check as the judge reads it (`judgeGrid`): every tone lit
 * on its own line, and every level drawn `lowDb` under its line on the dB
 * scale, which the first try of the made-up scene does and its fix does not.
 */
const verdictOf = (lowDb: number): IGridVerdict => {
  const length = RECT[1] - RECT[0];
  const reading: IGridCaseReading = {
    shape: 'graph',
    range: RANGE,
    spectrumRect: RECT,
    tones: GRID_CHECK_TONES.map((hz) => ({
      hz,
      lit: { x: RECT[0] + length * spectrumU(hz), width: 0.012 },
    })),
    levels: GRID_CHECK_LEVELS.map((db) => ({
      db,
      reach: levelFraction(db) - lowDb / BAND_DEPTH_DB,
    })),
  };
  return judgeGrid([reading]);
};
const DRAWN_LOW = verdictOf(6);
const ON_THE_GRID = verdictOf(0);

/** One build per tone and level, and the silent one before them. */
const BUILDS = GRID_CHECK_TONES.length + GRID_CHECK_LEVELS.length + 1;

/** How many of the check's builds are done, over its moments. */
const useBuildsDone = (isChecking: boolean) => {
  const [done, setDone] = useState(0);
  const began = useRef<number | undefined>(undefined);
  useTourFrames(
    (seconds) => {
      if (!isChecking) {
        began.current = undefined;
        return;
      }
      began.current ??= seconds;
      setDone(
        Math.min(
          BUILDS - 1,
          Math.floor(((seconds - began.current) / CHECK_SECONDS) * BUILDS),
        ),
      );
    },
    { fps: 8, still: 0 },
  );
  return done;
};

export default function GridLive({ shot }: IWalkDrawingProps) {
  const done = useBuildsDone(shot >= CHECKING && shot < FAILED);
  if (shot < STUDIO) {
    return (
      <TourEqPage
        editor={230}
        graph={{
          still: { src: neonCity, style: { objectPosition: '50% 72%' } },
          children: <SceneReel scene="city" />,
        }}
      />
    );
  }
  let state: TPublishGridState = { phase: 'checking', done, total: BUILDS };
  if (shot >= PASSED) {
    state = { phase: 'passed', verdict: ON_THE_GRID };
  } else if (shot >= FAILED) {
    state = { phase: 'failed', verdict: DRAWN_LOW };
  }
  return (
    <TourStudioPage
      still={neonCity}
      tab="tune"
      work={<TourStudioKnobs />}
      chat={
        <HelpStudioChat>
          <TourStudioWelcome />
        </HelpStudioChat>
      }
      over={
        shot >= CHECKING && (
          <TourPublishDialog
            name="Neon Skyline"
            still={neonCity}
            grid={state}
            isAtFoot={shot > CHECKING}
          />
        )
      }
    />
  );
}
