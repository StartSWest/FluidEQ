/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  MAX_SCALE_LABELS,
  isRecord,
  numberIn,
  oneOf,
  readArtColour,
  readPicture,
  type TArtColour,
} from './instrumentArt';

/**
 * THE OUTPUT METER DRAWN A PACK'S OWN WAY (`instrumentArt.ts`). The meter
 * keeps its box, its two channels where they stand and its readings: the
 * art says what the channels look like.
 *
 *   - `plate`: a face behind the pair and their scale, in the pack's colour
 *     and, if it brings one, its picture tiled over it.
 *   - `well`: each channel's slot, its width and how round.
 *   - `level`: how the reading rises in it. `bar` is a column filled with
 *     the zones' inks or the pack's picture tiled up it, under a cap line;
 *     `ladder` a stack of shaped segments, lit by zone; `tube` a
 *     thermometer's column and bulb; `dial` a needle swinging over the
 *     pack's own printed face, one dial for each channel, one over the
 *     other.
 *   - `scale`: the dB marks as the meter places them, each a picture of the
 *     pack's lettering (an app cannot use a pack's typeface), cut as a
 *     stencil in the scale's ink, with major and minor ticks.
 *   - `peak`: the held peak, a line across the channel or a diamond.
 *   - `lamp`: the clip lamp over each channel.
 *
 * Zones stay the app's (`outputLevel.ts`): hot at -12 dB, over at -3,
 * clipping on a railed sample. The pack only colours them.
 */

export const METER_LEVELS = ['bar', 'ladder', 'tube', 'dial'] as const;
export type TMeterLevel = (typeof METER_LEVELS)[number];
export const SEGMENT_SHAPES = [
  'rect',
  'pill',
  'hex',
  'shard',
  'chevron',
] as const;
export type TSegmentShape = (typeof SEGMENT_SHAPES)[number];

export interface IMeterPlate {
  fill: TArtColour;
  edge?: TArtColour;
  /** A picture laid over the fill, tiled at its own size. */
  picture?: string;
  /** Its picture's tile, in CSS pixels. */
  tile: number;
  radius: number;
}

export interface IMeterWell {
  fill: TArtColour;
  edge?: TArtColour;
  edgeWidth: number;
  /** The slot's width in CSS pixels; the channels stay centred where they stand. */
  width: number;
  /** `pill`: rounded by half its width. */
  round: 'square' | 'pill';
}

export interface IMeterZoneInks {
  safe: TArtColour;
  hot: TArtColour;
  over: TArtColour;
  unlit: TArtColour;
}

export interface IMeterBarLevel {
  kind: 'bar';
  /** A picture tiled up the column in place of the zones' inks. */
  texture?: string;
  tile: number;
  /** The line along the column's top. */
  cap?: TArtColour;
}

export interface IMeterLadderLevel {
  kind: 'ladder';
  /** Segments in the channel's full height. */
  segments: number;
  /** The gap between two segments, in CSS pixels. */
  gap: number;
  shape: TSegmentShape;
  /** A lit segment's top share lifted towards white, 0 to 0.6. */
  sheen: number;
}

export interface IMeterTubeLevel {
  kind: 'tube';
}

export interface IMeterDialLevel {
  kind: 'dial';
  /** The face, printed scale and all, drawn whole in each dial's box. */
  face: string;
  /** The face's width over its height. */
  aspect: number;
  /** The needle's angles at the floor and at full scale, in degrees, 0 to the right, clockwise. */
  from: number;
  to: number;
  /** The needle's pivot, as shares of the face. */
  pivotX: number;
  pivotY: number;
  /** How long the needle is, as a share of the face's width. */
  reach: number;
  needle: TArtColour;
  needleWidth: number;
  /** Where each dial's clip lamp stands, as shares of the face. */
  lampX: number;
  lampY: number;
}

export type TMeterArtLevel =
  IMeterBarLevel | IMeterLadderLevel | IMeterTubeLevel | IMeterDialLevel;

export interface IMeterScaleLabel {
  db: number;
  picture: string;
  /** The picture's width over its height. */
  aspect: number;
}

