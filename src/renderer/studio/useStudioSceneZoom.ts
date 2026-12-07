/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react';
import {
  pannedWindow,
  windowWithin,
  zoomedWindow,
  type TFrequencyWindow,
} from '../graph/graphSceneZoom';
import { PX_PER_LINE } from '../graph/useGraphSceneZoomWheel';
import { frequencyAt, windowWidthOnScreen } from './studioSceneWindow';

/**
 * A closer look at a graph scene's frequencies on the Studio's stage, the
 * one the graph gives (`graphSceneZoom.ts`): grid and scene narrowed
 * together, so the member sees what a listener sees after Ctrl and the wheel
 * over the scene on their graph (Ivan, 2026-12-07: "zoom out in the canvas
 * with control wheel and zoom in out the scene with control shift wheel so we
 * have the two options").
 *
 * Ctrl (⌘ on a Mac) with Shift and the wheel looks closer at the frequencies
 * under the pointer; Ctrl and the wheel alone stay the canvas's
 * (`useStageZoom.ts`), which magnifies the picture and hands the scene the
 * same band. Shift and the wheel, or a touchpad's sideways swipe, move along
 * the frequencies once closer, as on the graph. Only a scene marked a graph
 * draws each frequency at its place, so only one has frequencies to look
 * closer at: over any other the keys are taken and do nothing, as Ctrl and
 * the wheel do over one on the graph, rather than zooming the canvas.
 *
 * Kept with the project it was taken on and never saved, as the graph's
 * window is kept with its scene.
 */

interface IStudioSceneZoom {
  /** The stage's well, where the stage's own gestures are heard first. */
  wellRef: RefObject<HTMLDivElement | null>;
  /** The screen the picture is drawn on, which the pointer is read against. */
  screenRef: RefObject<HTMLDivElement | null>;
  /** The project: another starts with every frequency. */
  identity: string;
  /** Whether the scene is marked a graph. */
  isGraph: boolean;
  /** Every frequency the plot shows, which a window never leaves. */
  range: TFrequencyWindow;
  /**
   * Where 20 Hz and 20 kHz stand across the screen as last drawn, in its
   * pixels (`spectrumEndsOnScreen`): kept current by the stage, which lays
   * out the band only after it knows the window.
   */
  spectrumEndsRef: RefObject<readonly [number, number]>;
}

export default function useStudioSceneZoom({
  wellRef,
  screenRef,
  identity,
  isGraph,
  range,
  spectrumEndsRef,
}: IStudioSceneZoom) {
  const [kept, keep] = useState<{
    identity: string;
    window: TFrequencyWindow | undefined;
  }>({ identity, window: undefined });
  // Another project starts with every frequency. Set while rendering, as
  // React resets state from a prop.
  if (kept.identity !== identity) {
    keep({ identity, window: undefined });
  }
  const [low, high] = range;
  const whole = useMemo<TFrequencyWindow>(() => [low, high], [low, high]);
  // One array for as long as nothing moves it: a window rebuilt each render
  // rebuilds the band, which restarts the scene's frame loop.
  const window = useMemo(
    () =>
      isGraph && kept.identity === identity
        ? windowWithin(whole, kept.window)
        : undefined,
    [isGraph, kept, identity, whole],
  );
  // Read by the listener at each wheel, so a zoom does not take the listener
  // off and put it back; set once a render is committed, never by one React
  // may still throw away.
  const live = useRef({ identity, isGraph, window, whole });
  useLayoutEffect(() => {
    live.current = { identity, isGraph, window, whole };
  }, [identity, isGraph, window, whole]);
  const show = useCallback(
    (next: TFrequencyWindow | undefined) =>
      keep({ identity: live.current.identity, window: next }),
    [],
  );

  useEffect(() => {
    const well = wellRef.current;
    if (!well) {
      return undefined;
    }
    const onWheel = (event: WheelEvent) => {
      const command = event.ctrlKey || event.metaKey;
      if (command && !event.shiftKey) {
        return;
      }
      const now = live.current;
      const lines =
        event.deltaMode === WheelEvent.DOM_DELTA_LINE ? PX_PER_LINE : 1;
      const ends = spectrumEndsRef.current;
      if (command) {
        // Taken over any scene, so neither the canvas nor the page zooms in
        // the scene's place.
        event.preventDefault();
        event.stopPropagation();
        const rect = screenRef.current?.getBoundingClientRect();
        if (!now.isGraph || !rect || !ends) {
          return;
        }
        // Chromium hands Shift and the wheel over as a sideways wheel.
        const delta =
          Math.abs(event.deltaY) >= Math.abs(event.deltaX)
            ? event.deltaY
            : event.deltaX;
        show(
          zoomedWindow(
            now.whole,
            now.window,
            delta * lines,
            frequencyAt(event.clientX - rect.left, ends),
          ),
        );
        return;
      }
      if (!now.isGraph || !now.window || !ends) {
        return;
      }
      let sideways = 0;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
        sideways = event.deltaX;
      } else if (event.shiftKey) {
        sideways = event.deltaY;
      }
      if (sideways === 0) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      show(
        pannedWindow(
          now.whole,
          now.window,
          (sideways * lines) /
            Math.max(1, windowWidthOnScreen(now.window, ends)),
        ),
      );
    };
    well.addEventListener('wheel', onWheel, { capture: true, passive: false });
    return () => well.removeEventListener('wheel', onWheel, { capture: true });
  }, [wellRef, screenRef, spectrumEndsRef, show]);

  return {
    /** The frequencies shown, or undefined while every one is. */
    window,
    /** Back to every frequency. */
    all: () => show(undefined),
  };
}
