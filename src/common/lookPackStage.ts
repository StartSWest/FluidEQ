/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IRadialLayer, TSkinLayer } from './lookPack';
import { parseLookColour, type TLookColour } from './lookPackColour';
import { refuseSilently, type TLookRefuse } from './lookPackRefuse';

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

/** Which window a material is as: a light one, drawn on in dark inks, or a dark one. */
export const STAGE_SIDES = ['light', 'dark'] as const;
export type TStageSide = (typeof STAGE_SIDES)[number];

/** The stage card's colours for one window ink, beside the plate's own. */
export interface IStagePlate {
  /**
   * Which side this plate is, and its screens, for a material of its own
   * colour: brushed metal is a light one's in a dark window too, a valve
   * amplifier's glass a dark one's in a light window. Everything on each is
   * then drawn in the inks that read there (`store/stageSides.ts`). The
   * window's own side when absent, and a screen's is its plate's.
   */
  side?: TStageSide;
  screenSide?: TStageSide;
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
  /** What the screen prints on its own glass; the silk's ink when absent. */
  screenInk?: TLookColour;
  bezel?: TStageFill;
  glare?: TStageFill;
  graticule?: IGraticule;
  /** A group of dials sunk as a module: its fill and its edge. */
  sectionFill?: TStageFill;
  sectionInk?: TLookColour;
  /** A seam stitched inside the card's edge. */
  stitch?: TLookColour;
  /**
   * A group's heading where it is a band or a tab (`sectionHead`): its
   * fill and the ink of its name, the silk's when absent.
   */
  headFill?: TStageFill;
  headInk?: TLookColour;
  /** The heads of the screws a screen is fixed by (`screen: 'screws'`). */
  screw?: TLookColour;
  /** The collar a dial is set in (`dialCollar`). */
  collar?: TLookColour;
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
  /**
   * EACH SKIN ITS OWN DEVICE (Ivan, 2026-12-16: "I want more changes in DSP
   * cards, DSP skins need to be more flexible", "the label can be center or
   * left depending on the theme"). How a group's name heads it: on a rule
   * across its top (`rule`, the card's own), on a band of its own fill
   * (`band`), on a small plate on its top edge (`tab`), or alone
   * (`plain`). Open groups keep their brackets.
   */
  sectionHead?: TSectionHead;
  /** Where a group's name stands in its head: at its start or its middle. */
  sectionLabel?: TSectionLabel;
  /**
   * A module's edge: a line (`line`), sunk into the plate (`sunk`), raised
   * on it (`raised`), or none, its fill alone (`none`).
   */
  sectionEdge?: TSectionEdge;
  /** The room inside a module, and between two modules, in px. */
  sectionPad?: number;
  sectionGap?: number;
  /**
   * How a screen is set in the plate: behind its bezel (`bezel`), sunk into
   * the plate with no bezel (`sunk`), or behind a bezel fixed by a screw in
   * each corner (`screws`).
   */
  screen?: TStageScreen;
  /**
   * Meters (the Knob EQ's needles): each in a window of its own
   * (`windows`), or together in one housing across the plate (`bridge`).
   */
  meters?: TStageMeters;
  /** A collar round each dial: none, a ring, or a deep well. */
  dialCollar?: TDialCollar;
  /**
   * The stage's choices and switches: as the worn window theme marks its own
   * open place (`theme`, and when absent), or the skin's own mark.
   */
  controls?: TStageControls;
}

export const SECTION_HEADS = ['rule', 'band', 'tab', 'plain'] as const;
export type TSectionHead = (typeof SECTION_HEADS)[number];
export const SECTION_LABELS = ['start', 'centre'] as const;
export type TSectionLabel = (typeof SECTION_LABELS)[number];
export const SECTION_EDGES = ['line', 'sunk', 'raised', 'none'] as const;
export type TSectionEdge = (typeof SECTION_EDGES)[number];
export const STAGE_SCREENS = ['bezel', 'sunk', 'screws'] as const;
export type TStageScreen = (typeof STAGE_SCREENS)[number];
export const STAGE_METERS = ['windows', 'bridge'] as const;
export type TStageMeters = (typeof STAGE_METERS)[number];
export const DIAL_COLLARS = ['none', 'ring', 'deep'] as const;
export type TDialCollar = (typeof DIAL_COLLARS)[number];
export const STAGE_CONTROLS = [
  'theme',
  'key',
  'capsule',
  'line',
  'toggle',
] as const;
export type TStageControls = (typeof STAGE_CONTROLS)[number];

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
  'screenInk',
  'rule',
  'ruleRelief',
  'sectionInk',
  'stitch',
  'headInk',
  'screw',
  'collar',
] as const;

const FILLS = [
  'band',
  'nameFill',
  'screen',
  'bezel',
  'glare',
  'sectionFill',
  'headFill',
] as const;

/** A plate's stage colours, or none when it says nothing this app can use. */
export const parseStagePlate = (
  value: unknown,
  parseLayer: TStageLayerReader,
  { at, refuse }: { at: string; refuse: TLookRefuse } = {
    at: '',
    refuse: refuseSilently,
  },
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
  (['side', 'screenSide'] as const).forEach((name) => {
    const side = STAGE_SIDES.find((each) => each === value[name]);
    if (side !== undefined) {
      plate[name] = side;
    } else if (value[name] !== undefined) {
      refuse({ at: `${at}.${name}`, wrong: 'not-a-choice' });
    }
  });
  if (value.screenInk !== undefined && plate.screenInk === undefined) {
    refuse({ at: `${at}.screenInk`, wrong: 'not-a-colour' });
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
    sectionPad: numberIn(value.sectionPad, 4, 20),
    sectionGap: numberIn(value.sectionGap, 4, 24),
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
  const sectionHead = SECTION_HEADS.find((name) => name === value.sectionHead);
  if (sectionHead !== undefined) {
    shape.sectionHead = sectionHead;
  }
  const sectionLabel = SECTION_LABELS.find(
    (name) => name === value.sectionLabel,
  );
  if (sectionLabel !== undefined) {
    shape.sectionLabel = sectionLabel;
  }
  const sectionEdge = SECTION_EDGES.find((name) => name === value.sectionEdge);
  if (sectionEdge !== undefined) {
    shape.sectionEdge = sectionEdge;
  }
  const screen = STAGE_SCREENS.find((name) => name === value.screen);
  if (screen !== undefined) {
    shape.screen = screen;
  }
  const meters = STAGE_METERS.find((name) => name === value.meters);
  if (meters !== undefined) {
    shape.meters = meters;
  }
  const dialCollar = DIAL_COLLARS.find((name) => name === value.dialCollar);
  if (dialCollar !== undefined) {
    shape.dialCollar = dialCollar;
  }
  const controls = STAGE_CONTROLS.find((name) => name === value.controls);
  if (controls !== undefined) {
    shape.controls = controls;
  }
  return Object.keys(shape).length > 0 ? shape : undefined;
};
