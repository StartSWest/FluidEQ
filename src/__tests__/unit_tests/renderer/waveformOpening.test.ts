/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The title bar's wave parts for the playing preset's name in its own drawing
 * (`waveformOpening.ts`): an ellipse taken out of the frame, clear in the
 * middle and coming back at its ends, where a mask on the page once did it.
 */

import { CLEAR_SHARE, partWave } from '../../../renderer/waveformOpening';
import { WAVEFORM_BLEED } from '../../../renderer/waveformPaint';

/** A context that says what it was asked, in order. */
const recorder = () => {
  const said: unknown[][] = [];
  const stops: [number, string][] = [];
  const gradients = jest.fn(() => ({
    addColorStop: (at: number, colour: string) => stops.push([at, colour]),
  }));
  const context = {
    save: () => said.push(['save']),
    restore: () => said.push(['restore']),
    setTransform: (...at: number[]) => said.push(['setTransform', ...at]),
    fillRect: (...box: number[]) =>
      said.push([
        'fillRect',
        ...box,
        context.globalCompositeOperation,
        context.globalAlpha,
      ]),
    createRadialGradient: gradients,
    globalCompositeOperation: 'source-over',
    globalAlpha: 0.3,
    fillStyle: undefined as unknown,
  };
  return {
    context: context as unknown as CanvasRenderingContext2D,
    said,
    stops,
    gradients,
  };
};

const OPENING = { x: 200, y: 10, radiusX: 80, radiusY: 12 };

it('takes an ellipse out of the frame where the name stands, at the screen’s own pixels', () => {
  const { context, said } = recorder();
  partWave(context, OPENING, 2);
  expect(said).toEqual([
    ['save'],
    // A circle of radius one, stretched to the ellipse: past the bleed the
    // canvas has round its stage.
    [
      'setTransform',
      160,
      0,
      0,
      24,
      2 * (WAVEFORM_BLEED + 200),
      2 * (WAVEFORM_BLEED + 10),
    ],
    // Whole, whatever strength the figure left the context at.
    ['fillRect', -1, -1, 2, 2, 'destination-out', 1],
    ['restore'],
  ]);
});

it('is clear over the name and lets the trace come back at its ends', () => {
  const { context, stops } = recorder();
  partWave(context, OPENING, 1);
  expect(stops).toEqual([
    [0, 'rgb(0 0 0)'],
    [CLEAR_SHARE, 'rgb(0 0 0)'],
    [1, 'rgb(0 0 0 / 0)'],
  ]);
});

it('makes its gradient once for a canvas, not on every frame', () => {
  const { context, gradients } = recorder();
  partWave(context, OPENING, 1);
  partWave(context, { ...OPENING, x: 90 }, 1.5);
  expect(gradients).toHaveBeenCalledTimes(1);
  // Control: another canvas needs its own.
  const other = recorder();
  partWave(other.context, OPENING, 1);
  expect(other.gradients).toHaveBeenCalledTimes(1);
});

it('leaves the drawing whole for a plate that has no size yet', () => {
  const { context, said } = recorder();
  partWave(context, { ...OPENING, radiusX: 0 }, 1);
  partWave(context, { ...OPENING, radiusY: Number.NaN }, 1);
  expect(said).toEqual([]);
});
