/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IRadialLayer, TSkinLayer } from './lookPack';
import { parseLookColour, type TLookColour } from './lookPackColour';

/**
 * WHAT A DSP SKIN MAKES OF A STAGE'S CARD (Ivan, 2026-12-13: "this needs to
 * be very dynamic so we can provide amazing themes"). A rack skin used to
 * fill the boxes of dials; with these it also says what the card around a
 * stage is: the plate its name is on, the screen its picture is behind, how
 * its groups of dials stand. The app draws them (`store/lookPackCss.ts` into
 * `_dspStageCard.scss`); every one is optional, and the card keeps the
 * window's own colours for whatever a skin leaves out.
 *
 * Read forward-compatibly like the rest of a pack: a field this app cannot
 * use is dropped and the plate kept, never the pack refused, and an older app
 * reads a pack that has them as the plain skin it always drew.
 */

/**
 * One fill: a colour, one layer of the kinds a plate's skin has, or a round
 * gradient (a scope's glow sits in the middle of its glass, not along it).
 */
export type TStageFill = { colour: TLookColour } | TSkinLayer | IRadialLayer;

/** Reads one layer of a fill; the pack's reader passes its own, which knows the pack's pictures. */
export type TStageLayerReader = (
  raw: unknown,
) => TSkinLayer | IRadialLayer | undefined;

/** A measuring grid over the screen: its lines' colour and their spacing. */
export interface IGraticule {
  colour: TLookColour;
  /** Pixels between vertical lines; none when absent. */
  x?: number;
  /** Pixels between horizontal lines; none when absent. */
  y?: number;
}

/** The stage card's colours for one window ink, beside the plate's own. */
export interface IStagePlate {
  /** The band across the card's head. */
  band?: TStageFill;
  /** The stage's name, its plate and the plate's edge. */
  nameInk?: TLookColour;
  nameFill?: TStageFill;
  nameEdge?: TLookColour;
  /** The pilot lamp before the name, lit and unlit. */
  lamp?: TLookColour;
  lampOff?: TLookColour;
  /** The words printed on the plate, and the rules drawn on it. */
  silk?: TLookColour;
  rule?: TLookColour;
  /**
   * A rule's second line, drawn after it: lighter than the rule it reads as
   * a groove cut into the plate, darker as a ridge standing on it. With none
   * a rule is one clean line, and a see-through `rule` draws no rules at all.
   */
  ruleRelief?: TLookColour;
  /** The screen a stage's picture is behind, its bezel and the light on its glass. */
  screen?: TStageFill;
  bezel?: TStageFill;
  glare?: TStageFill;
  graticule?: IGraticule;
  /** A group of dials sunk as a module: its fill and its edge. */
  sectionFill?: TStageFill;
  sectionInk?: TLookColour;
  /** A seam stitched inside the card's edge. */
  stitch?: TLookColour;
}

/** The stage card's shape, the same on either window ink. */
export interface IStageShape {
  /** The name's plate: its corners (px; large is a pill), size (rem), case and spacing (em). */
  nameRadius?: number;
  nameSize?: number;
  nameCase?: 'upper' | 'as-written';
  nameTracking?: number;
  /** The screen's bezel width and corners, in px. */
  bezelWidth?: number;
  screenRadius?: number;
  /**
   * Groups of dials as modules (`modules`, an edge and a fill) or open on the
   * plate, their names between brackets (`open`).
   */
  sections?: 'modules' | 'open';
  sectionRadius?: number;
  /** How much larger a group's first dial is than the others: 1 keeps them equal. */
  mainDial?: number;
  /**
   * How a group's dials are shared out in it (Ivan, 2026-12-14: a DSP skin
   * "needs to have the different UI: knob distributions and dividers"):
   * together in its middle (`centre`, the card's own way), together from its
   * left as on a channel strip (`start`), or across its whole width
   * (`spread`).
   */
  dials?: TStageDials;
  /** The room between two dials of a group, in px. */
  dialGap?: number;
  /**
   * A rule between a group's dials, drawn as the plate's rules are, relief
   * and all. Not with `spread`, where nothing says where the middle between
   * two dials is.
   */
  dialRules?: boolean;
}

