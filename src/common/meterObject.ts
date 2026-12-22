/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IArtStop, TArtColour } from './instrumentArt';

/**
 * THE OUTPUT METER AS AN OBJECT (Ivan, 2026-12-22: "make them awesome for
 * each theme"). `meterArt.ts` draws a pack's meter out of shapes and inks;
 * this one is made of the pack's own pictures, painted in their materials (a
 * rack of chips, a zip, a bamboo cane), and the app only puts them where the
 * reading says:
 *
 *   - `case`: the body behind both channels, its wells empty. A slab: its
 *     top and foot keep their size and its middle repeats, so it stands
 *     undistorted at every height of the side bar.
 *   - `column`: what rises in a well, in three pictures or more, one set a
 *     zone. Whole pieces stacked a `pitch` apart, or, with `blend`, a
 *     material that runs from one zone into the next.
 *     A `liquid` one has a surface that slops and settles, `flow` moves light
 *     through it, and `drift` runs the material itself along the well.
 *   - `head`: what rides on the reading (a buckle, a flame, a gear that
 *     turns as it climbs), one picture a zone, with its own weight.
 *   - `pointer`: the exact reading, on the scale: whatever moves in the well
 *     moves about it, never instead of it.
 *   - `front`: a slab laid over the wells: the glass of a tube.
 *   - `motes`: small things that move while there is sound (bubbles, sparks).
 *   - `peak`, `lamp`, `scale`, `letters`: the held peak, the lit clip lamp,
 *     the dB figures and the channels' letters.
 *   - `dial`: a needle over a printed face for each channel, in place of the
 *     wells and all that stands in them (Ivan, 2026-12-22, Herringbone: "kind
 *     of liked the VU, so make something with a VU but better").
 *
 * Everything that does not move is laid once on a sheet for the box's size
 * and copied each frame (`renderer/graph/meter/meterObjectSheets.ts`), so a
 * meter costs a few dozen small copies a frame whatever it is made of. What
 * moves by itself is worked out in `meterObjectMotion.ts` and comes to rest
 * with the sound.
 *
 * Zones are the app's (`outputLevel.ts`), as in `meterArt.ts`. Read
 * forward-compatibly: an app older than `object` ignores it and draws the
 * recipe's `art` or its form; an object this app cannot read is dropped and
 * the same happens. Sizes are CSS pixels of a box `METER_OBJECT_WIDTH` wide.
 */

/** The box an object is made for: the side bar's column. */
export const METER_OBJECT_WIDTH = 96;

/** A picture as wide as the box whose middle repeats down it. */
export interface IMeterSlab {
  picture: string;
  height: number;
  top: number;
  foot: number;
}

/** A small picture and its size. */
export interface IMeterSprite {
  picture: string;
  width: number;
  height: number;
}

/** One picture for each zone. */
export interface IMeterZonePictures<T> {
  safe: T;
  hot: T;
  over: T;
}

export const COLUMN_RISES = ['cut', 'cell', 'grow', 'fold'] as const;
export type TColumnRise = (typeof COLUMN_RISES)[number];
export const COLUMN_TINTS = ['multiply', 'screen', 'overlay'] as const;
export type TColumnTint = (typeof COLUMN_TINTS)[number];

/** A surface that moves about the reading and settles on it. */
export interface IMeterLiquid {
  /** Half the height of the surface seen from a little above, in pixels. */
  depth: number;
  /** 0 runs like water, 1 like honey. */
  thick: number;
  surface: IMeterZonePictures<TArtColour>;
  edge: TArtColour;
}

export const FLOW_BLENDS = [
  'source-over',
  'lighter',
  'screen',
  'multiply',
] as const;
export type TFlowBlend = (typeof FLOW_BLENDS)[number];

/** A picture as wide as the column that runs through what is lit of it. */
export interface IMeterFlow {
  picture: string;
  height: number;
  /** Pixels a second, up; faster while the sound stirs. */
  speed: number;
  sway: number;
  blend: TFlowBlend;
  alpha: number;
}

/** The material running along the well: by itself, or pulled by the head. */
export interface IMeterDrift {
  speed: number;
  /** 1: it moves as far as the reading does. */
  ride: number;
}

export interface IMeterColumn {
  width: number;
  /** A piece's pictures, taken in turn up the column. */
  pieces: IMeterZonePictures<string[]>;
  /** A piece's height, and how far apart two stand. */
  height: number;
  pitch: number;
  /** An unlit piece, standing in the case at every place. */
  rest?: string;
  /**
   * How it follows the reading: `cut` stops exactly at it; `cell` lights
   * piece by piece, the top one part way; `grow` opens each piece from its
   * middle, as a flower does; `fold` keeps every piece and opens them out,
   * as a bellows does.
   */
  rise: TColumnRise;
  /** Set, the pieces tile and one zone runs into the next over this many pixels. */
  blend?: number;
  /** Colours laid along the whole travel, foot to top. */
  tint?: { stops: IArtStop[]; mode: TColumnTint };
  /** The light it throws round itself. */
  glow?: { blur: number; strength: number };
  liquid?: IMeterLiquid;
  flow: IMeterFlow[];
  drift?: IMeterDrift;
}