export interface IMeterScale {
  labels: IMeterScaleLabel[];
  /** A label's height, in CSS pixels. */
  size: number;
  ink: TArtColour;
  /** The ceiling's own ink, for the label at 0 dB. */
  zero: TArtColour;
  ticks: TArtColour;
  /** Which side the labels are on; ticks are on both. */
  side: 'left' | 'right';
  /** The channel letters, pictures of the same lettering; unset, the app's. */
  letters?: [IMeterScaleLabel, IMeterScaleLabel];
}

export interface IMeterPeak {
  colour: TArtColour;
  shape: 'line' | 'diamond';
}

export interface IMeterLamp {
  on: TArtColour;
  off: TArtColour;
  shape: 'round' | 'square';
}

export interface IMeterArt {
  plate?: IMeterPlate;
  well: IMeterWell;
  level: TMeterArtLevel;
  zones: IMeterZoneInks;
  scale?: IMeterScale;
  peak: IMeterPeak;
  lamp: IMeterLamp;
}

const readPlate = (
  value: unknown,
  pictures: Record<string, string>,
): IMeterPlate | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const fill = readArtColour(value.fill);
  const edge = value.edge === undefined ? undefined : readArtColour(value.edge);
  const picture =
    value.picture === undefined
      ? undefined
      : readPicture(value.picture, pictures);
  const tile = numberIn(value.tile, 8, 512, 64);
  const radius = numberIn(value.radius, 0, 24, 6);
  if (fill === undefined || tile === undefined || radius === undefined) {
    return undefined;
  }
  return {
    fill,
    ...(edge === undefined ? {} : { edge }),
    ...(picture === undefined ? {} : { picture }),
    tile,
    radius,
  };
};

const readWell = (value: unknown): IMeterWell | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const fill = readArtColour(value.fill);
  const edge = value.edge === undefined ? undefined : readArtColour(value.edge);
  const edgeWidth = numberIn(value.edgeWidth, 0, 3, 1);
  // From a hairline gold bar to the widest slot the box holds two of.
  const width = numberIn(value.width, 4, 24, 18);
  const round = oneOf(value.round, ['square', 'pill'] as const, 'square');
  if (
    fill === undefined ||
    edgeWidth === undefined ||
    width === undefined ||
    round === undefined
  ) {
    return undefined;
  }
  return {
    fill,
    ...(edge === undefined ? {} : { edge }),
    edgeWidth,
    width,
    round,
  };
};

const readZones = (value: unknown): IMeterZoneInks | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const safe = readArtColour(value.safe);
  const hot = readArtColour(value.hot);
  const over = readArtColour(value.over);
  const unlit = readArtColour(value.unlit);
  return safe && hot && over && unlit ? { safe, hot, over, unlit } : undefined;
};

const readLevel = (
  value: unknown,
  pictures: Record<string, string>,
): TMeterArtLevel | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const kind = oneOf(value.kind, METER_LEVELS);
  if (kind === 'bar') {
    const texture =
      value.texture === undefined
        ? undefined
        : readPicture(value.texture, pictures);
    const tile = numberIn(value.tile, 2, 256, 20);
    const cap = value.cap === undefined ? undefined : readArtColour(value.cap);
    return tile === undefined
      ? undefined
      : {
          kind,
          ...(texture === undefined ? {} : { texture }),
          tile,
          ...(cap === undefined ? {} : { cap }),
        };
  }
  if (kind === 'ladder') {
    const segments = numberIn(value.segments, 6, 48);
    const gap = numberIn(value.gap, 0.5, 6, 1.5);
    const shape = oneOf(value.shape, SEGMENT_SHAPES, 'rect');
    const sheen = numberIn(value.sheen, 0, 0.6, 0);
    return segments === undefined ||
      !Number.isInteger(segments) ||
      gap === undefined ||
      shape === undefined ||
      sheen === undefined
      ? undefined
      : { kind, segments, gap, shape, sheen };
  }
  if (kind === 'tube') {
    return { kind };
  }
  if (kind === 'dial') {
    const face = readPicture(value.face, pictures);
    const needle = readArtColour(value.needle);
    const aspect = numberIn(value.aspect, 0.5, 4);
    const from = numberIn(value.from, -360, 360);
    const to = numberIn(value.to, -360, 360);
    const pivotX = numberIn(value.pivotX, 0, 1);
    const pivotY = numberIn(value.pivotY, 0, 1.5);
    const reach = numberIn(value.reach, 0.05, 1);
    const needleWidth = numberIn(value.needleWidth, 0.5, 4, 1);
    const lampX = numberIn(value.lampX, 0, 1);
    const lampY = numberIn(value.lampY, 0, 1);
    if (
      face === undefined ||
      needle === undefined ||
      aspect === undefined ||
      from === undefined ||
      to === undefined ||
      pivotX === undefined ||
      pivotY === undefined ||
      reach === undefined ||
      needleWidth === undefined ||
      lampX === undefined ||
      lampY === undefined
    ) {
      return undefined;
    }
    return {
      kind,
      face,
      needle,
      aspect,
      from,
      to,
      pivotX,
      pivotY,
      reach,
      needleWidth,
      lampX,
      lampY,
    };
  }
  return undefined;
};

