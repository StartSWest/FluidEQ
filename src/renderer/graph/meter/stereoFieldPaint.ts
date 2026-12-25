/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IRampStop } from './meterPaint';
import { FIELD_DIRECTIONS, type IStereoField } from './stereoField';

/**
 * What moves on the stereo meter's face (`StereoFieldMeter.tsx`): the sound
 * as a flat shape with a crisp edge, the line it reached a moment ago, and
 * the mark on the rim where its weight is. No glow and no shade, as the
 * column's meters (`meterPaint.ts`).
 */

/** The face as it is laid out, in CSS pixels: half a circle on its line. */
export interface IFieldFace {
  radius: number;
  /** What the canvas has round the face, for a line that stands on its rim. */
  margin: number;
  ratio: number;
}

export interface IFieldInks {
  /** From the middle out, or from left to right across the rainbow. */
  stops: readonly IRampStop[];
  isAcross: boolean;
  /** The held line and the mark. */
  mark: string;
}

const EDGE_WIDTH = 1.5;
const HELD_WIDTH = 1;
const MARK_RADIUS = 2.6;
/** The shape lets the face's own rings show through it. */
const SHAPE_ALPHA = 0.42;
const HELD_ALPHA = 0.5;
/** Fainter than this at its middle, the sound no longer says where it is. */
const MARK_FULL_AT = 0.25;

const LAST = FIELD_DIRECTIONS - 1;
const COS = Float32Array.from({ length: FIELD_DIRECTIONS }, (_, at) =>
  Math.cos((at / LAST) * Math.PI),
);
const SIN = Float32Array.from({ length: FIELD_DIRECTIONS }, (_, at) =>
  Math.sin((at / LAST) * Math.PI),
);

const inkOf = (
  context: CanvasRenderingContext2D,
  { stops, isAcross }: IFieldInks,
  middle: number,
  floor: number,
  radius: number,
): CanvasGradient => {
  const gradient = isAcross
    ? context.createLinearGradient(middle - radius, 0, middle + radius, 0)
    : context.createRadialGradient(middle, floor, 0, middle, floor, radius);
  stops.forEach(({ offset, colour }) => gradient.addColorStop(offset, colour));
  return gradient;
};

/** Through the directions from left to right, bent at each and not broken. */
const trace = (
  context: CanvasRenderingContext2D,
  reach: Float32Array,
  middle: number,
  floor: number,
  radius: number,
) => {
  const x = (at: number) => middle - COS[at] * reach[at] * radius;
  const y = (at: number) => floor - SIN[at] * reach[at] * radius;
  context.beginPath();
  context.moveTo(x(0), y(0));
  for (let at = 1; at < LAST; at += 1) {
    context.quadraticCurveTo(
      x(at),
      y(at),
      (x(at) + x(at + 1)) / 2,
      (y(at) + y(at + 1)) / 2,
    );
  }
  context.lineTo(x(LAST), y(LAST));
};

export const paintStereoField = (
  context: CanvasRenderingContext2D,
  field: IStereoField,
  { radius, margin, ratio }: IFieldFace,
  inks: IFieldInks,
): void => {
  const middle = margin + radius;
  const floor = margin + radius;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, 2 * middle, floor + margin);
  const ink = inkOf(context, inks, middle, floor, radius);
  context.lineJoin = 'round';

  trace(context, field.held, middle, floor, radius);
  context.globalAlpha = HELD_ALPHA;
  context.lineWidth = HELD_WIDTH;
  context.strokeStyle = inks.mark;
  context.stroke();

  trace(context, field.heard, middle, floor, radius);
  context.globalAlpha = SHAPE_ALPHA;
  context.fillStyle = ink;
  context.fill();
  context.globalAlpha = 1;
  context.lineWidth = EDGE_WIDTH;
  context.strokeStyle = ink;
  context.stroke();

  const aim = field.aim();
  if (aim !== undefined) {
    const angle = aim * Math.PI;
    context.globalAlpha = Math.min(1, Math.max(...field.held) / MARK_FULL_AT);
    context.fillStyle = inks.mark;
    context.beginPath();
    context.arc(
      middle - Math.cos(angle) * radius,
      floor - Math.sin(angle) * radius,
      MARK_RADIUS,
      0,
      2 * Math.PI,
    );
    context.fill();
    context.globalAlpha = 1;
  }
};
