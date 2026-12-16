/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { artColourFor, type TArtColour } from '../../../common/instrumentArt';
import type { IMeterArt, TSegmentShape } from '../../../common/meterArt';
import { artImage } from '../../store/artImages';
import type { IWornInstrument } from '../../store/wornInstruments';
import type { IMeterRecipe } from '../../../common/instrumentPack';
import { LEVEL_HOT_DB, LEVEL_OVER_DB, levelFraction } from '../outputLevel';

/**
 * What the pack-drawn meter's parts share (`meterArt.ts`, `meterArtScale.ts`):
 * the frame, its inks, its shapes and its clip lamp.
 */

/** The dB marks a scale's ticks stand at; a label stands at each of its own. */
export const MINOR_MARKS = [-3, -9, -18, -24, -50];
export const HOT = levelFraction(LEVEL_HOT_DB);
export const OVER = levelFraction(LEVEL_OVER_DB);

export interface IMeterArtChannel {
  /** Level and held peak, 0 to 1 of the meter's travel. */
  level: number;
  peak: number;
  /** How lit the clip lamp is, 0 to 1. */
  warn: number;
}

export interface IMeterArtFrame {
  context: CanvasRenderingContext2D;
  worn: IWornInstrument<IMeterRecipe>;
  art: IMeterArt;
  isLight: boolean;
  isOff: boolean;
  boxWidth: number;
  boxHeight: number;
  /** Where the meter's own layout puts each channel: its centre. */
  centres: number[];
  rectY: number;
  rectHeight: number;
  channels: IMeterArtChannel[];
}

export const ink = (frame: IMeterArtFrame, colour: TArtColour) =>
  artColourFor(colour, frame.isLight);

export const roundRect = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) => {
  context.beginPath();
  context.roundRect(
    x,
    y,
    width,
    height,
    Math.min(radius, width / 2, height / 2),
  );
};

/** One segment's outline, in its box. */
export const segmentPath = (
  context: CanvasRenderingContext2D,
  shape: TSegmentShape,
  x: number,
  y: number,
  width: number,
  height: number,
) => {
  context.beginPath();
  if (shape === 'pill') {
    context.roundRect(x, y, width, height, Math.min(width, height) / 2);
    return;
  }
  if (shape === 'hex') {
    const cut = Math.min(height * 0.35, width / 3);
    context.moveTo(x + cut, y);
    context.lineTo(x + width - cut, y);
    context.lineTo(x + width, y + height / 2);
    context.lineTo(x + width - cut, y + height);
    context.lineTo(x + cut, y + height);
    context.lineTo(x, y + height / 2);
  } else if (shape === 'shard') {
    context.moveTo(x, y + height * 0.25);
    context.lineTo(x + width * 0.8, y);
    context.lineTo(x + width, y + height * 0.75);
    context.lineTo(x + width * 0.2, y + height);
  } else if (shape === 'chevron') {
    context.moveTo(x, y + height * 0.35);
    context.lineTo(x + width / 2, y);
    context.lineTo(x + width, y + height * 0.35);
    context.lineTo(x + width, y + height);
    context.lineTo(x + width / 2, y + height * 0.65);
    context.lineTo(x, y + height);
  } else {
    context.rect(x, y, width, height);
  }
  context.closePath();
};

export const zoneInk = (frame: IMeterArtFrame, at: number) => {
  const { zones } = frame.art;
  if (at >= OVER) {
    return ink(frame, zones.over);
  }
  return ink(frame, at >= HOT ? zones.hot : zones.safe);
};

export const yOf = (frame: IMeterArtFrame, fraction: number) =>
  frame.rectY + (1 - fraction) * frame.rectHeight;

/** A picture of the pack laid as a repeating fill, `tile` CSS pixels a side. */
export const patternOf = (
  frame: IMeterArtFrame,
  name: string,
  tile: number,
  origin: { x: number; y: number },
): CanvasPattern | undefined => {
  const image = artImage(frame.worn.pack, name, frame.worn.pictures[name]);
  const pattern = image
    ? frame.context.createPattern(image, 'repeat')
    : undefined;
  if (!image || !pattern) {
    return undefined;
  }
  const scale = tile / Math.max(1, image.naturalWidth);
  pattern.setTransform(
    new DOMMatrix().translate(origin.x, origin.y).scale(scale, scale),
  );
  return pattern;
};

/**
 * Where a picture laid as a fill has a tile's corner: on the foot of what it
 * fills (`bottom`), and centred across it (`left` to `left + width`), so
 * the pattern ends on that foot whatever the height and is cut the same on
 * both sides. Laid from the canvas's corner, Blueprint's grid ended
 * wherever the side bar's height left it and read as a misplaced fill
 * (Ivan, 2026-12-16: "unless it gets aligned at the bottom").
 */
export const tileOrigin = (
  left: number,
  width: number,
  bottom: number,
  tile: number,
) => ({ x: left + width / 2 - tile / 2, y: bottom });

export const drawLamp = (
  frame: IMeterArtFrame,
  x: number,
  y: number,
  warn: number,
) => {
  const { context } = frame;
  const { lamp } = frame.art;
  const shapeAt = () => {
    context.beginPath();
    if (lamp.shape === 'square') {
      context.rect(x - 3, y - 3, 6, 6);
    } else {
      context.arc(x, y, 3, 0, Math.PI * 2);
    }
  };
  shapeAt();
  context.fillStyle = ink(frame, lamp.off);
  context.fill();
  if (warn > 0) {
    context.globalAlpha = warn;
    shapeAt();
    context.fillStyle = ink(frame, lamp.on);
    context.fill();
    context.globalAlpha = 1;
  }
};
