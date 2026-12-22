/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  isRecord,
  numberIn,
  oneOf,
  readArtColour,
  readArtStops,
  readPicture,
} from './instrumentArt';
import {
  COLUMN_RISES,
  COLUMN_TINTS,
  FLOW_BLENDS,
  METER_OBJECT_WIDTH,
  type IMeterColumn,
  type IMeterDrift,
  type IMeterFlow,
  type IMeterHead,
  type IMeterLiquid,
  type IMeterMotes,
  type IMeterObject,
  type IMeterSlab,
  type IMeterSprite,
  type IMeterWings,
  type IMeterZonePictures,
} from './meterObject';
import readDial from './meterObjectReadDial';
import { readLetters, readList, readScale } from './meterObjectReadPrint';

/**
 * Reads a pack's object meter (`meterObject.ts`): numbers in bounds, names
 * from the app's own lists and pictures the pack really brings.
 */

const MAX_VARIANTS = 6;
const MAX_MOTES = 2;
const MAX_FLOWS = 2;
/** The middle of a slab repeats down the case: a sliver, thousands of times. */
const LEAST_MIDDLE = 8;

type TPictures = Record<string, string>;

const readSlab = (
  value: unknown,
  pictures: TPictures,
): IMeterSlab | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const picture = readPicture(value.picture, pictures);
  const height = numberIn(value.height, 24, 1024);
  const top = numberIn(value.top, 0, 160);
  const foot = numberIn(value.foot, 0, 160);
  return picture === undefined ||
    height === undefined ||
    top === undefined ||
    foot === undefined ||
    height - top - foot < LEAST_MIDDLE
    ? undefined
    : { picture, height, top, foot };
};

const readSprite = (
  value: unknown,
  pictures: TPictures,
): IMeterSprite | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const picture = readPicture(value.picture, pictures);
  const width = numberIn(value.width, 1, METER_OBJECT_WIDTH);
  const height = numberIn(value.height, 1, METER_OBJECT_WIDTH);
  return picture === undefined || width === undefined || height === undefined
    ? undefined
    : { picture, width, height };
};

const readPieces = (
  value: unknown,
  pictures: TPictures,
): string[] | undefined => {
  if (
    !Array.isArray(value) ||
    value.length < 1 ||
    value.length > MAX_VARIANTS
  ) {
    return undefined;
  }
  const names = value.map((name) => readPicture(name, pictures));
  return names.every((name): name is string => name !== undefined)
    ? names
    : undefined;
};

const readZones = <T>(
  value: Record<string, unknown>,
  read: (zone: unknown) => T | undefined,
): IMeterZonePictures<T> | undefined => {
  const safe = read(value.safe);
  const hot = read(value.hot);
  const over = read(value.over);
  return safe === undefined || hot === undefined || over === undefined
    ? undefined
    : { safe, hot, over };
};

const readTint = (value: unknown): IMeterColumn['tint'] => {
  if (!isRecord(value)) {
    return undefined;
  }
  const stops = readArtStops(value.stops);
  const mode = oneOf(value.mode, COLUMN_TINTS, 'multiply');
  return stops === undefined || mode === undefined
    ? undefined
    : { stops, mode };
};

const readGlow = (value: unknown): IMeterColumn['glow'] => {
  if (!isRecord(value)) {
    return undefined;
  }
  const blur = numberIn(value.blur, 1, 16);
  const strength = numberIn(value.strength, 0, 1);
  return blur === undefined || strength === undefined
    ? undefined
    : { blur, strength };
};

const readLiquid = (value: unknown): IMeterLiquid | undefined => {
  if (!isRecord(value) || !isRecord(value.surface)) {
    return undefined;
  }
  const surface = readZones(value.surface, readArtColour);
  const depth = numberIn(value.depth, 0, 8, 2.5);
  const thick = numberIn(value.thick, 0, 1, 0);
  const edge = readArtColour(value.edge);
  return surface === undefined ||
    depth === undefined ||
    thick === undefined ||
    edge === undefined
    ? undefined
    : { depth, thick, surface, edge };
};

