/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type {
  IMeterDial,
  IMeterDialMark,
  IMeterNeedle,
} from '../../../common/meterObject';
import { keepCanvasPicture, takeCanvasEmptied } from '../../utils/canvasLoss';
import type { IMeterArtChannel } from './meterArtKit';
import { pictureOf, type IMeterObjectBox } from './meterObjectBox';
import { drawInset } from './meterObjectPrint';
import { canvasOf, drawSlab, isReady, sheetKey } from './meterObjectSheets';

/**
 * AN OBJECT METER WITH NEEDLES (`IMeterDial`): one instrument a channel, set
 * in the pack's case. The needle stands at the reading on every frame, on a
 * scale the face prints for itself; the held peak keeps a mark of its own.
 * Everything still is laid on two sheets, under the needles and over them.
 */

export interface IMeterDialSheets {
  key: string;
  base: HTMLCanvasElement;
  front: HTMLCanvasElement;
}

/** The foot of the box, where the look's name is printed. */
const NAME_ROOM = 21;
/** The least that stands round an instrument. */
const GAP = 3;
/** The floor of every reading, as a fraction 0 of the travel. */
const FLOOR_DB = -60;
/** How far under the needle its shadow falls, in pixels of the face. */
const SHADE_FALL = 1.6;

export interface IDialPlaces {
  scale: number;
  at: [{ x: number; y: number }, { x: number; y: number }];
}

/**
 * Where the two instruments stand and how large: one over the other or side
 * by side, whichever leaves them larger, the room that is left shared out
 * evenly round them. Never larger than they were painted.
 */
export const dialPlaces = (
  { face }: Pick<IMeterDial, 'face'>,
  boxWidth: number,
  boxHeight: number,
): IDialPlaces => {
  const room = Math.max(1, boxHeight - NAME_ROOM);
  const stacked = Math.min(
    1,
    boxWidth / face.width,
    (room - 3 * GAP) / (2 * face.height),
  );
  const beside = Math.min(
    1,
    (boxWidth - 3 * GAP) / (2 * face.width),
    (room - 2 * GAP) / face.height,
  );
  const scale = Math.max(0.05, stacked, beside);
  const width = face.width * scale;
  const height = face.height * scale;
  if (stacked >= beside) {
    const x = (boxWidth - width) / 2;
    const gap = (room - 2 * height) / 3;
    return {
      scale,
      at: [
        { x, y: gap },
        { x, y: 2 * gap + height },
      ],
    };
  }
  const gap = (boxWidth - 2 * width) / 3;
  const y = (room - height) / 2;
  return {
    scale,
    at: [
      { x: gap, y },
      { x: 2 * gap + width, y },
    ],
  };
};

/** The needle's angle at a level: evenly between two printed marks, on each at it. */
export const turnAt = (marks: readonly IMeterDialMark[], level: number) => {
  const db = FLOOR_DB * (1 - Math.max(0, Math.min(1, level)));
  const next = marks.findIndex((mark) => mark.db >= db);
  if (next === -1) {
    return marks[marks.length - 1].turn;
  }
  if (next === 0) {
    return marks[0].turn;
  }
  const from = marks[next - 1];
  const to = marks[next];
  const share = (db - from.db) / (to.db - from.db);
  return from.turn + (to.turn - from.turn) * share;
};

/** Lays what an instrument is made of with the face's own pixels for a ruler. */
const onEach = (
  context: CanvasRenderingContext2D,
  { scale, at }: IDialPlaces,
  draw: (index: number) => void,
) =>
  at.forEach(({ x, y }, index) => {
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);
    draw(index);
    context.restore();
  });

