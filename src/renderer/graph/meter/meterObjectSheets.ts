/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { artColourFor } from '../../../common/instrumentArt';
import type { IMeterRecipe } from '../../../common/instrumentPack';
import type {
  IMeterObject,
  IMeterSlab,
  IMeterZonePictures,
} from '../../../common/meterObject';
import { isArtImageBroken } from '../../store/artImages';
import type { IWornInstrument } from '../../store/wornInstruments';
import { keepCanvasPicture, takeCanvasEmptied } from '../../utils/canvasLoss';
import { HOT, OVER } from './meterArtKit';
import {
  pieceAt,
  pieceCount,
  pictureOf,
  travelOf,
  type IMeterObjectBox,
} from './meterObjectBox';
import { zoneAt } from './meterObjectColumn';
import { drawObjectPrint } from './meterObjectPrint';

/**
 * The parts of an object meter (`common/meterObject.ts`) that do not move,
 * each laid once on a canvas of the box's size and copied from it every
 * frame: the case with its unlit pieces, each channel's column lit to the
 * very top, that column's light, and the glass. A frame then shows as much
 * of the lit column as the reading reaches.
 */

export interface IMeterObjectSheets {
  key: string;
  base: HTMLCanvasElement;
  /** One for each channel, each full height, both drawn at their places. */
  column: HTMLCanvasElement;
  glow: HTMLCanvasElement | undefined;
  /** The glass, if there is any, and the scale printed on the case. */
  front: HTMLCanvasElement;
  /**
   * For a material that moves (`drift`, `fold`): each zone's, both channels
   * side by side, a piece longer than the travel.
   */
  runs: IMeterZonePictures<HTMLCanvasElement> | undefined;
}

const ZONES = ['safe', 'hot', 'over'] as const;
type TZone = (typeof ZONES)[number];
const ZONE_FROM: Record<TZone, number> = { safe: 0, hot: HOT, over: OVER };
const ZONE_TO: Record<TZone, number> = { safe: HOT, hot: OVER, over: 1 };

/** A canvas of the box's size, or another, drawn on in CSS pixels. */
export const canvasOf = (
  box: IMeterObjectBox,
  width = box.boxWidth,
  height = box.boxHeight,
) => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * box.ratio));
  canvas.height = Math.max(1, Math.round(height * box.ratio));
  const context = canvas.getContext('2d');
  context?.setTransform(box.ratio, 0, 0, box.ratio, 0, 0);
  return { canvas, context };
};

/**
 * A slab down the whole box: its top and its foot at their size, its middle
 * as many times as fits best, each stretched the little that is left over so
 * the last one meets the foot.
 */
export const drawSlab = (
  context: CanvasRenderingContext2D,
  box: IMeterObjectBox,
  slab: IMeterSlab,
) => {
  const image = pictureOf(box, slab.picture);
  if (!image) {
    return;
  }
  const { boxWidth, boxHeight } = box;
  const scale = image.naturalHeight / slab.height;
  const squeeze = Math.min(1, (boxHeight - 1) / (slab.top + slab.foot));
  const top = slab.top * squeeze;
  const foot = slab.foot * squeeze;
  const lay = (from: number, height: number, y: number, tall: number) => {
    if (height > 0 && tall > 0) {
      context.drawImage(
        image,
        0,
        from * scale,
        image.naturalWidth,
        height * scale,
        0,
        y,
        boxWidth,
        tall,
      );
    }
  };
  const middle = slab.height - slab.top - slab.foot;
  const room = boxHeight - top - foot;
  const times = Math.max(1, Math.round(room / middle));
  // Every join stands on a device pixel: between two of them the edges are
  // drawn part way, and a hairline shows across a case or a tube of glass.
  const joinAt = (index: number) =>
    Math.round((top + (index * room) / times) * box.ratio) / box.ratio;
  lay(0, slab.top, 0, joinAt(0));
  for (let index = 0; index < times; index += 1) {
    lay(slab.top, middle, joinAt(index), joinAt(index + 1) - joinAt(index));
  }
  lay(
    slab.height - slab.foot,
    slab.foot,
    joinAt(times),
    boxHeight - joinAt(times),
  );
};

/** The pieces of one channel, foot first so each stands on the one under it. */
const drawPieces = (
  context: CanvasRenderingContext2D,
  box: IMeterObjectBox,
  channel: number,
  nameOf: (middle: number, index: number) => string | undefined,
) => {
  const { column, channels } = box.object;
  const travel = travelOf(box);
  const count = pieceCount(column, travel.height);
  const pitch = travel.height / count;
  const height = column.height * (pitch / column.pitch);
  // A material's runs meet on device pixels: between two of them each edge is
  // drawn part way, and a hairline shows at every join.
  const snap = (y: number) =>
    column.blend === undefined ? y : Math.round(y * box.ratio) / box.ratio;
  for (let index = 0; index < count; index += 1) {
    const name = nameOf((index + 0.5) / count, index);
    const image = name === undefined ? undefined : pictureOf(box, name);
    if (image) {
      const middle = travel.top + travel.height - (index + 0.5) * pitch;
      const y = snap(middle - height / 2);
      context.drawImage(
        image,
        channels[channel] - column.width / 2,
        y,
        column.width,
        snap(middle + height / 2) - y,
      );
    }
  }
};