const readFlow = (
  value: unknown,
  pictures: TPictures,
): IMeterFlow | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const picture = readPicture(value.picture, pictures);
  const height = numberIn(value.height, 8, 320);
  const speed = numberIn(value.speed, -120, 120);
  const sway = numberIn(value.sway, 0, 12, 0);
  const blend = oneOf(value.blend, FLOW_BLENDS, 'screen');
  const alpha = numberIn(value.alpha, 0, 1, 1);
  return picture === undefined ||
    height === undefined ||
    speed === undefined ||
    sway === undefined ||
    blend === undefined ||
    alpha === undefined
    ? undefined
    : { picture, height, speed, sway, blend, alpha };
};

const readDrift = (value: unknown): IMeterDrift | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const speed = numberIn(value.speed, -120, 120, 0);
  const ride = numberIn(value.ride, -4, 4, 0);
  return speed === undefined || ride === undefined
    ? undefined
    : { speed, ride };
};

const readColumn = (
  value: unknown,
  pictures: TPictures,
): IMeterColumn | undefined => {
  if (!isRecord(value) || !isRecord(value.pieces)) {
    return undefined;
  }
  const pieces = readZones(value.pieces, (zone) => readPieces(zone, pictures));
  const width = numberIn(value.width, 2, METER_OBJECT_WIDTH / 2);
  const height = numberIn(value.height, 2, 320);
  const pitch = numberIn(value.pitch, 2, 320, height);
  const rise = oneOf(value.rise, COLUMN_RISES, 'cut');
  if (
    pieces === undefined ||
    width === undefined ||
    height === undefined ||
    pitch === undefined ||
    rise === undefined
  ) {
    return undefined;
  }
  const blend = numberIn(value.blend, 0, 80);
  const rest = readPicture(value.rest, pictures);
  const tint = readTint(value.tint);
  const glow = readGlow(value.glow);
  const liquid = readLiquid(value.liquid);
  const drift = readDrift(value.drift);
  const flow = readList(value.flow, MAX_FLOWS, (one) =>
    readFlow(one, pictures),
  );
  return {
    width,
    pieces,
    height,
    pitch,
    rise,
    ...(blend === undefined ? {} : { blend }),
    ...(rest === undefined ? {} : { rest }),
    ...(tint === undefined ? {} : { tint }),
    ...(glow === undefined ? {} : { glow }),
    ...(liquid === undefined ? {} : { liquid }),
    ...(drift === undefined ? {} : { drift }),
    flow,
  };
};

const readWings = (
  value: unknown,
  pictures: TPictures,
): IMeterWings | undefined => {
  const sprite = readSprite(value, pictures);
  if (!isRecord(value) || sprite === undefined) {
    return undefined;
  }
  const x = numberIn(value.x, -48, 48, 0);
  const y = numberIn(value.y, -48, 48, 0);
  const rate = numberIn(value.rate, 0, 20, 8);
  return x === undefined || y === undefined || rate === undefined
    ? undefined
    : { ...sprite, x, y, rate };
};

const readHead = (
  value: unknown,
  pictures: TPictures,
): IMeterHead | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const zones = readZones(value, (zone) => readPicture(zone, pictures));
  const width = numberIn(value.width, 1, METER_OBJECT_WIDTH);
  const height = numberIn(value.height, 1, METER_OBJECT_WIDTH);
  const above = numberIn(value.above, 0, 1, 0.5);
  const turn = numberIn(value.turn, -60, 60, 0);
  const still = readPicture(value.still, pictures);
  const wings = readWings(value.wings, pictures);
  return zones === undefined ||
    width === undefined ||
    height === undefined ||
    above === undefined ||
    turn === undefined
    ? undefined
    : {
        ...zones,
        width,
        height,
        above,
        turn,
        isUnder: value.isUnder === true,
        isLoose: value.isLoose === true,
        // A motion out of its bounds is left out: the head still rides.
        swing: numberIn(value.swing, 0, 90, 0) ?? 0,
        pivot: numberIn(value.pivot, 0, 1, 0.5) ?? 0.5,
        spin: numberIn(value.spin, -360, 360, 0) ?? 0,
        bob: numberIn(value.bob, 0, 8, 0) ?? 0,
        ...(still === undefined ? {} : { still }),
        ...(wings === undefined ? {} : { wings }),
      };
};

