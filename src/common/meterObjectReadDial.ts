/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  isRecord,
  numberIn,
  readArtColour,
  readPicture,
} from './instrumentArt';
import {
  METER_OBJECT_WIDTH,
  type IMeterDial,
  type IMeterDialMark,
  type IMeterNeedle,
  type IMeterSlab,
  type IMeterSprite,
} from './meterObject';
import { readList } from './meterObjectReadPrint';

/** Reads an object meter's needles (`IMeterDial`). */

const MAX_FACE_HEIGHT = 240;
const MAX_NEEDLE_HEIGHT = 240;
const MAX_MARKS = 12;

type TPictures = Record<string, string>;

const readTall = (
  value: unknown,
  pictures: TPictures,
  tallest: number,
): IMeterSprite | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const picture = readPicture(value.picture, pictures);
  const width = numberIn(value.width, 1, METER_OBJECT_WIDTH);
  const height = numberIn(value.height, 1, tallest);
  return picture === undefined || width === undefined || height === undefined
    ? undefined
    : { picture, width, height };
};

const readNeedle = (
  value: unknown,
  pictures: TPictures,
): IMeterNeedle | undefined => {
  const sprite = readTall(value, pictures, MAX_NEEDLE_HEIGHT);
  // Past the picture's own foot: a needle that turns under the face's edge.
  const pivot = isRecord(value) ? numberIn(value.pivot, 0, 4, 1) : undefined;
  return sprite === undefined || pivot === undefined
    ? undefined
    : { ...sprite, pivot };
};

const readPoint = (value: unknown, { width, height }: IMeterSprite) => {
  if (!isRecord(value)) {
    return undefined;
  }
  const x = numberIn(value.x, 0, width);
  const y = numberIn(value.y, 0, height * 1.5);
  return x === undefined || y === undefined ? undefined : { x, y };
};

/** The marks, or none unless every one is read and each stands over the last. */
const readMarks = (value: unknown): IMeterDialMark[] | undefined => {
  const marks = readList(value, MAX_MARKS, (one) => {
    const db = isRecord(one) ? numberIn(one.db, -60, 0) : undefined;
    const turn = isRecord(one) ? numberIn(one.turn, -360, 360) : undefined;
    return db === undefined || turn === undefined ? undefined : { db, turn };
  });
  const isWhole = Array.isArray(value) && value.length === marks.length;
  const rises = marks.every(
    (mark, index) => index === 0 || mark.db > marks[index - 1].db,
  );
  return isWhole && rises && marks.length > 1 ? marks : undefined;
};

/** The needles, or none: the object's column is then what is drawn. */
const readDial = (
  value: unknown,
  pictures: TPictures,
  readSlab: (slab: unknown, from: TPictures) => IMeterSlab | undefined,
): IMeterDial | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const body = readSlab(value.case, pictures);
  const face = readTall(value.face, pictures, MAX_FACE_HEIGHT);
  const needle = readNeedle(value.needle, pictures);
  const marks = readMarks(value.marks);
  if (!body || !face || !needle || !marks) {
    return undefined;
  }
  const pivot = readPoint(value.pivot, face);
  const lamp = readPoint(value.lamp, face);
  const letter = readPoint(value.letter, face);
  const ink = isRecord(value.letter)
    ? readArtColour(value.letter.ink)
    : undefined;
  if (!pivot || !lamp || !letter || ink === undefined) {
    return undefined;
  }
  const lit = readPicture(value.lit, pictures);
  const glass = readPicture(value.glass, pictures);
  const shade = readPicture(value.shade, pictures);
  const peak = readNeedle(value.peak, pictures);
  return {
    case: body,
    face,
    needle,
    marks,
    pivot,
    lamp,
    letter: { ...letter, ink },
    ...(lit === undefined ? {} : { lit }),
    ...(glass === undefined ? {} : { glass }),
    ...(shade === undefined ? {} : { shade }),
    ...(peak === undefined ? {} : { peak }),
  };
};

export default readDial;
