/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, useMemo, type CSSProperties } from 'react';
import type { IScenePack } from 'common/scenePacks';
import { refuseDrawnStyle, type IDrawnStyle } from '../utils/drawnStyles';
import { reportSceneColourControls } from '../utils/sceneAppColours';
import { reportOwnParams } from '../utils/sceneParamStore';
import { useScenePerformance } from '../utils/scenePerformanceStore';
import {
  reportOwnResponse,
  useListenerResponse,
} from '../utils/sceneResponseStore';
import useSceneChoices from '../utils/useSceneChoices';
import { takeDrawnStyle } from './drawnStyleAhead';
import { clearLookRefusal, refuseLook } from './lookRefusal';
import type { ISceneSource } from './sceneRunnerTypes';
import useSceneRunner from './useSceneRunner';

/** Turned over a line of its box, or seen again past its foot or its top. */
export type TDrawingTurn = { overAt: number } | { reflect: 'above' | 'below' };

const turnStyle = (turn: TDrawingTurn | undefined): CSSProperties => {
  if (turn === undefined) {
    return {};
  }
  return 'overAt' in turn
    ? { transform: 'scaleY(-1)', transformOrigin: `50% ${turn.overAt}px` }
    : { WebkitBoxReflect: `${turn.reflect} 0` };
};

interface IDrawnStyleLayerProps {
  style: IDrawnStyle;
  /** Where in this box the spectrum stands: left, right, floor, ceiling. */
  spectrumRect: readonly [number, number, number, number];
  left: number;
  top: number;
  width: number;
  height: number;
  /** The way the wave runs, where it does not stand on the plot's foot. */
  turn?: TDrawingTurn;
}

/**
 * A graph style that brings its own drawing, in the box the graph draws its
 * wave in: over the window's own ground, under the grid and the curves.
 *
 * Run by the scene engine as a Plus scene is, at the pace and size a standard
 * look is run at, since it is on for as long as the window is open. One the
 * engine cannot draw here is said (`sceneTrouble.ts`), with the analyzer in
 * its place (`GraphTrace`).
 */
export default function DrawnStyleLayer({
  style,
  spectrumRect,
  left,
  top,
  width,
  height,
  turn,
}: IDrawnStyleLayerProps) {
  const { lookId, name, pack } = style;
  const performance = useScenePerformance('standard');
  const source = useMemo<ISceneSource>(() => {
    const setAside = (
      reason: 'unavailable' | 'compile' | 'driver' | 'heavy',
    ) => {
      refuseLook(lookId, pack.names, reason);
      refuseDrawnStyle(lookId);
    };
    return {
      identity: lookId,
      surface: 'graph',
      version: String(pack.version),
      name,
      load: () => Promise.resolve(pack),
      block: () => setAside('unavailable'),
      reportFailure: (reason) =>
        setAside(reason === 'compile' ? 'compile' : 'driver'),
      tooSlow: () => setAside('heavy'),
      built: () => clearLookRefusal(lookId),
      madeBy: 'fluideq',
    };
  }, [lookId, name, pack]);

  // The listener's own settings for it, from Edit look, over the ones it
  // came with.
  const response = useListenerResponse(lookId);
  const choices = useSceneChoices(lookId);
  const tuning = useMemo(
    () =>
      response || choices
        ? { ...(response ? { response } : {}), ...choices }
        : undefined,
    [response, choices],
  );
  // What Edit look draws its rows from.
  const onLoaded = useCallback(
    (loaded: IScenePack) => {
      reportOwnResponse(lookId, loaded.response);
      reportOwnParams(lookId, loaded.params);
      reportSceneColourControls(lookId, loaded);
    },
    [lookId],
  );
  const hostRef = useSceneRunner({
    source,
    performance,
    width,
    height,
    spectrumRect,
    tuning,
    standsInSilence: true,
    onLoaded,
    adopt: takeDrawnStyle,
  });
  return (
    <div
      ref={hostRef}
      className="chart-live-canvas"
      style={{ left, top, width, height, ...turnStyle(turn) }}
      aria-hidden
    />
  );
}
