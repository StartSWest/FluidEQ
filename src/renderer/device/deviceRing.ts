/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TDeviceReading } from './devicePiece';

/**
 * A RING OF LIGHT ROUND A KNOB (Ivan, 2026-12-24: "me gustan esos dancing en
 * los mismos knobs, tipo lo que hacen las DAC de sonido ... que el meter se
 * pone circular en el mismo knob con glow"): a theme's hand that turns may ask
 * for one, and say which of its page's readings lights it. It is the theme's
 * code that asks, so what it says is read here before anything is drawn.
 */

export const RING_MANNERS = [
  'tube',
  'pixel',
  'dot',
  'bar',
  'chevron',
  'stitch',
  'diamond',
  'hair',
  'hex',
  'leaf',
] as const;

/** What one light of a ring looks like; `tube` is one light all the way round. */
export type TRingManner = (typeof RING_MANNERS)[number];

export interface IRingLook {
  manner: TRingManner;
  /** Quiet to loud: each colour, and the share of the way it stands at. */
  colours: readonly { at: number; colour: string }[];
  /** Each light has one of the colours, in turn, and not a blend of them. */
  isCycled: boolean;
  /** How many lights. A tube has none to count. */
  count: number;
  /** The heart of what is lit; unset, its own colour lifted towards white. */
  core?: string;
  /** The mark that holds the loudest. */
  held: string;
  /** The size of a light, and how strong its glow is, against its manner's own. */
  size: number;
  glow: number;
  /** Its middle line, in half boxes of the hand: the app's knob reaches 1.24. */
  radius: number;
}

export interface IDeviceRing {
  /** The reading that lights it, and the one its mark holds. */
  of: string;
  held?: string;
  /** What the reading says at the way's two ends. */
  from: number;
  to: number;
  look: IRingLook;
}

const COUNTS: Record<TRingManner, number> = {
  tube: 0,
  pixel: 38,
  dot: 31,
  bar: 41,
  chevron: 37,
  stitch: 25,
  diamond: 29,
  hair: 61,
  hex: 25,
  leaf: 27,
};

const COLOUR = /^#[0-9a-f]{6}$/i;
const MOST_COLOURS = 8;
/** Fewer do not read as a ring; more are a tube that costs a picture each. */
const FEWEST_LIGHTS = 9;
const MOST_LIGHTS = 72;
/**
 * Past the app's own knob, which reaches 1.24 of the hand's half box, and
 * under the scale a theme draws round it from 1.3 on.
 */
const RING_RADIUS = 1.235;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isManner = (value: unknown): value is TRingManner =>
  RING_MANNERS.some((manner) => manner === value);

const within = (value: unknown, least: number, most: number, unset: number) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(most, Math.max(least, value))
    : unset;

const colourOf = (value: unknown): string | undefined =>
  typeof value === 'string' && COLOUR.test(value) ? value : undefined;

const coloursOf = (value: unknown): IRingLook['colours'] =>
  (Array.isArray(value) ? value : [])
    .slice(0, MOST_COLOURS)
    .flatMap((stop: unknown) => {
      const [at, named]: unknown[] = Array.isArray(stop) ? stop : [];
      const colour = colourOf(named);
      return colour === undefined ? [] : [{ at: within(at, 0, 1, 0), colour }];
    })
    .sort((a, b) => a.at - b.at);

const readRingLook = (value: unknown): IRingLook | undefined => {
  if (!isRecord(value) || !isManner(value.manner)) {
    return undefined;
  }
  const { manner } = value;
  const colours = coloursOf(value.colours);
  if (colours.length === 0) {
    return undefined;
  }
  return {
    manner,
    colours,
    isCycled: value.isCycled === true,
    count: Math.round(
      within(value.count, FEWEST_LIGHTS, MOST_LIGHTS, COUNTS[manner]),
    ),
    core: colourOf(value.core),
    held: colourOf(value.held) ?? '#ffffff',
    size: within(value.size, 0.4, 1.4, 1),
    glow: within(value.glow, 0, 1.5, 1),
    radius: within(value.radius, 1.05, 1.4, RING_RADIUS),
  };
};

/** The ring a theme's hand asks for: none where it says nothing this app draws. */
export const readDeviceRing = (value: unknown): IDeviceRing | undefined => {
  if (!isRecord(value) || typeof value.of !== 'string') {
    return undefined;
  }
  const look = readRingLook(value.look);
  const { from, to, held } = value;
  if (
    !look ||
    typeof from !== 'number' ||
    typeof to !== 'number' ||
    !Number.isFinite(from) ||
    !Number.isFinite(to) ||
    from === to
  ) {
    return undefined;
  }
  return {
    of: value.of,
    ...(typeof held === 'string' ? { held } : {}),
    from,
    to,
    look,
  };
};

/**
 * How far round a reading reaches, 0 to 1: the louder of two channels. A
 * reading that is not there, or that nothing has been heard of yet, is dark.
 */
export const ringShare = (
  reading: TDeviceReading | undefined,
  { from, to }: Pick<IDeviceRing, 'from' | 'to'>,
): number => {
  const said =
    reading instanceof Float32Array
      ? reading.reduce((most, one) => (one > most ? one : most), -Infinity)
      : reading;
  return typeof said === 'number' && Number.isFinite(said)
    ? Math.min(1, Math.max(0, (said - from) / (to - from)))
    : 0;
};
