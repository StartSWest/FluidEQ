/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect } from 'react';
import type { IDrawnStyle } from '../utils/drawnStyles';
import { readLookRefusal } from './lookRefusal';
import { buildSceneAhead, type ISceneAhead } from './sceneAhead';
import { sceneRulesFor } from './sceneRules';
import type { IPreparedScene } from './sceneRunnerTypes';

/**
 * The graph style of the look about to go on, compiled while the one before it
 * plays (`store/lookRehearsal.ts`). Begun with its theme, the graph's place
 * stood empty while a worker started and the graphics card compiled (Ivan,
 * 2026-12-25). Taken ready, the old drawing stays until the new one has faded
 * in over it, as Auto's scenes do.
 */

let ahead: { style: IDrawnStyle; scene: ISceneAhead } | undefined;
/** How many places on the page draw the window's own graph style now. */
let places = 0;

export const dropDrawnStyleAhead = () => {
  ahead?.scene.letGo();
  ahead = undefined;
};

/** Settles once `style` can be drawn from its first frame, or cannot be at all. */
export const buildDrawnStyleAhead = async (
  style: IDrawnStyle,
): Promise<void> => {
  dropDrawnStyleAhead();
  // Nowhere to be drawn, it would only be let go again; and a computer whose
  // graphics were too slow for one scene is not given a second beside it.
  if (places === 0 || readLookRefusal()?.reason === 'heavy') {
    return;
  }
  const scene = buildSceneAhead(
    () => Promise.resolve(style.pack),
    sceneRulesFor('fluideq').unwatched,
    dropDrawnStyleAhead,
  );
  const mine = { style, scene };
  ahead = mine;
  // One that failed is built the ordinary way once worn, which is where a
  // failure is said.
  if ((await scene.settled) === 'failed' && ahead === mine) {
    dropDrawnStyleAhead();
  }
};

/** Handed to the first place that is about to draw it (`DrawnStyleLayer`). */
export const takeDrawnStyle = (
  identity: string,
  version: string,
): IPreparedScene | undefined => {
  if (
    ahead?.style.lookId !== identity ||
    String(ahead.style.pack.version) !== version
  ) {
    return undefined;
  }
  const taken = ahead.scene.take();
  if (taken) {
    ahead = undefined;
  }
  return taken;
};

/** This place draws the window's graph style, whichever is worn. */
export const useDrawsGraphStyle = (isDrawing: boolean) => {
  useEffect(() => {
    if (!isDrawing) {
      return undefined;
    }
    places += 1;
    return () => {
      places -= 1;
    };
  }, [isDrawing]);
};