const dialSheets = (
  box: IMeterObjectBox,
  dial: IMeterDial,
  places: IDialPlaces,
  held: IMeterDialSheets | undefined,
): IMeterDialSheets | undefined => {
  const key = sheetKey(box);
  // A sheet comes back empty from a loss of the GPU (`canvasLoss.ts`).
  const isEmptied = held
    ? [held.base, held.front].map(takeCanvasEmptied).some((lost) => lost)
    : false;
  if (held?.key === key && !isEmptied) {
    return held;
  }
  if (!isReady(box)) {
    return undefined;
  }
  const { width, height } = dial.face;
  const base = canvasOf(box);
  const front = canvasOf(box);
  if (base.context) {
    const { context } = base;
    drawSlab(context, box, dial.case);
    onEach(context, places, (index) => {
      const face = pictureOf(box, dial.face.picture);
      if (face) {
        context.drawImage(face, 0, 0, width, height);
      }
      const { letters } = box.object;
      const letter = letters?.pictures[index];
      if (letters && letter) {
        drawInset(
          context,
          box,
          letter,
          { ...dial.letter, size: letters.size, align: 'center' },
          dial.letter.ink,
          undefined,
        );
      }
    });
  }
  const glass = dial.glass ? pictureOf(box, dial.glass) : undefined;
  if (front.context && glass) {
    const { context } = front;
    onEach(context, places, () =>
      context.drawImage(glass, 0, 0, width, height),
    );
  }
  return {
    key,
    base: keepCanvasPicture(base.canvas),
    front: keepCanvasPicture(front.canvas),
  };
};

const drawNeedle = (
  context: CanvasRenderingContext2D,
  image: CanvasImageSource | undefined,
  needle: IMeterNeedle,
  pivot: { x: number; y: number },
  turn: number,
) => {
  if (!image) {
    return;
  }
  context.save();
  context.translate(pivot.x, pivot.y);
  context.rotate((turn * Math.PI) / 180);
  context.drawImage(
    image,
    -needle.width / 2,
    -needle.height * needle.pivot,
    needle.width,
    needle.height,
  );
  context.restore();
};

/** One frame of the needles; answers the sheets for the next, or none yet. */
export const drawDials = (
  context: CanvasRenderingContext2D,
  box: IMeterObjectBox,
  dial: IMeterDial,
  readings: readonly IMeterArtChannel[],
  held: IMeterDialSheets | undefined,
): IMeterDialSheets | undefined => {
  const { boxWidth, boxHeight } = box;
  const places = dialPlaces(dial, boxWidth, boxHeight);
  const sheets = dialSheets(box, dial, places, held);
  if (!sheets) {
    return undefined;
  }
  const { face, needle, peak, pivot } = dial;
  const lit = dial.lit ? pictureOf(box, dial.lit) : undefined;
  const shade = dial.shade ? pictureOf(box, dial.shade) : undefined;
  context.drawImage(sheets.base, 0, 0, boxWidth, boxHeight);
  onEach(context, places, (index) => {
    const { level, peak: most } = readings[index];
    const turn = turnAt(dial.marks, level);
    if (lit && level > 0) {
      context.globalAlpha = Math.min(1, level);
      context.drawImage(lit, 0, 0, face.width, face.height);
      context.globalAlpha = 1;
    }
    if (peak && most > 0) {
      const image = pictureOf(box, peak.picture);
      drawNeedle(context, image, peak, pivot, turnAt(dial.marks, most));
    }
    const under = { x: pivot.x + SHADE_FALL * 0.6, y: pivot.y + SHADE_FALL };
    drawNeedle(context, shade, needle, under, turn);
    drawNeedle(context, pictureOf(box, needle.picture), needle, pivot, turn);
  });
  context.drawImage(sheets.front, 0, 0, boxWidth, boxHeight);
  const { lamp } = box.object;
  const light = pictureOf(box, lamp.picture);
  onEach(context, places, (index) => {
    const { warn } = readings[index];
    if (light && warn > 0) {
      context.globalAlpha = warn;
      context.drawImage(
        light,
        dial.lamp.x - lamp.width / 2,
        dial.lamp.y - lamp.height / 2,
        lamp.width,
        lamp.height,
      );
    }
  });
  return sheets;
};
