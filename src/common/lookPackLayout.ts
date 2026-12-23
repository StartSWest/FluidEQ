/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TLookColour } from './lookPackColour';
import type { TPlacedStage } from './stagePlaces';

/**
 * A SKIN'S OWN ARRANGEMENT OF A STAGE'S PAGE (Ivan, 2026-12-22: "quiero que
 * cada thema ponga su propio layout [...] bien particular del tema en cada
 * filtro del dsp"). `lookPackStage.ts` says what a stage's card is made of;
 * this says how its parts stand on it: its groups as strips side by side, as
 * units one over another, as modules with cables between them.
 *
 * A skin never draws a stage. It names one of the plans the app knows and
 * what stands for a main dial, a trim, a switch; the app sets out whatever
 * the stage holds (`stagePlaces.ts`) by that plan, at every width, with every
 * dial, switch and word of it there and in the page's own order for the
 * keyboard. So a stage gaining a dial needs nothing of a skin made before it.
 *
 * Optional and read forward-compatibly like the rest of a pack: with none,
 * the card is what it always was; a field this app cannot use is dropped; a
 * plan it does not know drops the arrangement whole and the skin's `stage`
 * is drawn, which is what an app from before this draws too.
 */

/**
 * - `strips`: the groups side by side, each a channel strip with its main
 *   dial at its foot; the stage's name and choices in a strip of their own.
 * - `units`: each group a unit across the rack, its dials in one row, the
 *   same dial in the same column of every unit.
 * - `leads`: every group's main dial large in one row, its trims under it,
 *   the picture across the top behind the glass.
 * - `panels`: each group a module of its own in a case.
 * - `scale`: the picture one long lit scale across the front, the dials
 *   under it.
 * - `page`: no device: the stage's name and words in a margin, its groups as
 *   the paragraphs of a page.
 */
export const LAYOUT_PLANS = [
  'strips',
  'units',
  'leads',
  'panels',
  'scale',
  'page',
] as const;
export type TLayoutPlan = (typeof LAYOUT_PLANS)[number];

export const LAYOUT_FREQUENCIES = ['dials', 'scale'] as const;

/** What draws a dial: the worn knob, a fader, or a rule. The same control behind each. */
export const LAYOUT_CONTROLS = ['knob', 'fader', 'rule'] as const;
export type TLayoutControl = (typeof LAYOUT_CONTROLS)[number];

export const LAYOUT_SWITCHES = [
  'theme',
  'key',
  'lever',
  'rocker',
  'check',
] as const;
export type TLayoutSwitch = (typeof LAYOUT_SWITCHES)[number];

export const LAYOUT_CHOICES = [
  'theme',
  'keys',
  'selector',
  'words',
  'outline',
] as const;
export type TLayoutChoice = (typeof LAYOUT_CHOICES)[number];

/** A pack's picture and the size it is drawn at, in px. */
export interface ILayoutPicture {
  picture: string;
  width: number;
  height: number;
}

/**
 * How a stage's picture is drawn when it is not FluidEQ's own lines: a panel
 * of lights, a warm line glowing in dark glass, a small display of dots, a
 * dial lit from behind, a scope's thin trace, or pen and ink.
 */
export const LAYOUT_HANDS = [
  'led',
  'glow',
  'dots',
  'lit',
  'scope',
  'pen',
] as const;
export type TLayoutHand = (typeof LAYOUT_HANDS)[number];

/** What is printed round a dial, on its stop to stop: marks, or 0 to 10. */
export const LAYOUT_MARKS = ['ticks', 'numbers'] as const;
export type TLayoutMarks = (typeof LAYOUT_MARKS)[number];

/** The names in the letters of a printed page, or an amplifier's engraved ones. */
export const LAYOUT_LETTERS = ['serif', 'italic'] as const;
export type TLayoutLetters = (typeof LAYOUT_LETTERS)[number];

/** Two colours for what is read in a window: its ground, and what is lit in it. */
export interface ILayoutWindow {
  fill: string;
  ink: string;
}

export interface ILayoutDials {
  as?: TLayoutControl;
  /** Against the dial's own size: 0.6 to 2. */
  size?: number;
  /**
   * What the hand holds of a fader or a rule, the pack's own; the app's when
   * absent. Its middle stands at the value.
   */
  grip?: ILayoutPicture;
}

/** The part of an arrangement one stage may say apart from the others. */
export interface IStageLayout {
  plan: TLayoutPlan;
  /** A group's main dial, and its others. */
  lead?: ILayoutDials;
  trims?: ILayoutDials;
  /**
   * A dial in hertz whose stage draws that axis (`onScreen`): a dial like the
   * others (`dials`), or a pointer on the picture itself (`scale`). A pointer
   * needs a picture it can be read on, so a narrow card draws dials.
   */
  frequencies?: (typeof LAYOUT_FREQUENCIES)[number];
  switches?: TLayoutSwitch;
  /** The switch's own two pictures, for `lever`; the app's when absent. */
  switch?: { on: string; off: string; width: number; height: number };
  choices?: TLayoutChoice;
  /** Cables between the groups, along the stage's own path; with `panels`. */
  cables?: { colours: TLookColour[]; sag: number };
  /** The bolt in each corner of a unit, by its ears; with `units`. */
  ears?: ILayoutPicture;
  /** A large wheel that finely turns whatever was touched last; with `scale`. */
  wheel?: boolean;
  /** The wheel's own face, a square picture of the pack's; the app's when absent. */
  wheelFace?: string;
  hand?: TLayoutHand;
  marks?: TLayoutMarks;
  letters?: TLayoutLetters;
  /** What stands behind the glass, over and over across it: an amplifier's valves. */
  glass?: ILayoutPicture;
  /** What the front is mounted in, round it or over and under it: tolex, wood. */
  case?: ILayoutPicture;
  /** The rail modules hang from, over them and under the picture; with `panels`. */
  rail?: ILayoutPicture;
  /** The two handles a unit is pulled out by; with `units`. */
  handles?: ILayoutPicture;
  /** The groups that work on the whole stage, on a plate of their own. */
  aside?: { picture: string; ink: string };
  window?: ILayoutWindow;
  /** A ladder of lights beside each fader whose group's level is known. */
  lights?: boolean;
  /** Each group's colour in the page's order: its lights, its name, its fader's line. */
  groupInks?: string[];
  /** Each small dial's colour in its group's order: its ring. */
  trimInks?: string[];
  /** Each small dial's cap, the pack's own, laid on the knob's body in its box. */
  trimCaps?: string[];
}

export interface IRackLayout extends IStageLayout {
  /**
   * A stage (a filter, as the page calls it) arranged apart from the rest.
   * Its pictures are the skin's: one set for every stage.
   */
  filters?: Partial<Record<TPlacedStage, Partial<IStageLayout>>>;
}

/** The narrowest and widest a dial may be drawn against its own size. */
export const LAYOUT_DIAL_SIZE = { min: 0.6, max: 2 } as const;

/** What a skin's arrangement is on one stage. */
export const layoutOf = (
  layout: IRackLayout,
  stage: TPlacedStage,
): IStageLayout => {
  const { filters, ...common } = layout;
  return { ...common, ...filters?.[stage] };
};
