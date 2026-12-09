/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useState } from 'react';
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
import { HelpEqGraphCard } from '../../../help/live/HelpEqGraph';
import helpEqState from '../../../help/live/helpEqState';
import StudioPublishGrid from '../../../studio/StudioPublishGrid';
import type { TPublishGridState } from '../../../studio/usePublishGridCheck';
import { FluidEqProviderWrapper } from '../../../utils/FluidEqContext';
import useTourFrames from '../useTourFrames';
import neonCity from '../../../../../assets/tour/scene-neon-city.jpg';

const nothing = () => undefined;
const VALUE = helpEqState();
const GRAPH = { width: 650, height: 250 };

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
const CHECK_SECONDS = 4.8;
const SAID_SECONDS = 4.4;
const CYCLE = 2 * (CHECK_SECONDS + SAID_SECONDS);

/**
 * Where the check is at `seconds`: checking, finding the scene drawn low,
 * checking the chat's fix, and finding it on the grid, over and over.
 */
const stateAt = (seconds: number): TPublishGridState => {
  const at = seconds % CYCLE;
  const half = CHECK_SECONDS + SAID_SECONDS;
  const into = at % half;
  if (into < CHECK_SECONDS) {
    return {
      phase: 'checking',
      done: Math.min(BUILDS - 1, Math.floor((into / CHECK_SECONDS) * BUILDS)),
      total: BUILDS,
    };
  }
  return at < half
    ? { phase: 'failed', verdict: DRAWN_LOW }
    : { phase: 'passed', verdict: ON_THE_GRID };
};

const sameState = (one: TPublishGridState, other: TPublishGridState) =>
  one.phase === other.phase &&
  (one.phase !== 'checking' ||
    (other.phase === 'checking' && one.done === other.done));

/**
 * A graph scene on the EQ's grid, and the check Publish runs on it: the
 * graph's card as the guide draws it (`HelpEqGraphCard`) over Neon City's
 * still, and under it Publish's "Grid and scale" (`StudioPublishGrid`, the
 * dialog's own section) checking a made-up scene, finding it drawn 6 dB low,
 * checking its fix and finding it on the grid. The verdicts are the judge's
 * own, from made-up readings; nothing is drawn by a scene.
 */
export default function GridLive() {
  const [state, setState] = useState<TPublishGridState>(() => stateAt(0));
  useTourFrames(
    (seconds) => {
      const next = stateAt(seconds);
      setState((before) => (sameState(before, next) ? before : next));
    },
    // The scene on the grid, every place green.
    { fps: 8, still: CYCLE - 1 },
  );
  return (
    <FluidEqProviderWrapper value={VALUE}>
      <div className="tour-live27-grid">
        <div className="tour-live27-grid__graph">
          <img src={neonCity} alt="" className="tour-live27-grid__scene" />
          <HelpEqGraphCard size={GRAPH} isIdle />
        </div>
        <div className="tour-live27-grid__publish dialog-frame__section">
          <StudioPublishGrid
            identity="tour-grid"
            grid={{ state, holds: false, again: nothing, stop: nothing }}
            locked={false}
          />
        </div>
      </div>
    </FluidEqProviderWrapper>
  );
}
