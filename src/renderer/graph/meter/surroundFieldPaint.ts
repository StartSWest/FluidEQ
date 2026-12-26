/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IFieldInks } from './stereoFieldPaint';
import {
  RING_DIRECTIONS,
  surroundReach,
  type ISurroundField,
} from './surroundField';

/**
 * What moves on the ring of a 5.1 or 7.1 meter: the sound round the listener
 * as a flat shape with a crisp edge, the line it reached a moment ago, a lamp
 * on the rim for each speaker, and the subwoofer as a disc in the middle. In the stereo meter's own inks and
 * weights (`stereoFieldPaint.ts`); what stands still is the page's.
 */

/** The canvas in CSS pixels, its ring's edge `margin` inside it. */
export interface IRingFace {
  width: number;
  height: number;
  margin: number;
  ratio: number;
}

const SHAPE_ALPHA = 0.42;
const HELD_ALPHA = 0.5;
const LOW_ALPHA = 0.75;
/** The subwoofer at full scale, of the way to the rim. */
const LOW_MOST = 0.2;
const LISTENER_RADIUS = 2;
const LAMP_RADIUS = 2.8;
/** A lamp with nothing on its speaker, and what its level adds. */
const LAMP_REST = 0.35;

const SIN = Float32Array.from({ length: RING_DIRECTIONS }, (_, at) =>
  Math.sin((at / RING_DIRECTIONS) * 2 * Math.PI),
);
const COS = Float32Array.from({ length: RING_DIRECTIONS }, (_, at) =>
  Math.cos((at / RING_DIRECTIONS) * 2 * Math.PI),
);
const reach = new Float32Array(RING_DIRECTIONS);

export const paintSurroundField = (
  context: CanvasRenderingContext2D,
  field: ISurroundField,
  { width, height, margin, ratio }: IRingFace,
  { stops, isAcross, mark }: IFieldInks,
): void => {
  const across = width / 2 - margin;
  const down = height / 2 - margin;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  if (across <= 0 || down <= 0) {
    return;
  }
  context.translate(width / 2, height / 2);
  const trace = (readings: Float32Array) => {
    surroundReach(field.places, readings, reach);
    context.beginPath();
    for (let at = 0; at < RING_DIRECTIONS; at += 1) {
      const x = SIN[at] * reach[at] * across;
      const y = -COS[at] * reach[at] * down;
      if (at === 0) {
        context.moveTo(x, y);
      } else {
        context.lineTo(x, y);
      }
    }
    context.closePath();
  };
  const ink = isAcross
    ? context.createLinearGradient(-across, 0, across, 0)
    : context.createRadialGradient(0, 0, 0, 0, 0, across);
  stops.forEach(({ offset, colour }) => ink.addColorStop(offset, colour));
  context.lineJoin = 'round';

  trace(field.held);
  context.globalAlpha = HELD_ALPHA;
  context.lineWidth = 1;
  context.strokeStyle = mark;
  context.stroke();

  trace(field.heard);
  // The path is laid; from here the ink is as flat as the ring is.
  context.save();
  context.scale(1, down / across);
  context.globalAlpha = SHAPE_ALPHA;
  context.fillStyle = ink;
  context.fill();
  context.restore();
  context.lineWidth = 1.5;
  context.strokeStyle = ink;
  context.stroke();

  const low = field.low() * LOW_MOST;
  if (low > 0) {
    context.globalAlpha = LOW_ALPHA;
    context.fillStyle = ink;
    context.beginPath();
    // Round whatever the ring is: it has no direction to be drawn towards.
    const radius = low * Math.min(across, down * 1.35);
    context.arc(0, 0, radius, 0, 2 * Math.PI);
    context.fill();
    context.globalAlpha = 1;
  }
  context.fillStyle = mark;
  const dot = (x: number, y: number, radius: number) => {
    context.beginPath();
    context.arc(x, y, radius, 0, 2 * Math.PI);
    context.fill();
  };
  dot(0, 0, LISTENER_RADIUS);
  field.places.forEach(({ degrees }, speaker) => {
    const turn = (degrees * Math.PI) / 180;
    context.globalAlpha = LAMP_REST + (1 - LAMP_REST) * field.heard[speaker];
    dot(Math.sin(turn) * across, -Math.cos(turn) * down, LAMP_RADIUS);
  });
  context.globalAlpha = 1;
};
