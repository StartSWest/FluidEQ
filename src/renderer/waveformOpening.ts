/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { WAVEFORM_BLEED } from './waveformPaint';

/**
 * Where the title bar's wave parts for the playing preset's name: an ellipse
 * in the stage's own pixels, nothing drawn inside `CLEAR_SHARE` of its radii
 * and the trace whole again at them.
 */
export interface IWaveOpening {
  x: number;
  y: number;
  radiusX: number;
  radiusY: number;
}

/**
 * How much of the ellipse is fully clear, as a share of its radius: from
 * there to the edge the trace comes back.
 */
export const CLEAR_SHARE = 0.6;

const fades = new WeakMap<CanvasRenderingContext2D, CanvasGradient>();

/** What is taken away, in a circle of radius one: one gradient a canvas. */
const fadeOf = (context: CanvasRenderingContext2D): CanvasGradient => {
  const made = fades.get(context);
  if (made) {
    return made;
  }
  const fade = context.createRadialGradient(0, 0, 0, 0, 0, 1);
  fade.addColorStop(0, 'rgb(0 0 0)');
  fade.addColorStop(CLEAR_SHARE, 'rgb(0 0 0)');
  fade.addColorStop(1, 'rgb(0 0 0 / 0)');
  fades.set(context, fade);
  return fade;
};

/**
 * Takes the opening out of the frame just drawn. It was a mask on the stage:
 * the compositor drew the wave into a picture of its own and multiplied it by
 * another, again on every frame the music moved it. Here it is one more shape
 * in the drawing, a few hundred pixels of it, and the picture is the same.
 */
export const partWave = (
  context: CanvasRenderingContext2D,
  { x, y, radiusX, radiusY }: IWaveOpening,
  ratio: number,
) => {
  if (!(radiusX > 0) || !(radiusY > 0)) {
    return;
  }
  context.save();
  context.setTransform(
    ratio * radiusX,
    0,
    0,
    ratio * radiusY,
    ratio * (WAVEFORM_BLEED + x),
    ratio * (WAVEFORM_BLEED + y),
  );
  context.globalCompositeOperation = 'destination-out';
  context.globalAlpha = 1;
  context.fillStyle = fadeOf(context);
  context.fillRect(-1, -1, 2, 2);
  context.restore();
};
