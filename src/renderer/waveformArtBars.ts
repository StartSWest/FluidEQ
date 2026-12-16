/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IWaveBars } from '../common/waveArt';
import { clamp01, resample } from './waveformFlatKit';
import {
  addStops,
  ink,
  middleOf,
  type IBox,
  type IWaveArtInput,
} from './waveformArtKit';

/** The top wave's bars in a pack's own drawing (`waveformArt.ts`). */

/** A hexagon round (x, y), `r` to each corner, its sides flat at top and foot. */
const hexagon = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
) => {
  context.beginPath();
  for (let corner = 0; corner < 6; corner += 1) {
    const angle = (Math.PI / 3) * corner;
    const px = x + r * Math.cos(angle);
    const py = y + r * Math.sin(angle);
    if (corner === 0) {
      context.moveTo(px, py);
    } else {
      context.lineTo(px, py);
    }
  }
  context.closePath();
};

/** Where a bar stands: its top and its height, and which end is its tip. */
const barSpan = (bars: IWaveBars, box: IBox, value: number) => {
  const reach = clamp01(value);
  const middle = middleOf(box);
  switch (bars.anchor) {
    case 'top': {
      const height = Math.max(1, reach * (box.height - 2));
      return { top: box.y, height, tip: box.y + height };
    }
    case 'middle': {
      const half = Math.max(0.5, reach * (box.height / 2 - 1));
      return { top: middle - half, height: half * 2, tip: middle - half };
    }
    case 'above': {
      const half = Math.max(0.5, reach * (box.height / 2 - 1));
      return { top: middle - half, height: half, tip: middle - half };
    }
    default: {
      const height = Math.max(1, reach * (box.height - 2));
      return {
        top: box.y + box.height - height,
        height,
        tip: box.y + box.height - height,
      };
    }
  }
};

const barFill = (
  input: IWaveArtInput,
  bars: IWaveBars,
  index: number,
  x: number,
  width: number,
): string | CanvasGradient => {
  const { context, box } = input;
  if (bars.across) {
    const gradient = context.createLinearGradient(x, 0, x + width, 0);
    addStops(input, gradient, bars.across);
    return gradient;
  }
  if (bars.along) {
    if (bars.anchor === 'middle') {
      // From the middle out, the same both ways.
      const gradient = context.createLinearGradient(
        0,
        box.y,
        0,
        box.y + box.height,
      );
      addStops(input, gradient, bars.along, (at) => 0.5 - at / 2);
      addStops(input, gradient, bars.along, (at) => 0.5 + at / 2);
      return gradient;
    }
    const fromTop = bars.anchor === 'top';
    const gradient = context.createLinearGradient(
      0,
      fromTop ? box.y : box.y + box.height,
      0,
      fromTop ? box.y + box.height : box.y,
    );
    addStops(input, gradient, bars.along);
    return gradient;
  }
  return ink(
    input,
    bars.colours[Math.floor(index / bars.group) % bars.colours.length],
  );
};

const paintBars = (input: IWaveArtInput, bars: IWaveBars) => {
  const { context, box } = input;
  // As many bars as the width holds at a size that keeps their shape: the
  // title bar narrows to 230 px, where a 96-bar pack drew two-pixel slivers.
  const smallest = bars.shape === 'rect' ? 3 : 6;
  const count = Math.max(
    8,
    Math.min(bars.count, Math.floor(box.width / smallest)),
  );
  const values = resample(input.bands, count);
  const pitch = box.width / count;
  const width = Math.max(0.5, pitch * bars.width);
  const middle = middleOf(box);
  values.forEach((value, index) => {
    const x = box.x + index * pitch + (pitch - width) / 2;
    const shift = bars.stagger * (index % 2 === 0 ? -1 : 1);
    const fill = barFill(input, bars, index, x, width);
    if (bars.shape === 'cell') {
      // A cell of the comb, filled from its foot as far as the band reaches.
      const r = width / 2;
      const cy = middle + shift;
      hexagon(context, x + r, cy, r);
      context.fillStyle = ink(input, bars.rim ?? bars.colours[0]);
      context.globalAlpha = 0.35;
      context.fill();
      context.globalAlpha = 1;
      context.save();
      context.clip();
      context.fillStyle = fill;
      const level = clamp01(value) * 2 * r;
      context.fillRect(x, cy + r - level, width, level);
      context.restore();
      return;
    }
    const span = barSpan(bars, box, value);
    const top = span.top + (bars.anchor === 'middle' ? shift : 0);
    context.fillStyle = fill;
    if (bars.shape === 'frost') {
      // A ruled line with a pair of branches two thirds out each way.
      const cx = x + width / 2;
      context.strokeStyle = fill;
      context.lineWidth = Math.min(1.6, width);
      context.beginPath();
      context.moveTo(cx, top);
      context.lineTo(cx, top + span.height);
      const reach = span.height * 0.2;
      [top + span.height * 0.2, top + span.height * 0.8].forEach((y, end) => {
        const away = end === 0 ? -1 : 1;
        context.moveTo(cx, y);
        context.lineTo(cx - reach * 0.5, y + away * reach * 0.5);
        context.moveTo(cx, y);
        context.lineTo(cx + reach * 0.5, y + away * reach * 0.5);
      });
      context.stroke();
      return;
    }
    if (bars.stack) {
      const { pitch: block, gap } = bars.stack;
      const blocks = Math.max(1, Math.floor(span.height / block));
      for (let k = 0; k < blocks; k += 1) {
        const y =
          bars.anchor === 'top'
            ? top + k * block
            : top + span.height - (k + 1) * block;
        const isTop = k === blocks - 1 && value >= bars.stack.from;
        context.fillStyle =
          isTop && bars.stack.top ? ink(input, bars.stack.top) : fill;
        context.fillRect(x, y + gap / 2, width, block - gap);
        if (bars.reflection > 0 && bars.anchor === 'above') {
          context.globalAlpha = bars.reflection;
          context.fillRect(
            x,
            middle + (middle - y - block) + gap / 2,
            width,
            block - gap,
          );
          context.globalAlpha = 1;
        }
      }
      return;
    }
    context.beginPath();
    if (bars.shape === 'diamond') {
      const cx = x + width / 2;
      context.moveTo(cx, top);
      context.lineTo(x + width, top + span.height / 2);
      context.lineTo(cx, top + span.height);
      context.lineTo(x, top + span.height / 2);
      context.closePath();
    } else if (bars.shape === 'pill') {
      context.roundRect(
        x,
        top,
        width,
        span.height,
        Math.min(width / 2, span.height / 2),
      );
    } else {
      context.rect(x, top, width, span.height);
    }
    context.fill();
    if (bars.reflection > 0 && bars.anchor === 'above') {
      context.globalAlpha = bars.reflection;
      context.fillRect(x, middle, width, span.height);
      context.globalAlpha = 1;
    }
    if (bars.cap) {
      const capHeight = Math.min(bars.cap.size, span.height);
      const gradient = context.createLinearGradient(
        0,
        span.tip,
        0,
        span.tip + capHeight,
      );
      addStops(input, gradient, bars.cap.stops);
      context.fillStyle = gradient;
      context.beginPath();
      context.roundRect(
        x,
        span.tip,
        width,
        capHeight,
        Math.min(width / 2, capHeight / 2),
      );
      context.fill();
    }
  });
};

export default paintBars;
