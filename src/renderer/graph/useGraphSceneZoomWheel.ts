/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import type { ScaleLogarithmic } from 'd3';
import {
  forgetGraphSceneZoom,
  pannedWindow,
  setGraphSceneZoom,
  zoomedWindow,
  type TFrequencyWindow,
} from './graphSceneZoom';

/**
 * The wheel over a graph scene (`graphSceneZoom.ts`): Ctrl (⌘ on a Mac) and
 * the wheel, or a touchpad's pinch, which arrives as the same, look closer at
 * the frequencies under the pointer; Shift and the wheel, or a touchpad's
 * sideways swipe, move along them once closer. A plain wheel is the page's,
 * as everywhere over the graph.
 *
 * Over a graph scene the scene's own camera never zooms (`sceneGraph.ts`
 * takes its range), so Ctrl and the wheel are free here; a band's handle
 * keeps its own Ctrl and wheel, the Q, and the plot's controls keep theirs.
 *
 * Heard on the plot (`.graph-plot`), as the scene's hands are, because the
 * drawing and the scene's layer both lie inside it.
 */

/** A wheel counted in lines, as a mouse set to scroll by lines reports it. */
export const PX_PER_LINE = 33;

/** What keeps its own wheel: the scene's rule (`sceneInteraction.ts`). */
const OWNED =
  'button, input, select, textarea, a, [role="menu"], .graph-edit-point, .chart-limit, .chart-presence';

interface IGraphSceneZoomWheel {
  /** The drawing the frequency scale is laid across. */
  svgRef: RefObject<SVGSVGElement | null>;
  /** The graph scene on the plot; undefined leaves the wheel alone. */
  lookId: string | undefined;
  /** The whole range, which a window never leaves. */
  range: TFrequencyWindow;
  window: TFrequencyWindow | undefined;
  /** The plot's frequencies as drawn now, window and all. */
  frequency: ScaleLogarithmic<number, number>;
}

const useGraphSceneZoomWheel = ({
  svgRef,
  lookId,
  range,
  window,
  frequency,
}: IGraphSceneZoomWheel) => {
  // Read by the listener at each wheel, so a zoom does not take the listener
  // off and put it back.
  const now = useRef({ range, window, frequency });
  useLayoutEffect(() => {
    now.current = { range, window, frequency };
  }, [range, window, frequency]);

  // The whole range again when the scene leaves, or the graph does.
  useEffect(
    () =>
      lookId === undefined ? undefined : () => forgetGraphSceneZoom(lookId),
    [lookId],
  );

  useEffect(() => {
    const svg = svgRef.current;
    const plot = svg?.closest<HTMLElement>('.graph-plot');
    if (lookId === undefined || !svg || !plot) {
      return undefined;
    }
    const onWheel = (event: WheelEvent) => {
      if (event.target instanceof Element && event.target.closest(OWNED)) {
        return;
      }
      const { current } = now;
      const lines = event.deltaMode === 1 ? PX_PER_LINE : 1;
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault();
        const x = event.clientX - svg.getBoundingClientRect().left;
        setGraphSceneZoom(
          lookId,
          zoomedWindow(
            current.range,
            current.window,
            event.deltaY * lines,
            current.frequency.invert(x),
          ),
        );
        return;
      }
      // Chromium hands Shift and the wheel over as a sideways wheel; a
      // touchpad's swipe is one already.
      let sideways = 0;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
        sideways = event.deltaX;
      } else if (event.shiftKey) {
        sideways = event.deltaY;
      }
      if (!current.window || sideways === 0) {
        return;
      }
      event.preventDefault();
      const [left, right] = current.frequency.range();
      setGraphSceneZoom(
        lookId,
        pannedWindow(
          current.range,
          current.window,
          (sideways * lines) / Math.max(1, right - left),
        ),
      );
    };
    plot.addEventListener('wheel', onWheel, { passive: false });
    return () => plot.removeEventListener('wheel', onWheel);
  }, [svgRef, lookId]);
};

export default useGraphSceneZoomWheel;