const readMotes = (
  value: unknown,
  pictures: TPictures,
): IMeterMotes | undefined => {
  const sprite = readSprite(value, pictures);
  if (!isRecord(value) || sprite === undefined) {
    return undefined;
  }
  const from = oneOf(
    value.from,
    ['column', 'head', 'above'] as const,
    'column',
  );
  const count = numberIn(value.count, 1, 12);
  const speed = numberIn(value.speed, -80, 80);
  const sway = numberIn(value.sway, 0, 20, 2);
  const reach = numberIn(value.reach, 4, 80, 24);
  return from === undefined ||
    count === undefined ||
    speed === undefined ||
    sway === undefined ||
    reach === undefined
    ? undefined
    : { ...sprite, from, count: Math.round(count), speed, sway, reach };
};

/** One place across the box for each channel. */
const readAcross = (value: unknown): (number | undefined)[] =>
  Array.isArray(value)
    ? value.map((x) => numberIn(x, 0, METER_OBJECT_WIDTH))
    : [];

/**
 * A meter recipe's `object`, or none. What a reading cannot be read without
 * (the case, the column, the peak, the lamp and the scale) refuses the whole;
 * the rest is dressing, left out where it cannot be read.
 */
const readMeterObject = (
  value: unknown,
  pictures: TPictures,
): IMeterObject | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const top = numberIn(value.top, 0, 80);
  const foot = numberIn(value.foot, 0, 80);
  const [left, right] = readAcross(value.channels);
  const body = readSlab(value.case, pictures);
  const column = readColumn(value.column, pictures);
  const peak = readSprite(value.peak, pictures);
  const lamp = readSprite(value.lamp, pictures);
  const lampPlace = isRecord(value.lamp) ? value.lamp : {};
  const lampY = numberIn(lampPlace.y, 0, 80);
  const [lampLeft, lampRight] = readAcross(lampPlace.x);
  const scale = readScale(value.scale, pictures);
  const name = readArtColour(value.name);
  if (
    top === undefined ||
    foot === undefined ||
    left === undefined ||
    right === undefined ||
    !body ||
    !column ||
    !peak ||
    !lamp ||
    lampY === undefined ||
    !scale ||
    name === undefined
  ) {
    return undefined;
  }
  const front = readSlab(value.front, pictures);
  const head = readHead(value.head, pictures);
  const letters = readLetters(value.letters, pictures);
  const dial = readDial(value.dial, pictures, readSlab);
  const motes = readList(value.motes, MAX_MOTES, (one) =>
    readMotes(one, pictures),
  );
  const mark = readSprite(value.pointer, pictures);
  const [markLeft, markRight] = readAcross(
    isRecord(value.pointer) ? value.pointer.x : undefined,
  );
  return {
    top,
    foot,
    channels: [left, right],
    case: body,
    column,
    peak,
    lamp: { ...lamp, y: lampY, x: [lampLeft ?? left, lampRight ?? right] },
    scale,
    name,
    motes,
    ...(front === undefined ? {} : { front }),
    ...(head === undefined ? {} : { head }),
    ...(letters === undefined ? {} : { letters }),
    ...(dial === undefined ? {} : { dial }),
    ...(mark === undefined || markLeft === undefined || markRight === undefined
      ? {}
      : { pointer: { ...mark, x: [markLeft, markRight] } }),
  };
};

export default readMeterObject;