const readLabel = (
  value: unknown,
  pictures: Record<string, string>,
): IMeterScaleLabel | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const db = numberIn(value.db, -60, 0, 0);
  const picture = readPicture(value.picture, pictures);
  const aspect = numberIn(value.aspect, 0.2, 8);
  return db === undefined || picture === undefined || aspect === undefined
    ? undefined
    : { db, picture, aspect };
};

const readScale = (
  value: unknown,
  pictures: Record<string, string>,
): IMeterScale | undefined => {
  if (!isRecord(value) || !Array.isArray(value.labels)) {
    return undefined;
  }
  const labels = value.labels
    .slice(0, MAX_SCALE_LABELS)
    .map((label) => readLabel(label, pictures))
    .filter((label): label is IMeterScaleLabel => label !== undefined);
  const size = numberIn(value.size, 5, 16, 8);
  const ink = readArtColour(value.ink);
  const zero = value.zero === undefined ? ink : readArtColour(value.zero);
  const ticks = value.ticks === undefined ? ink : readArtColour(value.ticks);
  const side = oneOf(value.side, ['left', 'right'] as const, 'left');
  if (
    labels.length === 0 ||
    size === undefined ||
    ink === undefined ||
    zero === undefined ||
    ticks === undefined ||
    side === undefined
  ) {
    return undefined;
  }
  // The letters come as a pair or not at all: one of a pair would print a
  // channel in the pack's lettering and the other in the app's.
  const letters = Array.isArray(value.letters)
    ? value.letters.map((letter) => readLabel(letter, pictures))
    : [];
  const [left, right] = letters;
  return {
    labels,
    size,
    ink,
    zero,
    ticks,
    side,
    ...(letters.length === 2 && left && right
      ? { letters: [left, right] as [IMeterScaleLabel, IMeterScaleLabel] }
      : {}),
  };
};

/**
 * A meter pack's `art`, or none: the meter then draws the recipe's form in
 * its inks. Its wells, level, zones, peak and lamp are the drawing; a plate
 * or a scale that cannot be read is left out and the rest drawn.
 */
export const readMeterArt = (
  value: unknown,
  pictures: Record<string, string>,
): IMeterArt | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const well = readWell(value.well);
  const level = readLevel(value.level, pictures);
  const zones = readZones(value.zones);
  const peakColour = isRecord(value.peak)
    ? readArtColour(value.peak.colour)
    : undefined;
  const peakShape = isRecord(value.peak)
    ? oneOf(value.peak.shape, ['line', 'diamond'] as const, 'line')
    : undefined;
  const lampOn = isRecord(value.lamp)
    ? readArtColour(value.lamp.on)
    : undefined;
  const lampOff = isRecord(value.lamp)
    ? readArtColour(value.lamp.off)
    : undefined;
  const lampShape = isRecord(value.lamp)
    ? oneOf(value.lamp.shape, ['round', 'square'] as const, 'round')
    : undefined;
  if (
    !well ||
    !level ||
    !zones ||
    peakColour === undefined ||
    peakShape === undefined ||
    lampOn === undefined ||
    lampOff === undefined ||
    lampShape === undefined
  ) {
    return undefined;
  }
  const plate =
    value.plate === undefined ? undefined : readPlate(value.plate, pictures);
  const scale =
    value.scale === undefined ? undefined : readScale(value.scale, pictures);
  return {
    ...(plate === undefined ? {} : { plate }),
    well,
    level,
    zones,
    ...(scale === undefined ? {} : { scale }),
    peak: { colour: peakColour, shape: peakShape },
    lamp: { on: lampOn, off: lampOff, shape: lampShape },
  };
};
