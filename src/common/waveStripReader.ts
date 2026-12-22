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
  readPicture,
} from './instrumentArt';
import {
  STRIP_ANCHORS,
  STRIP_CURVES,
  type IStripBand,
  type IStripBars,
  type IStripCurve,
  type IStripLine,
  type IStripPlate,
  type IStripReading,
  type IWaveStrip,
  type TStripFigure,
  type TStripLayer,
  type TStripPicture,
} from './waveStrip';

/**
 * READS A STRIP (`waveStrip.ts`): every number in its bounds, every picture
 * one the pack brings. The server reads a pack by the same rules before it
 * signs it.
 */

const MAX_STRIP_LAYERS = 12;
/** What repeats between a plate's ends: a sliver, by the million. */
const LEAST_BETWEEN = 2;

type TPictures = Record<string, string>;

const readStripPicture = (
  value: unknown,
  pictures: TPictures,
): TStripPicture | undefined => {
  const single = readPicture(value, pictures);
  if (single !== undefined) {
    return single;
  }
  if (!isRecord(value)) {
    return undefined;
  }
  const dark = readPicture(value.dark, pictures);
  const light = readPicture(value.light, pictures);
  return dark !== undefined && light !== undefined
    ? { dark, light }
    : undefined;
};

const flag = (value: unknown) => value === true;

/**
 * The numbers of a part, each in its bounds or at its default; none when one
 * of them is out of bounds, since a piece drawn with a guessed size is drawn
 * wrong.
 */
const readNumbers = <TKey extends string>(
  value: Record<string, unknown>,
  bounds: Record<TKey, readonly [min: number, max: number, fallback: number]>,
): Record<TKey, number> | undefined => {
  const read = {} as Record<TKey, number>;
  const keys = Object.keys(bounds) as TKey[];
  const isWhole = keys.every((key) => {
    const [min, max, fallback] = bounds[key];
    const number = numberIn(value[key], min, max, fallback);
    if (number === undefined) {
      return false;
    }
    read[key] = number;
    return true;
  });
  return isWhole ? read : undefined;
};

const FLAT: IStripCurve = {
  form: 'flat',
  y: 0,
  reach: 0,
  length: 40,
  sag: 0,
  drift: 0,
  start: 0,
};

const readCurve = (value: unknown): IStripCurve | undefined => {
  if (value === undefined) {
    return FLAT;
  }
  if (!isRecord(value)) {
    return undefined;
  }
  const form = oneOf(value.form, STRIP_CURVES, 'flat');
  const numbers = readNumbers(value, {
    y: [-40, 80, 0],
    reach: [-60, 60, 0],
    length: [2, 600, 40],
    sag: [-40, 40, 0],
    drift: [-200, 200, 0],
    start: [0, 1, 0],
  });
  return form === undefined || numbers === undefined
    ? undefined
    : { form, ...numbers };
};

const readBars = (
  value: Record<string, unknown>,
  pictures: TPictures,
): IStripBars | undefined => {
  const picture = readStripPicture(value.picture, pictures);
  const anchor = oneOf(value.anchor, STRIP_ANCHORS, 'foot');
  const numbers = readNumbers(value, {
    frames: [1, 32, 1],
    group: [1, 32, 1],
    pitch: [1.5, 60, 6],
    width: [0.5, 60, 4],
    inset: [0, 60, 0],
    y: [-10, 90, 28],
    least: [0, 40, 1],
    reach: [0, 80, 26],
    cap: [0, 20, 0],
    segment: [0, 20, 0],
    alpha: [0, 1, 1],
  });
  return picture === undefined ||
    anchor === undefined ||
    !numbers ||
    !Number.isInteger(numbers.frames) ||
    !Number.isInteger(numbers.group)
    ? undefined
    : {
        kind: 'bars',
        picture,
        anchor,
        ...numbers,
        isMark: flag(value.isMark),
        adds: flag(value.adds),
      };
};

const readBand = (
  value: Record<string, unknown>,
  pictures: TPictures,
): IStripBand | undefined => {
  const picture = readStripPicture(value.picture, pictures);
  const top = readCurve(value.top);
  const foot = readCurve(value.foot);
  const how = oneOf(value.how, ['stretch', 'still'] as const, 'stretch');
  const numbers = readNumbers(value, {
    tile: [2, 1200, 120],
    inset: [0, 60, 0],
    alpha: [0, 1, 1],
  });
  return picture === undefined || !top || !foot || how === undefined || !numbers
    ? undefined
    : {
        kind: 'band',
        picture,
        top,
        foot,
        how,
        ...numbers,
        adds: flag(value.adds),
      };
};