export const STAGE_DIALS = ['centre', 'start', 'spread'] as const;
export type TStageDials = (typeof STAGE_DIALS)[number];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const numberIn = (
  value: unknown,
  low: number,
  high: number,
): number | undefined =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value >= low &&
  value <= high
    ? value
    : undefined;

const parseFill = (
  value: unknown,
  parseLayer: TStageLayerReader,
): TStageFill | undefined => {
  if (isRecord(value) && 'colour' in value) {
    const colour = parseLookColour(value.colour);
    return colour === undefined ? undefined : { colour };
  }
  return parseLayer(value);
};

const parseGraticule = (value: unknown): IGraticule | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const colour = parseLookColour(value.colour);
  const x = numberIn(value.x, 8, 160);
  const y = numberIn(value.y, 8, 160);
  if (colour === undefined || (x === undefined && y === undefined)) {
    return undefined;
  }
  return {
    colour,
    ...(x === undefined ? {} : { x }),
    ...(y === undefined ? {} : { y }),
  };
};

const COLOURS = [
  'nameInk',
  'nameEdge',
  'lamp',
  'lampOff',
  'silk',
  'rule',
  'ruleRelief',
  'sectionInk',
  'stitch',
] as const;

const FILLS = [
  'band',
  'nameFill',
  'screen',
  'bezel',
  'glare',
  'sectionFill',
] as const;

/** A plate's stage colours, or none when it says nothing this app can use. */
export const parseStagePlate = (
  value: unknown,
  parseLayer: TStageLayerReader,
): IStagePlate | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const plate: IStagePlate = {};
  COLOURS.forEach((name) => {
    const colour = parseLookColour(value[name]);
    if (colour !== undefined) {
      plate[name] = colour;
    }
  });
  FILLS.forEach((name) => {
    const fill = parseFill(value[name], parseLayer);
    if (fill !== undefined) {
      plate[name] = fill;
    }
  });
  const graticule = parseGraticule(value.graticule);
  if (graticule !== undefined) {
    plate.graticule = graticule;
  }
  return Object.keys(plate).length > 0 ? plate : undefined;
};

/** The recipe's stage shape, or none when it says nothing this app can use. */
export const parseStageShape = (value: unknown): IStageShape | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const shape: IStageShape = {};
  const numbers = {
    nameRadius: numberIn(value.nameRadius, 0, 999),
    nameSize: numberIn(value.nameSize, 0.75, 1.75),
    nameTracking: numberIn(value.nameTracking, 0, 0.3),
    bezelWidth: numberIn(value.bezelWidth, 0, 8),
    screenRadius: numberIn(value.screenRadius, 0, 24),
    sectionRadius: numberIn(value.sectionRadius, 0, 16),
    mainDial: numberIn(value.mainDial, 1, 1.4),
    dialGap: numberIn(value.dialGap, 2, 28),
  };
  (Object.keys(numbers) as (keyof typeof numbers)[]).forEach((name) => {
    const number = numbers[name];
    if (number !== undefined) {
      shape[name] = number;
    }
  });
  if (value.nameCase === 'upper' || value.nameCase === 'as-written') {
    shape.nameCase = value.nameCase;
  }
  if (value.sections === 'modules' || value.sections === 'open') {
    shape.sections = value.sections;
  }
  const dials = STAGE_DIALS.find((name) => name === value.dials);
  if (dials !== undefined) {
    shape.dials = dials;
  }
  if (value.dialRules === true && dials !== 'spread') {
    shape.dialRules = true;
  }
  return Object.keys(shape).length > 0 ? shape : undefined;
};