export interface IMeterHead extends IMeterZonePictures<string> {
  width: number;
  height: number;
  /** The share of its height that stands over the reading. */
  above: number;
  /** Degrees it turns for each pixel it climbs, as a wheel on a rail does. */
  turn: number;
  /** Under the front's glass instead of over it. */
  isUnder: boolean;
  /** How far it swings when the reading jumps, in degrees, about `pivot` (a share of its height). */
  swing: number;
  pivot: number;
  /** Degrees a second it turns while there is sound. */
  spin: number;
  /** How far it hovers, in pixels. */
  bob: number;
  /** Tossed by a jump, it falls back onto the column. */
  isLoose: boolean;
  /** Its light, which does not turn with it. */
  still?: string;
  wings?: IMeterWings;
}

/** A wing, drawn as it is and mirrored, beating behind the head. */
export interface IMeterWings extends IMeterSprite {
  x: number;
  y: number;
  /** Beats a second. */
  rate: number;
}

/** The exact reading on the scale: the left channel's mark; the right's is its mirror. */
export interface IMeterPointer extends IMeterSprite {
  x: [number, number];
}

export interface IMeterMotes extends IMeterSprite {
  /** Rising inside the column, leaving the head, or falling onto it. */
  from: 'column' | 'head' | 'above';
  count: number;
  /** Pixels a second, up; negative falls. */
  speed: number;
  /** How far it wanders to each side. */
  sway: number;
  /** How far from the head it lives, outside the column. */
  reach: number;
}

export interface IMeterTickRun {
  /** The edge at the well, and the length away from it (negative: to the left). */
  x: number;
  length: number;
}

/**
 * A figure or a letter: a picture's shape, printed in the scale's ink. Several
 * may share one picture, each its own run across it.
 */
export interface IMeterObjectLabel {
  db: number;
  picture: string;
  /** Its own width over its height. */
  aspect: number;
  /** Where it begins and ends across the picture, 0 to 1. */
  from: number;
  to: number;
}

export interface IMeterObjectScale {
  labels: IMeterObjectLabel[];
  size: number;
  x: number;
  align: 'left' | 'center' | 'right';
  /** The same figures again on the wells' other side. */
  twin?: { x: number; align: 'left' | 'center' | 'right' };
  ink: TArtColour;
  zero: TArtColour;
  /** A second print half a pixel lower, which reads as cut into the case. */
  relief?: TArtColour;
  ticks: TArtColour;
  runs: IMeterTickRun[];
  /** The rule beside the wells from -12 dB, twice as wide from -3. */
  zones?: { hot: TArtColour; over: TArtColour; runs: IMeterTickRun[] };
}

export interface IMeterObjectLetters {
  pictures: [IMeterObjectLabel, IMeterObjectLabel];
  size: number;
  /** Their middle, up from the box's foot. */
  foot: number;
  ink: TArtColour;
  relief?: TArtColour;
}

/** Where the needle stands at a level: degrees from upright, clockwise. */
export interface IMeterDialMark {
  db: number;
  turn: number;
}

/** A picture that turns about a point of its own, drawn pointing up. */
export interface IMeterNeedle extends IMeterSprite {
  /** The share of its height, from the top, at which it turns. */
  pivot: number;
}

/**
 * Two instruments with a needle, one a channel: one over the other, or side
 * by side where that lets them be larger. The column is still the pack's: an
 * app without `dial` draws it.
 */
export interface IMeterDial {
  /** What the instruments are set in, in place of the object's own case. */
  case: IMeterSlab;
  /** The face with its scale printed on it, and its size at a full-width box. */
  face: IMeterSprite;
  /** The lamp behind the face, laid over it as strongly as the reading. */
  lit?: string;
  /** The glass and the bezel, over the needle. */
  glass?: string;
  /** Where the needle turns, in pixels of the face. */
  pivot: { x: number; y: number };
  needle: IMeterNeedle;
  /** What the needle throws on the face, a little under it. */
  shade?: string;
  /**
   * The needle's place at each printed figure, floor first. A real VU spreads
   * the last decibels over most of its arc, so the scale is the face's own:
   * between two marks the needle moves evenly, and at a mark it stands on it.
   */
  marks: IMeterDialMark[];
  /** The held peak's own mark, which turns as the needle does. */
  peak?: IMeterNeedle;
  /** Each instrument's clip lamp (the object's `lamp`), on the face. */
  lamp: { x: number; y: number };
  /** Its channel's letter, in an ink that reads on the face. */
  letter: { x: number; y: number; ink: TArtColour };
}

export interface IMeterObject {
  /** The room over full scale and under the floor. */
  top: number;
  foot: number;
  /** Each channel's middle across the box. */
  channels: [number, number];
  case: IMeterSlab;
  front?: IMeterSlab;
  column: IMeterColumn;
  head?: IMeterHead;
  motes: IMeterMotes[];
  peak: IMeterSprite;
  /**
   * The lit clip lamp, its middle `y` down from the box's top; over its
   * channel, or at `x` where something tall rides up there.
   */
  lamp: IMeterSprite & { y: number; x: [number, number] };
  pointer?: IMeterPointer;
  scale: IMeterObjectScale;
  letters?: IMeterObjectLetters;
  dial?: IMeterDial;
  /** The look's name at the foot: its ink on the case. */
  name: TArtColour;
}
