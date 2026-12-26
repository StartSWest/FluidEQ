/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useMemo, useRef } from 'react';
import { getEaseFactor } from '../../common/smoothing';
import {
  WINDOW_DRAWING_PACE_MS,
  displayTickMs,
  isFrameDue,
} from '../utils/framePace';
import type { IDeviceDesk, IDeskFrame } from './deviceDesk';
import { readDeviceRing, ringShare } from './deviceRing';
import { heardOf, type IRingLight } from './ringLight';
import { RING_ROOM, createRingPainter, type IRingMoment } from './ringPainter';

interface IKnobRingProps {
  desk: IDeviceDesk;
  /** What the theme's hand asks for, as its code said it. */
  asked: unknown;
}

/** With the sound gone, or the page switched off, the light goes out in half a second. */
const FADE_HALF_LIFE_MS = 60;
/** Less than this of the way is dark. */
const LEAST = 0.004;

/**
 * The ring of light round a theme's knob: a canvas of its own under the app's
 * knob, lit by the reading the hand names, in the same frame as the drawing.
 * Dark, it is painted once and left alone.
 */
const KnobRing = ({ desk, asked }: IKnobRingProps) => {
  const host = useRef<HTMLCanvasElement>(null);
  const ring = useMemo(() => readDeviceRing(asked), [asked]);

  useEffect(() => {
    const canvas = host.current;
    const paper = canvas?.getContext('2d');
    if (!canvas || !paper || !ring) {
      return undefined;
    }
    let paint: ReturnType<typeof createRingPainter> | undefined;
    let shown = { level: ring.rest, held: 0 };
    let tickAt: number | undefined;
    let tickMs = 0;
    let drawnAt = -Infinity;

    const draw = () => {
      const half = canvas.width / 2;
      paper.setTransform(1, 0, 0, 1, 0, 0);
      paper.clearRect(0, 0, canvas.width, canvas.height);
      paper.translate(half, half);
      paint?.(shown);
    };

    const onFrame = ({ now, playing, isOn, r }: IDeskFrame) => {
      tickMs = displayTickMs(now, tickAt, tickMs);
      tickAt = now;
      const elapsed = now - drawnAt;
      if (!isFrameDue(elapsed, WINDOW_DRAWING_PACE_MS, tickMs)) {
        return;
      }
      const fade = 1 - getEaseFactor(elapsed, FADE_HALF_LIFE_MS);
      const next = (
        was: number,
        light: IRingLight | undefined,
        rest: number,
      ) => {
        const heard =
          light && playing && isOn
            ? heardOf(light, r, (hand) => desk.controls.get(hand)?.value)
            : NaN;
        // Nothing said is dark, and it gets there as it does in silence.
        const share = Number.isFinite(heard)
          ? was +
            (ringShare(heard, ring) - was) *
              (light?.easeMs ? getEaseFactor(elapsed, light.easeMs) : 1)
          : rest + (was - rest) * fade;
        return Math.abs(share - rest) < LEAST ? rest : share;
      };
      const was = shown;
      shown = {
        level: next(was.level, ring.of, ring.rest),
        held: next(was.held, ring.held, 0),
      };
      drawnAt = now;
      const isLit = ({ level, held }: IRingMoment) =>
        level !== ring.rest || held > 0;
      if (isLit(was) || isLit(shown)) {
        draw();
      }
    };

    // In the screen's own pixels, whatever its scale: a light is painted once
    // at its size, and again only when that changes.
    const sizes = new ResizeObserver(([{ devicePixelContentBoxSize }]) => {
      const side = devicePixelContentBoxSize[0].inlineSize;
      canvas.width = side;
      canvas.height = side;
      paint =
        side > 0
          ? createRingPainter(paper, ring.look, side / 2 / RING_ROOM, ring.rest)
          : undefined;
      draw();
    });
    sizes.observe(canvas, { box: 'device-pixel-content-box' });
    const forget = desk.onFrame(onFrame);
    return () => {
      sizes.disconnect();
      forget();
    };
  }, [desk, ring]);

  return (
    ring && <canvas ref={host} className="device-ring" aria-hidden="true" />
  );
};

export default KnobRing;