/** One zone's material up the whole travel, kept where that zone stands. */
const bandOf = (box: IMeterObjectBox, zone: TZone, blend: number) => {
  const { canvas, context } = canvasOf(box);
  if (!context) {
    return undefined;
  }
  box.object.channels.forEach((_, channel) =>
    drawPieces(context, box, channel, (__, index) =>
      pieceAt(box.object.column.pieces[zone], index, channel),
    ),
  );
  const travel = travelOf(box);
  const foot = travel.top + travel.height;
  const half = Math.min(blend / 2, travel.height * 0.02);
  const mask = context.createLinearGradient(0, foot, 0, travel.top);
  const at = (fraction: number, side: number) =>
    Math.max(0, Math.min(1, fraction + (side * half) / travel.height));
  const from = ZONE_FROM[zone];
  const to = ZONE_TO[zone];
  if (from > 0) {
    mask.addColorStop(at(from, -1), 'rgba(0, 0, 0, 0)');
    mask.addColorStop(at(from, 1), 'rgba(0, 0, 0, 1)');
  } else {
    mask.addColorStop(0, 'rgba(0, 0, 0, 1)');
  }
  if (to < 1) {
    mask.addColorStop(at(to, -1), 'rgba(0, 0, 0, 1)');
    mask.addColorStop(at(to, 1), 'rgba(0, 0, 0, 0)');
  } else {
    mask.addColorStop(1, 'rgba(0, 0, 0, 1)');
  }
  context.globalCompositeOperation = 'destination-in';
  context.fillStyle = mask;
  context.fillRect(0, 0, box.boxWidth, box.boxHeight);
  return canvas;
};

const drawBands = (
  context: CanvasRenderingContext2D,
  box: IMeterObjectBox,
  blend: number,
) => {
  // Two masks that add up to one over the run between two zones, so their
  // pictures are added and the column stays solid through it.
  context.save();
  context.globalCompositeOperation = 'lighter';
  ZONES.forEach((zone) => {
    const band = bandOf(box, zone, blend);
    if (band) {
      context.drawImage(band, 0, 0, box.boxWidth, box.boxHeight);
    }
  });
  context.restore();
};

const drawTint = (
  context: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  box: IMeterObjectBox,
) => {
  const { tint } = box.object.column;
  if (!tint) {
    return;
  }
  const shape = canvasOf(box);
  shape.context?.drawImage(canvas, 0, 0, box.boxWidth, box.boxHeight);
  const travel = travelOf(box);
  const run = context.createLinearGradient(
    0,
    travel.top + travel.height,
    0,
    travel.top,
  );
  tint.stops.forEach((stop) =>
    run.addColorStop(stop.at, artColourFor(stop.colour, box.isLight)),
  );
  context.save();
  context.globalCompositeOperation = tint.mode;
  context.fillStyle = run;
  context.fillRect(0, 0, box.boxWidth, box.boxHeight);
  // The colours fell on the empty wells too: only the column keeps them.
  context.globalCompositeOperation = 'destination-in';
  context.drawImage(shape.canvas, 0, 0, box.boxWidth, box.boxHeight);
  context.restore();
};

const columnSheet = (box: IMeterObjectBox) => {
  const { canvas, context } = canvasOf(box);
  if (!context) {
    return canvas;
  }
  const { column } = box.object;
  if (column.blend !== undefined) {
    drawBands(context, box, column.blend);
  } else {
    box.object.channels.forEach((_, channel) =>
      drawPieces(context, box, channel, (middle, index) =>
        pieceAt(column.pieces[zoneAt(middle)], index, channel),
      ),
    );
  }
  drawTint(context, canvas, box);
  return canvas;
};

const glowSheet = (box: IMeterObjectBox, column: HTMLCanvasElement) => {
  const { glow } = box.object.column;
  if (!glow) {
    return undefined;
  }
  const { canvas, context } = canvasOf(box);
  if (context) {
    context.filter = `blur(${glow.blur * box.ratio}px)`;
    context.drawImage(column, 0, 0, box.boxWidth, box.boxHeight);
    context.filter = 'none';
  }
  return canvas;
};

const frontSheet = (box: IMeterObjectBox) => {
  const { canvas, context } = canvasOf(box);
  if (context) {
    if (box.object.front) {
      drawSlab(context, box, box.object.front);
    }
    drawObjectPrint(context, box);
  }
  return canvas;
};

