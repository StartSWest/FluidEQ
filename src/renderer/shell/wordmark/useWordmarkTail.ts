/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { easeTowards, getEaseFactor } from 'common/smoothing';
import { useLiveAudioFrameListener } from '../../audio/LiveAudioContext';
import useSmoothFrames from '../../utils/useSmoothFrames';
import {
  TAIL_FADE_FROM,
  TAIL_POINTS,
  TAIL_SWAY_PX,
  calmSignal,
  tailAnchors,
  tailOffsets,
  tailSignal,
  traceTail,
} from './wordmarkTail';

/** Half-lives of the tail's easing: sound arrives fast and dies away slower. */
const RISE_HALF_LIFE_MS = 28;
const FALL_HALF_LIFE_MS = 90;

/** The tail's box is this tall, its line down the middle (`tailBoxStyle`). */
export const TAIL_BOX_HEIGHT_PX = 24;
const TAIL_LINE_Y = TAIL_BOX_HEIGHT_PX / 2;

export interface ITailGeometry {
  /** The tail's length, px. */
  length: number;
  /** The pen's width where the tail leaves the Q, px. */
  startWidth: number;
}

/**
 * The Q's tail, drawn from the capture's waveform as it arrives.
 *
 * Nothing goes through React: each block of audio sets where the tail is
 * heading, and the shared frame loop eases it there and draws the outline
 * on its canvas, stopping once it has arrived (`useSmoothFrames`). It
 * listens to the frames the header's meter already receives and claims no
 * capture of its own, so it costs nothing while nothing is being captured —
 * and then it rests on its still curve. Reduced motion draws that curve and
 * nothing else.
 *
 * ON A CANVAS, NOT AS A PATH OF THE PAGE. It was an SVG path whose outline
 * was rewritten on every frame, and a path is part of the page: each frame
 * the page was laid out, painted and layered again for it, the titlebar's
 * strip was drawn again across the window's whole width, and - because
 * layout had changed under a pointer standing still - the browser tested
 * what the pointer was over again as well. Measured in the running window
 * with music on the EQ page (2026-11-26): 259 of 259 frames laid out and
 * painted for the tail, a quarter of the main thread between them, 6% of it
 * the pointer tests alone. A canvas is drawn and handed over; the page is
 * not asked.
 *
 * Its ink is the stylesheet's still: the canvas wears the word's last colour
 * as its `color` (`.header-wordmark__tail`), and a change of it - a theme, a
 * scene's colours - ends a transition on that colour, which is what says to
 * read it again.
 */
const useWordmarkTail = (
  canvasRef: RefObject<HTMLCanvasElement | null>,
  geometry: ITailGeometry,
  isStill: boolean,
) => {
  const currentRef = useRef<number[]>(new Array<number>(TAIL_POINTS).fill(0));
  const targetRef = useRef<number[]>(new Array<number>(TAIL_POINTS).fill(0));
  const geometryRef = useRef(geometry);
  geometryRef.current = geometry;
  /** The ink as the stylesheet resolved it; empty until it has been read. */
  const inkRef = useRef('');

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) {
      return;
    }
    const { length, startWidth } = geometryRef.current;
    const ratio = window.devicePixelRatio || 1;
    const width = Math.max(1, Math.round(length * ratio));
    const height = Math.max(1, Math.round(TAIL_BOX_HEIGHT_PX * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      // Sizing a canvas empties it, which is the clear for this frame.
      canvas.width = width;
      canvas.height = height;
    } else {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, width, height);
    }
    if (!inkRef.current) {
      inkRef.current = getComputedStyle(canvas).color;
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    // A short flourish sways in proportion to its length: its full sway
    // across 22px read as a scribble in the window.
    const sway = Math.min(TAIL_SWAY_PX, length * 0.12);
    context.beginPath();
    traceTail(
      context,
      tailOffsets(currentRef.current, sway),
      length,
      TAIL_LINE_Y,
      startWidth,
    );
    context.globalCompositeOperation = 'source-over';
    context.fillStyle = inkRef.current || '#000';
    context.fill();
    // The ink runs out over the last fifth, whatever colour it is: what is
    // drawn is kept in full up to there and let go to nothing at the end.
    const fade = context.createLinearGradient(0, 0, length, 0);
    fade.addColorStop(0, 'rgba(0, 0, 0, 1)');
    fade.addColorStop(TAIL_FADE_FROM, 'rgba(0, 0, 0, 1)');
    fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
    context.globalCompositeOperation = 'destination-in';
    context.fillStyle = fade;
    context.fillRect(0, 0, length, TAIL_BOX_HEIGHT_PX);
    context.globalCompositeOperation = 'source-over';
  }, [canvasRef]);

  const onFrame = useCallback(
    (deltaMs: number) => {
      const moving = easeTowards(
        currentRef.current,
        targetRef.current,
        getEaseFactor(deltaMs, RISE_HALF_LIFE_MS),
        getEaseFactor(deltaMs, FALL_HALF_LIFE_MS),
      );
      draw();
      return moving;
    },
    [draw],
  );

  const kick = useSmoothFrames(onFrame, {
    isEnabled: !isStill,
    target: canvasRef,
  });

  useLiveAudioFrameListener(({ waveform }) => {
    if (isStill) {
      return;
    }
    targetRef.current = calmSignal(
      tailSignal(waveform),
      tailAnchors(geometryRef.current.length),
    );
    kick();
  });

  // A new size, motion turned down: the tail is drawn again where it is, at
  // rest when motion is down.
  useEffect(() => {
    if (isStill) {
      currentRef.current.fill(0);
      targetRef.current.fill(0);
    }
    draw();
  }, [draw, isStill, geometry.length, geometry.startWidth]);

  // The word's colour changed, however it changed: the canvas's own colour
  // finished moving to the new one, and the tail is drawn in it. A display
  // of another density is drawn for as well, by the size `draw` checks.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return undefined;
    }
    const redraw = () => {
      inkRef.current = '';
      draw();
    };
    canvas.addEventListener('transitionend', redraw);
    window.addEventListener('resize', draw);
    return () => {
      canvas.removeEventListener('transitionend', redraw);
      window.removeEventListener('resize', draw);
    };
  }, [canvasRef, draw]);
};

export default useWordmarkTail;
