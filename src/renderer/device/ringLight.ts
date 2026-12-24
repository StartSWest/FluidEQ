/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TDeviceReading } from './devicePiece';

/**
 * WHAT LIGHTS A RING (Ivan, 2026-12-24, asked about the filters' main dials:
 * "si a todo"). The column's preamp has one reading that is the light itself.
 * A filter's dial is lit by what that filter does, and its page gives that as
 * it draws it: a row of the last seconds, the sound at 241 pitches, the bands
 * before and after. So a theme says which reading, and what is taken of it.
 */

/** Of a row along a scale of pitch, only what stands by a hand's value, in Hz. */
interface IRingNear {
  hand: string;
  /** The pitches at the row's two ends. */
  low: number;
  high: number;
  /** How far under and over the hand's value it hears, in octaves. */
  below: number;
  above: number;
}

export interface IRingLight {
  /** By name; of several, the loudest, or their mean. */
  of: readonly string[];
  /** Of a row: its loudest, its mean, or its newest. */
  take: 'most' | 'mean' | 'last';
  /** A reading taken off it, value by value: what the stage has added. */
  less?: string;
  near?: IRingNear;
  /** A cut lights it as a lift of the same size does. */
  isSize: boolean;
  /** Half the way to a new value, in ms; 0 for a reading that is eased already. */
  easeMs: number;
}

/** Half the way in more than this, and the light is late for the music. */
const SLOWEST_EASE_MS = 400;
/** Past the ten octaves there are, "all that stands under it" is said so. */
const MOST_OCTAVES = 12;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const readNear = (value: unknown): IRingNear | undefined => {
  if (!isRecord(value) || typeof value.hand !== 'string') {
    return undefined;
  }
  const { hand, low, high, below, above } = value;
  if (
    !isNumber(low) ||
    !isNumber(high) ||
    !isNumber(below) ||
    !isNumber(above) ||
    low <= 0 ||
    high <= low
  ) {
    return undefined;
  }
  const octaves = (asked: number) => Math.min(MOST_OCTAVES, Math.max(0, asked));
  return { hand, low, high, below: octaves(below), above: octaves(above) };
};

/**
 * What a theme's code asked for: a reading's name alone, or what is taken of
 * it. Nothing at all when any of it is not understood, because half of a law
 * lights the ring with something that is not true.
 */
export const readRingLight = (value: unknown): IRingLight | undefined => {
  if (typeof value === 'string') {
    return { of: [value], take: 'most', isSize: false, easeMs: 0 };
  }
  if (!isRecord(value)) {
    return undefined;
  }
  const named: unknown[] = Array.isArray(value.reading)
    ? value.reading
    : [value.reading];
  const of = named.filter((name) => typeof name === 'string');
  const { take = 'most', less, ease = 0 } = value;
  const near = readNear(value.near);
  if (
    of.length === 0 ||
    of.length < named.length ||
    (take !== 'most' && take !== 'mean' && take !== 'last') ||
    (less !== undefined && typeof less !== 'string') ||
    (value.near !== undefined && !near) ||
    !isNumber(ease)
  ) {
    return undefined;
  }
  return {
    of,
    take,
    ...(less === undefined ? {} : { less }),
    ...(near ? { near } : {}),
    isSize: value.isSize === true,
    easeMs: Math.min(SLOWEST_EASE_MS, Math.max(0, ease)),
  };
};

/** The first and the last place of a row that a hand's value has in reach. */
const reachOf = (
  length: number,
  { low, high, below, above }: IRingNear,
  hz: number,
): readonly [number, number] => {
  const at = (pitch: number) =>
    (Math.log(pitch / low) / Math.log(high / low)) * (length - 1);
  return [
    Math.max(0, Math.ceil(at(hz * 2 ** -below))),
    Math.min(length - 1, Math.floor(at(hz * 2 ** above))),
  ];
};

/** The loudest and the mean of what was heard; NaN of nothing. */
const createTally = () => {
  let most = NaN;
  let sum = 0;
  let count = 0;
  return {
    add: (value: number) => {
      if (Number.isFinite(value)) {
        most = count === 0 ? value : Math.max(most, value);
        sum += value;
        count += 1;
      }
    },
    said: (take: IRingLight['take']) =>
      take === 'mean' && count > 0 ? sum / count : most,
  };
};

/**
 * What the light says now, in the reading's own measure: NaN when there is
 * nothing to say, which is dark.
 */
export const heardOf = (
  { of, take, less, near, isSize }: IRingLight,
  readings: Readonly<Record<string, TDeviceReading>>,
  valueOf: (hand: string) => unknown,
): number => {
  const off = less === undefined ? undefined : readings[less];
  // One of the two missing is a page that has not been told yet: what is
  // there is not the difference.
  if (less !== undefined && off === undefined) {
    return NaN;
  }
  const sized = (value: number) => (isSize ? Math.abs(value) : value);

  const one = (reading: TDeviceReading | undefined): number => {
    if (typeof reading === 'number') {
      return sized(typeof off === 'number' ? reading - off : reading);
    }
    if (!(reading instanceof Float32Array) || reading.length === 0) {
      return NaN;
    }
    const taken = off instanceof Float32Array ? off : undefined;
    const said = (index: number) =>
      sized(taken ? reading[index] - taken[index] : reading[index]);
    if (take === 'last') {
      return said(reading.length - 1);
    }
    let from = 0;
    let to = reading.length - 1;
    if (near) {
      const hz = valueOf(near.hand);
      if (!isNumber(hz) || hz <= 0) {
        return NaN;
      }
      [from, to] = reachOf(reading.length, near, hz);
    }
    const tally = createTally();
    for (let index = from; index <= to; index += 1) {
      tally.add(said(index));
    }
    return tally.said(take);
  };

  const tally = createTally();
  of.forEach((name) => tally.add(one(readings[name])));
  return tally.said(take);
};