const readPlate = (
  value: Record<string, unknown>,
  pictures: TPictures,
): IStripPlate | undefined => {
  const picture = readStripPicture(value.picture, pictures);
  const numbers = readNumbers(value, {
    y: [-40, 80, 0],
    height: [0.5, 80, 28],
    width: [1, 1200, 120],
    left: [0, 200, 0],
    right: [0, 200, 0],
    inset: [0, 60, 0],
    alpha: [0, 1, 1],
  });
  return picture === undefined ||
    !numbers ||
    numbers.width - numbers.left - numbers.right < LEAST_BETWEEN
    ? undefined
    : {
        kind: 'plate',
        picture,
        ...numbers,
        repeats: flag(value.repeats),
        adds: flag(value.adds),
      };
};

/** A line's dash and its gap: absent is a whole line, unreadable refuses the line. */
const readDash = (value: unknown): [number, number] | false | undefined => {
  if (value === undefined) {
    return undefined;
  }
  if (!Array.isArray(value) || value.length !== 2) {
    return false;
  }
  const drawn = numberIn(value[0], 0.1, 60);
  const gap = numberIn(value[1], 0.1, 60);
  return drawn === undefined || gap === undefined ? false : [drawn, gap];
};

const readLine = (value: Record<string, unknown>): IStripLine | undefined => {
  const on = readCurve(value.on);
  const colour = readArtColour(value.colour);
  const dash = readDash(value.dash);
  const numbers = readNumbers(value, {
    width: [0.1, 30, 1],
    inset: [0, 60, 0],
    alpha: [0, 1, 1],
  });
  return !on || colour === undefined || dash === false || !numbers
    ? undefined
    : {
        kind: 'line',
        on,
        colour,
        ...numbers,
        ...(dash === undefined ? {} : { dash }),
        adds: flag(value.adds),
      };
};

type TLayerReader = (
  value: Record<string, unknown>,
  pictures: TPictures,
) => TStripFigure | undefined;

const LAYER_READERS: ReadonlyMap<string, TLayerReader> = new Map<
  string,
  TLayerReader
>([
  ['bars', readBars],
  ['band', readBand],
  ['plate', readPlate],
  ['line', readLine],
]);

const readLayer = (
  value: unknown,
  pictures: TPictures,
): TStripLayer | undefined => {
  if (!isRecord(value) || typeof value.kind !== 'string') {
    return undefined;
  }
  const figure = LAYER_READERS.get(value.kind)?.(value, pictures);
  const reads = oneOf(value.reads, ['now', 'peak'] as const, 'now');
  return figure === undefined || reads === undefined
    ? undefined
    : { ...figure, reads };
};

const readReading = (value: unknown): IStripReading | undefined => {
  const given = value === undefined ? {} : value;
  if (!isRecord(given)) {
    return undefined;
  }
  const from = oneOf(
    given.from,
    ['spectrum', 'wave', 'song'] as const,
    'spectrum',
  );
  const numbers = readNumbers(given, {
    rise: [5, 200, 24],
    fall: [20, 1000, 170],
    detail: [4, 64, 32],
    taper: [0, 120, 0],
    inset: [0, 60, 0],
    seconds: [1, 20, 6],
  });
  return from === undefined || numbers === undefined
    ? undefined
    : { from, ...numbers, detail: Math.round(numbers.detail) };
};

/** A wave recipe's `strip`, or none: the wave then draws its `art` or its form. */
const readWaveStrip = (
  value: unknown,
  pictures: TPictures,
): IWaveStrip | undefined => {
  if (!isRecord(value) || !Array.isArray(value.layers)) {
    return undefined;
  }
  const height = numberIn(value.height, 12, 80, 28);
  const reading = readReading(value.reading);
  const layers = value.layers
    .slice(0, MAX_STRIP_LAYERS)
    .map((layer) => readLayer(layer, pictures))
    .filter((layer): layer is TStripLayer => layer !== undefined);
  return height === undefined || reading === undefined || layers.length === 0
    ? undefined
    : { height, reading, layers };
};

export default readWaveStrip;
