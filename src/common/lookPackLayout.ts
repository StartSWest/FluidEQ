/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { parseLookColour, type TLookColour } from './lookPackColour';
import { isPlacedStage, type TPlacedStage } from './stagePlaces';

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

/** Where the stage's picture stands; each plan has a place of its own when absent. */
export const LAYOUT_SCREENS = ['top', 'glass', 'side', 'unit'] as const;
export type TLayoutScreen = (typeof LAYOUT_SCREENS)[number];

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

export const LAYOUT_CHOICES = ['theme', 'keys', 'selector', 'words'] as const;
export type TLayoutChoice = (typeof LAYOUT_CHOICES)[number];

export const LAYOUT_WORDS = ['plate', 'margin', 'hint'] as const;
export type TLayoutWords = (typeof LAYOUT_WORDS)[number];

/** A pack's picture and the size it is drawn at, in px. */
export interface ILayoutPicture {
  picture: string;
  width: number;
  height: number;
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
  screenAt?: TLayoutScreen;
  /** A group's main dial, and its others. */
  lead?: ILayoutDials;
  trims?: ILayoutDials;
  /**
   * A dial in hertz whose stage draws that axis (`onScreen`): a dial like the
   * others (`dials`), or a pointer on the picture itself (`scale`). A pointer
   * needs a picture it can be read on, so a narrow card draws dials.
   */
  frequencies?: 'dials' | 'scale';
  switches?: TLayoutSwitch;
  /** The switch's own two pictures, for `lever`; the app's when absent. */
  switch?: { on: string; off: string; width: number; height: number };
  choices?: TLayoutChoice;
  words?: TLayoutWords;
  /** Cables between the groups, along the stage's own path; with `panels`. */
  cables?: { colours: TLookColour[]; sag: number };
  /** The bolt in each corner of a unit, by its ears; with `units`. */
  ears?: ILayoutPicture;
  /** A large wheel that finely turns whatever was touched last; with `scale`. */
  wheel?: boolean;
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
const PART_SIZE = { min: 8, max: 120 } as const;
const MAX_CABLE_COLOURS = 6;
const CABLE_SAG = 0.35;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const numberIn = (value: unknown, low: number, high: number) =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value >= low &&
  value <= high
    ? value
    : undefined;

const oneOf = <T extends string>(
  names: readonly T[],
  value: unknown,
): T | undefined => names.find((name) => name === value);

const isPictureOf = (
  value: unknown,
  pictures: Record<string, string>,
): value is string =>
  typeof value === 'string' &&
  Object.prototype.hasOwnProperty.call(pictures, value);

const partSize = (value: Record<string, unknown>) => {
  const width = numberIn(value.width, PART_SIZE.min, PART_SIZE.max);
  const height = numberIn(value.height, PART_SIZE.min, PART_SIZE.max);
  return width === undefined || height === undefined
    ? undefined
    : { width, height };
};

const parsePicture = (
  value: unknown,
  pictures: Record<string, string>,
): ILayoutPicture | undefined => {
  if (!isRecord(value) || !isPictureOf(value.picture, pictures)) {
    return undefined;
  }
  const size = partSize(value);
  return size && { picture: value.picture, ...size };
};

const parseSwitch = (
  value: unknown,
  pictures: Record<string, string>,
): IStageLayout['switch'] => {
  if (
    !isRecord(value) ||
    !isPictureOf(value.on, pictures) ||
    !isPictureOf(value.off, pictures)
  ) {
    return undefined;
  }
  const size = partSize(value);
  return size && { on: value.on, off: value.off, ...size };
};

const parseDials = (
  value: unknown,
  pictures: Record<string, string>,
): ILayoutDials | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const as = oneOf(LAYOUT_CONTROLS, value.as);
  const size = numberIn(value.size, LAYOUT_DIAL_SIZE.min, LAYOUT_DIAL_SIZE.max);
  const grip = parsePicture(value.grip, pictures);
  return as === undefined && size === undefined && grip === undefined
    ? undefined
    : {
        ...(as === undefined ? {} : { as }),
        ...(size === undefined ? {} : { size }),
        ...(grip === undefined ? {} : { grip }),
      };
};

const parseCables = (value: unknown): IStageLayout['cables'] => {
  if (!isRecord(value) || !Array.isArray(value.colours)) {
    return undefined;
  }
  const colours = value.colours
    .slice(0, MAX_CABLE_COLOURS)
    .map(parseLookColour)
    .filter((colour): colour is TLookColour => colour !== undefined);
  return colours.length === 0
    ? undefined
    : { colours, sag: numberIn(value.sag, 0, 1) ?? CABLE_SAG };
};

/** Everything but the plan, which only a whole arrangement must name. */
const parseParts = (
  value: Record<string, unknown>,
  pictures: Record<string, string>,
): Partial<IStageLayout> => {
  const plan = oneOf(LAYOUT_PLANS, value.plan);
  const screenAt = oneOf(LAYOUT_SCREENS, value.screenAt);
  const lead = parseDials(value.lead, pictures);
  const trims = parseDials(value.trims, pictures);
  const own = parseSwitch(value.switch, pictures);
  const frequencies = oneOf(['dials', 'scale'] as const, value.frequencies);
  const switches = oneOf(LAYOUT_SWITCHES, value.switches);
  const choices = oneOf(LAYOUT_CHOICES, value.choices);
  const words = oneOf(LAYOUT_WORDS, value.words);
  const cables = parseCables(value.cables);
  const ears = parsePicture(value.ears, pictures);
  return {
    ...(plan === undefined ? {} : { plan }),
    ...(screenAt === undefined ? {} : { screenAt }),
    ...(lead === undefined ? {} : { lead }),
    ...(trims === undefined ? {} : { trims }),
    ...(frequencies === undefined ? {} : { frequencies }),
    ...(switches === undefined ? {} : { switches }),
    ...(own === undefined ? {} : { switch: own }),
    ...(choices === undefined ? {} : { choices }),
    ...(words === undefined ? {} : { words }),
    ...(cables === undefined ? {} : { cables }),
    ...(ears === undefined ? {} : { ears }),
    ...(value.wheel === true ? { wheel: true } : {}),
  };
};

/**
 * A skin's arrangement, or none when it names no plan this app draws. A stage
 * of its own whose plan this app does not know keeps the skin's plan; a stage
 * it has no page for is dropped.
 */
export const parseRackLayout = (
  value: unknown,
  pictures: Record<string, string>,
): IRackLayout | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const parts = parseParts(value, pictures);
  if (parts.plan === undefined) {
    return undefined;
  }
  const layout: IRackLayout = { ...parts, plan: parts.plan };
  if (isRecord(value.filters)) {
    const filters: IRackLayout['filters'] = {};
    Object.entries(value.filters).forEach(([stage, own]) => {
      if (!isPlacedStage(stage) || !isRecord(own)) {
        return;
      }
      const said = parseParts(own, {});
      if (Object.keys(said).length > 0) {
        filters[stage] = said;
      }
    });
    if (Object.keys(filters).length > 0) {
      layout.filters = filters;
    }
  }
  return layout;
};

/** What a skin's arrangement is on one stage. */
export const layoutOf = (
  layout: IRackLayout,
  stage: TPlacedStage,
): IStageLayout => {
  const { filters, ...common } = layout;
  return { ...common, ...filters?.[stage] };
};
