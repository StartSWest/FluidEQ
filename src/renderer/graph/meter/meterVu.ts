/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { TOP_VU, ZERO_VU_DBFS, shareOfVu } from '../../dsp/knobEqNeedle';
import { readEdge } from '../../utils/theme';
import { fillBetween } from './meterPaint';
import { type IStrip, heightAt } from './meterStrip';

/**
 * THE NEEDLE STYLE IS A VU METER: its scale runs from -20 to +3 and is spread
 * evenly in voltage, crowded at the quiet end, and its needle weighs what it
 * points at. It reads loudness and not peaks, with 0 where the knob EQ's
 * needles have theirs.
 */

/** The marks that carry a number. */
const VU_MARKS: readonly number[] = [3, 0, -3, -5, -7, -10, -20];
const LOWEST_VU = -20;
/** Under this only every fifth mark is ruled: they stand a pixel apart. */
const DENSE_UNDER_VU = -10;

/**
 * A VU's own movement (IEC 60268-17): 99 % of a steady tone 300 ms after it
 * begins, and past its place by about one per cent before it settles.
 */
const NATURAL_PER_MS = 0.0139;
const DAMPING = 0.82;
/** The needle is worked out in steps this short: longer ones shake it. */
const STEP_MS = 4;
/** A window that slept does not make the needle leap. */
const LONGEST_MS = 100;
/** The pin past the top of the scale. */
const PIN = 1.02;

/** Where a block's root mean square stands on the scale, 0 at rest and 1 at +3. */
export const vuShareOf = (amplitude: number): number =>
  Math.min(PIN, amplitude / 10 ** ((ZERO_VU_DBFS + TOP_VU) / 20));

export interface IVuNeedle {
  at: number;
  speed: number;
}

export const createVuNeedle = (): IVuNeedle => ({ at: 0, speed: 0 });

/** Where the needle stands `elapsedMs` later, drawn towards `target`. */
export const advanceVuNeedle = (
  needle: IVuNeedle,
  target: number,
  elapsedMs: number,
): number => {
  let left = Math.min(LONGEST_MS, Math.max(0, elapsedMs));
  while (left > 0) {
    const step = Math.min(STEP_MS, left);
    left -= step;
    needle.speed +=
      (NATURAL_PER_MS ** 2 * (target - needle.at) -
        2 * DAMPING * NATURAL_PER_MS * needle.speed) *
      step;
    needle.at += needle.speed * step;
  }
  if (needle.at < 0) {
    needle.at = 0;
    needle.speed = 0;
  }
  return needle.at;
};

/** One channel: the scale ruled in the slot, lit to the needle. */
export const drawVu = (strip: IStrip) => {
  const { pen, inner, channel } = strip;
  const { context, inks, hair } = pen;
  const right = inner.x + inner.width;
  const floor = inner.y + inner.height;
  const pointer = heightAt(strip, channel.vu ?? 0);
  const zero = heightAt(strip, shareOfVu(0));

  // Over 0 the scale is the warning's own colour, lit or not.
  context.globalAlpha = 0.2;
  context.fillStyle = inks.zones.over;
  fillBetween(pen, inner.x, inner.y, right, zero);
  context.globalAlpha = 0.5;
  if (pointer < zero) {
    fillBetween(pen, inner.x, pointer, right, zero);
  }
  if (floor - pointer > 0) {
    context.fillStyle = inks.safe;
    fillBetween(pen, inner.x, Math.max(pointer, zero), right, floor);
  }
  context.globalAlpha = 1;

  for (let vu = LOWEST_VU; vu <= TOP_VU; vu += 1) {
    if (vu >= DENSE_UNDER_VU || vu % 5 === 0) {
      const y = heightAt(strip, shareOfVu(vu));
      const isNumbered = VU_MARKS.includes(vu);
      context.fillStyle =
        vu > 0 ? inks.zones.over : readEdge(isNumbered ? 0.62 : 0.32);
      const length = inner.width * (isNumbered ? 0.6 : 0.3);
      fillBetween(pen, inner.x, y - hair, inner.x + length, y);
    }
  }

  context.fillStyle = pointer < zero ? inks.zones.over : inks.safe;
  fillBetween(pen, inner.x, pointer - 1, right, pointer + 1);
  context.beginPath();
  context.moveTo(inner.x, pointer - 5);
  context.lineTo(inner.x + inner.width * 0.5, pointer);
  context.lineTo(inner.x, pointer + 5);
  context.closePath();
  context.fill();
};

/** The numbers of the scale beside the pair, in the print of the decibels'. */
export const drawVuScale = (
  context: CanvasRenderingContext2D,
  frame: { x: number; y: number; height: number },
  side: 'left' | 'right',
  ink: string,
  ceiling: string,
) => {
  context.save();
  context.font = '700 8px system-ui, sans-serif';
  context.textAlign = side === 'right' ? 'left' : 'right';
  context.textBaseline = 'middle';
  VU_MARKS.forEach((vu) => {
    const y = Math.round(frame.y + (1 - shareOfVu(vu)) * frame.height) + 0.5;
    context.globalAlpha = vu > 0 ? 0.95 : 0.6;
    context.fillStyle = vu > 0 ? ceiling : ink;
    context.fillText(vu > 0 ? `+${vu}` : String(vu), frame.x, y);
  });
  context.restore();
};
