/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  GRID_CHECK_TONES,
  judgeGrid,
  type IGridVerdict,
} from 'common/sceneGridCheck';
import { GRID_CHECK_LEVELS } from 'common/sceneGridHeights';
import type { IScenePack } from 'common/scenePacks';
import { pageDaylight } from '../graph/sceneDaylight';
import { checkSceneGrid } from './studioGridCheck';
import type { IStudioWave } from './studioWave';

/**
 * A graph scene is published only once it stands on the EQ's grid and its
 * dB scale (`common/sceneGridCheck.ts`, `common/sceneGridHeights.ts`): the
 * check starts as the publish dialog opens and runs while the member chooses
 * the rest, in a worker of its own, and runs again whenever the scene
 * changes — the chat fixing it included.
 *
 * It runs at the page's own time of day, as the Studio's AI runs the same
 * check (`studioAgentDraw.ts`), so the two never disagree about one scene.
 *
 * A computer that cannot draw the check does not hold the scene: what it
 * lacks is the member's hardware, not anything in the scene.
 */
export type TPublishGridState =
  | {
      phase: 'checking';
      /**
       * Scene builds done: one without a tone, then one per tone, then one
       * per level (`sceneStillGrid.ts`).
       */
      done: number;
      total: number;
    }
  | { phase: 'passed' | 'failed'; verdict: IGridVerdict }
  /** The member stopped it before it answered. */
  | { phase: 'stopped' }
  /** This computer could not draw it. */
  | { phase: 'unchecked' };

export interface IPublishGrid {
  state: TPublishGridState;
  /** The publication waits: the scene is off the grid, or was not checked. */
  holds: boolean;
  again: () => void;
  stop: () => void;
}

const STARTING: TPublishGridState = {
  phase: 'checking',
  done: 0,
  total: GRID_CHECK_TONES.length + GRID_CHECK_LEVELS.length + 1,
};

/**
 * What a check is of, so the same scene is not checked twice. Without its
 * version: publishing writes it into the project, and a send that failed
 * would otherwise check the unchanged scene again before the retry.
 */
const subjectOf = (pack: IScenePack, wave: IStudioWave) =>
  JSON.stringify([{ ...pack, version: 0 }, wave]);

/** Undefined for a scene that is not a graph scene: nothing to check. */
export default function usePublishGridCheck(
  pack: IScenePack,
  wave: IStudioWave,
): IPublishGrid | undefined {
  const graph = pack.graph === true;
  const subject = useMemo(
    () => (graph ? subjectOf(pack, wave) : ''),
    [graph, pack, wave],
  );
  // A press of Check again is a new run of the same scene.
  const [run, setRun] = useState(0);
  const runKey = `${run}:${subject}`;
  const [answer, setAnswer] = useState<{
    key: string;
    state: TPublishGridState;
  }>();
  // Read by the run the key starts: the scene it is the key of.
  const latest = useRef({ pack, wave });
  latest.current = { pack, wave };
  const controllerRef = useRef<AbortController | undefined>(undefined);

  useEffect(() => {
    if (!subject) {
      return undefined;
    }
    const controller = new AbortController();
    controllerRef.current = controller;
    const say = (state: TPublishGridState) => {
      if (!controller.signal.aborted) {
        setAnswer({ key: runKey, state });
      }
    };
    const measure = async () => {
      const check = await checkSceneGrid(
        latest.current.pack,
        latest.current.wave,
        {
          signal: controller.signal,
          daylight: pageDaylight(),
          onProgress: ({ done, total }) =>
            say({ phase: 'checking', done, total }),
        },
      );
      if (check.ok) {
        const verdict = judgeGrid(check.readings);
        say({ phase: verdict.ok ? 'passed' : 'failed', verdict });
      } else if (check.reason !== 'aborted') {
        say({ phase: 'unchecked' });
      }
    };
    measure().catch((error: unknown) => {
      // eslint-disable-next-line no-console -- the one trace of a check that broke before the section says only "not checked"
      console.error('Publish: the grid check failed to run', error);
      say({ phase: 'unchecked' });
    });
    return () => controller.abort();
  }, [subject, runKey]);

  const again = useCallback(() => setRun((now) => now + 1), []);
  const stop = useCallback(() => {
    controllerRef.current?.abort();
    setAnswer({ key: runKey, state: { phase: 'stopped' } });
  }, [runKey]);

  if (!subject) {
    return undefined;
  }
  const state = answer?.key === runKey ? answer.state : STARTING;
  return {
    state,
    holds: state.phase === 'failed' || state.phase === 'stopped',
    again,
    stop,
  };
}