/** One zone's material for both channels, from the floor to a piece past the top. */
const runSheet = (box: IMeterObjectBox, zone: TZone) => {
  const { column, channels } = box.object;
  const travel = travelOf(box);
  const count = pieceCount(column, travel.height);
  const pitch = travel.height / count;
  const height = travel.height + pitch;
  const { canvas, context } = canvasOf(
    box,
    column.width * channels.length,
    height,
  );
  const tall = column.height * (pitch / column.pitch);
  const snap = (y: number) =>
    column.blend === undefined ? y : Math.round(y * box.ratio) / box.ratio;
  channels.forEach((_, channel) => {
    // One more under the floor and over the top, for a piece that overlaps.
    for (let index = -1; index <= count + 1; index += 1) {
      const name = pieceAt(
        column.pieces[zone],
        index + column.pieces[zone].length,
        channel,
      );
      const image = name === undefined ? undefined : pictureOf(box, name);
      if (image) {
        const middle = height - (index + 0.5) * pitch;
        const y = snap(middle - tall / 2);
        context?.drawImage(
          image,
          channel * column.width,
          y,
          column.width,
          snap(middle + tall / 2) - y,
        );
      }
    }
  });
  return keepCanvasPicture(canvas);
};

const baseSheet = (box: IMeterObjectBox) => {
  const { canvas, context } = canvasOf(box);
  if (context) {
    drawSlab(context, box, box.object.case);
    const { rest } = box.object.column;
    if (rest !== undefined) {
      box.object.channels.forEach((_, channel) =>
        drawPieces(context, box, channel, () => rest),
      );
    }
  }
  return canvas;
};

/** The pictures the sheets are made of, by name. */
const sheetPictures = ({
  case: body,
  column,
  front,
  scale,
  letters,
  dial,
}: IMeterObject): string[] => {
  const lettering = letters?.pictures.map((letter) => letter.picture) ?? [];
  // Needles stand in place of the wells: nothing of those is waited for.
  if (dial) {
    return [
      dial.case.picture,
      dial.face.picture,
      dial.needle.picture,
      ...[dial.lit, dial.glass, dial.shade, dial.peak?.picture].filter(
        (name) => name !== undefined,
      ),
      ...lettering,
    ];
  }
  return [
    body.picture,
    ...(front ? [front.picture] : []),
    ...(column.rest === undefined ? [] : [column.rest]),
    ...ZONES.flatMap((zone) => column.pieces[zone]),
    ...scale.labels.map((label) => label.picture),
    ...lettering,
  ];
};

/** All of them decoded, or not yet. */
export const isReady = (box: IMeterObjectBox) =>
  // Every one is asked for, not only up to the first that is missing: asking
  // is what starts a picture decoding.
  sheetPictures(box.object)
    .map((name) => pictureOf(box, name) !== undefined)
    .every((ready) => ready);

/**
 * The worn meter's object, or none where a picture its sheets need did not
 * decode: they would be waited for with no meter on the bar at all, and the
 * recipe has its older art, and its form, to read by.
 */
export const drawableObject = (
  worn: IWornInstrument<IMeterRecipe> | undefined,
): IMeterObject | undefined => {
  const object = worn?.recipe.object;
  return worn &&
    object &&
    !sheetPictures(object).some((name) => isArtImageBroken(worn.pack, name))
    ? object
    : undefined;
};

/** What the sheets were drawn for: another, and they are drawn again. */
export const sheetKey = (box: IMeterObjectBox) =>
  `${box.worn.pack} ${box.boxWidth}x${box.boxHeight}@${box.ratio} ${box.isLight ? 'light' : 'dark'} ${box.letterLift ?? 0}`;

/** The sheets for this box: the ones held while nothing about it changed. */
export const meterObjectSheets = (
  box: IMeterObjectBox,
  held: IMeterObjectSheets | undefined,
): IMeterObjectSheets | undefined => {
  const key = sheetKey(box);
  // A sheet comes back empty from a loss of the GPU (`canvasLoss.ts`).
  const isEmptied = held
    ? [
        held.base,
        held.column,
        held.glow,
        held.front,
        ...(held.runs ? ZONES.map((zone) => held.runs?.[zone]) : []),
      ]
        .map((sheet) => sheet !== undefined && takeCanvasEmptied(sheet))
        .some((emptied) => emptied)
    : false;
  if (held?.key === key && !isEmptied) {
    return held;
  }
  if (!isReady(box)) {
    return undefined;
  }
  const column = keepCanvasPicture(columnSheet(box));
  const glow = glowSheet(box, column);
  const { drift, rise } = box.object.column;
  return {
    key,
    base: keepCanvasPicture(baseSheet(box)),
    column,
    glow: glow && keepCanvasPicture(glow),
    front: keepCanvasPicture(frontSheet(box)),
    runs:
      drift || rise === 'fold'
        ? {
            safe: runSheet(box, 'safe'),
            hot: runSheet(box, 'hot'),
            over: runSheet(box, 'over'),
          }
        : undefined,
  };
};
