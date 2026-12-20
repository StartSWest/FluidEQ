/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IMeterScaleLabel } from '../../../common/meterArt';
import { artStencil } from '../../store/artImages';
import { levelFraction } from '../outputLevel';
import { ink, MINOR_MARKS, yOf, type IMeterArtFrame } from './meterArtKit';

/**
 * The pack-drawn meter's dB scale and channel letters, in the pack's own
 * lettering (`meterArt.ts`), and the room they take beside the wells.
 */

/** A label of the pack's lettering, cut in `colour`, `height` tall, its edge at `x`. */
const drawLabel = (
  frame: IMeterArtFrame,
  label: IMeterScaleLabel,
  x: number,
  y: number,
  height: number,
  colour: string,
  align: 'left' | 'right' | 'center',
) => {
  const stencil = artStencil(
    frame.worn.pack,
    label.picture,
    frame.worn.pictures[label.picture],
    colour,
  );
  if (!stencil) {
    return;
  }
  const width = height * label.aspect;
  let left = x;
  if (align === 'right') {
    left = x - width;
  } else if (align === 'center') {
    left = x - width / 2;
  }
  frame.context.drawImage(stencil, left, y - height / 2, width, height);
};

export const drawScale = (frame: IMeterArtFrame) => {
  const { scale } = frame.art;
  if (!scale || frame.centres.length === 0) {
    return;
  }
  const { context } = frame;
  const half = frame.art.well.width / 2 + 4;
  const leftEdge = Math.min(...frame.centres) - half;
  const rightEdge = Math.max(...frame.centres) + half;
  const ticks = ink(frame, scale.ticks);
  const tick = (db: number, isMajor: boolean) => {
    const y = Math.round(yOf(frame, levelFraction(db))) + 0.5;
    const length = isMajor ? 5 : 3;
    context.globalAlpha = isMajor ? 0.9 : 0.55;
    context.strokeStyle = ticks;
    context.lineWidth = isMajor ? 1 : 0.75;
    context.beginPath();
    context.moveTo(leftEdge, y);
    context.lineTo(leftEdge - length, y);
    context.moveTo(rightEdge, y);
    context.lineTo(rightEdge + length, y);
    context.stroke();
  };
  scale.labels.forEach((label) => tick(label.db, true));
  MINOR_MARKS.forEach((db) => tick(db, false));
  context.globalAlpha = 1;
  scale.labels.forEach((label) => {
    const y = yOf(frame, levelFraction(label.db));
    const colour = ink(frame, label.db === 0 ? scale.zero : scale.ink);
    if (scale.side === 'left') {
      drawLabel(frame, label, leftEdge - 7, y, scale.size, colour, 'right');
    } else {
      drawLabel(frame, label, rightEdge + 7, y, scale.size, colour, 'left');
    }
  });
};

/**
 * The middle of the channel letters' row, under the wells and over the
 * style's name (`artChipPlace`): letters up to 9 px tall stand clear of both.
 */
export const artLetterCentre = (rectY: number, rectHeight: number) =>
  rectY + rectHeight + 7;

/**
 * The channel letters under the wells, in the pack's lettering. A pack that
 * brings none prints none: its lamps stand over the channels, and lettering
 * set on the canvas every frame is what the meter's print sheet avoids.
 */
export const drawLetters = (frame: IMeterArtFrame) => {
  const { scale } = frame.art;
  if (!scale?.letters) {
    return;
  }
  const y = artLetterCentre(frame.rectY, frame.rectHeight);
  const colour = ink(frame, scale.ink);
  frame.centres.forEach((centre, index) => {
    const label = scale.letters?.[index];
    if (label) {
      drawLabel(
        frame,
        label,
        centre,
        y,
        Math.min(9, scale.size),
        colour,
        'center',
      );
    }
  });
};

/**
 * The frame with its channels moved so the wells and their scale stand
 * together in the middle of the box: the meter centres its wells alone, and
 * a pack's lettering beside them ran off the edge of the side bar's 96 px.
 */
export const withScaleRoom = (frame: IMeterArtFrame): IMeterArtFrame => {
  const { scale } = frame.art;
  if (!scale || frame.centres.length === 0) {
    return frame;
  }
  const half = frame.art.well.width / 2 + 4;
  const left = Math.min(...frame.centres) - half;
  const right = Math.max(...frame.centres) + half;
  const lettering =
    Math.max(0, ...scale.labels.map((label) => label.aspect * scale.size)) + 7;
  const ticks = 5;
  const span = lettering + (right - left) + ticks;
  const start = (frame.boxWidth - span) / 2;
  const wellsLeft = scale.side === 'left' ? start + lettering : start + ticks;
  const shift = Math.round(wellsLeft - left);
  return shift === 0
    ? frame
    : { ...frame, centres: frame.centres.map((centre) => centre + shift) };
};
