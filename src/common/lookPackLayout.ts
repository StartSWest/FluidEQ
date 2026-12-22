/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { parseLookColour, type TLookColour } from './lookPackColour';
import { refuseSilently, type TLookRefuse } from './lookPackRefuse';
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

export const LAYOUT_CHOICES = ['theme', 'keys', 'selector', 'words'] as const;
export type TLayoutChoice = (typeof LAYOUT_CHOICES)[number];

/** A pack's picture and the size it is drawn at, in px. */
export interface ILayoutPicture {
  picture: string;
  width: number;
  height: number;
}

/** The most groups and small dials a skin gives a colour each. */
const MAX_INKS = 6;

/** How a stage's picture is drawn: FluidEQ's lines, or a panel of lights. */
export const LAYOUT_HANDS = ['led'] as const;
export type TLayoutHand = (typeof LAYOUT_HANDS)[number];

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
  hand?: TLayoutHand;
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
const PART_SIZE = { min: 8, max: 120 } as const;
const MAX_CABLE_COLOURS = 6;
const SAG = { min: 0, max: 1 } as const;
const CABLE_SAG = 0.35;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Every field an arrangement has; any other is said, not passed over. */
const FIELDS: ReadonlySet<string> = new Set([
  'plan',
  'lead',
  'trims',
  'frequencies',
  'switches',
  'switch',
  'choices',
  'cables',
  'ears',
  'wheel',
  'hand',
  'lights',
  'groupInks',
  'trimInks',
  'trimCaps',
  'filters',
] satisfies (keyof IRackLayout)[]);

/** Where the reader is in the pack, and who is told of what it cannot use. */
interface IReading {
  at: string;
  pictures: Record<string, string>;
  refuse: TLookRefuse;
}

const within = (reading: IReading, name: string): IReading => ({
  ...reading,
  at: `${reading.at}.${name}`,
});

const choiceIn = <T extends string>(
  names: readonly T[],
  value: unknown,
  { at, refuse }: IReading,
): T | undefined => {
  const name = names.find((each) => each === value);
  if (name === undefined && value !== undefined) {
    refuse({ at, wrong: 'not-a-choice' });
  }
  return name;
};

/** A number in its range, or `otherwise` for one that is not. */
const numberIn = (
  value: unknown,
  { min, max }: { min: number; max: number },
  { at, refuse }: IReading,
  otherwise?: number,
): number | undefined => {
  if (value === undefined) {
    return otherwise;
  }
  if (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max
  ) {
    return value;
  }
  refuse({
    at,
    wrong: 'out-of-range',
    range: [min, max],
    ...(otherwise === undefined ? {} : { read: otherwise }),
  });
  return otherwise;
};

const pictureIn = (
  value: unknown,
  { at, pictures, refuse }: IReading,
): string | undefined => {
  if (
    typeof value === 'string' &&
    Object.prototype.hasOwnProperty.call(pictures, value)
  ) {
    return value;
  }
  refuse({ at, wrong: 'no-such-picture' });
  return undefined;
};

/** An object, or nothing, and a word for anything else said there. */
const recordIn = (
  value: unknown,
  { at, refuse }: IReading,
): Record<string, unknown> | undefined => {
  if (isRecord(value)) {
    return value;
  }
  if (value !== undefined) {
    refuse({ at, wrong: 'not-an-object' });
  }
  return undefined;
};

/** The size a pack's picture is drawn at: both sides, or no picture. */
const sizeOf = (value: Record<string, unknown>, reading: IReading) => {
  const [width, height] = (['width', 'height'] as const).map((side) => {
    if (value[side] === undefined) {
      reading.refuse({ at: `${reading.at}.${side}`, wrong: 'incomplete' });
      return undefined;
    }
    return numberIn(value[side], PART_SIZE, within(reading, side));
  });
  return width === undefined || height === undefined
    ? undefined
    : { width, height };
};

const parsePicture = (
  value: unknown,
  reading: IReading,
): ILayoutPicture | undefined => {
  const said = recordIn(value, reading);
  if (said === undefined) {
    return undefined;
  }
  const picture = pictureIn(said.picture, within(reading, 'picture'));
  const size = sizeOf(said, reading);
  return picture === undefined || size === undefined
    ? undefined
    : { picture, ...size };
};

const parseSwitch = (
  value: unknown,
  reading: IReading,
): IStageLayout['switch'] => {
  const said = recordIn(value, reading);
  if (said === undefined) {
    return undefined;
  }
  const on = pictureIn(said.on, within(reading, 'on'));
  const off = pictureIn(said.off, within(reading, 'off'));
  const size = sizeOf(said, reading);
  return on === undefined || off === undefined || size === undefined
    ? undefined
    : { on, off, ...size };
};

const parseDials = (
  value: unknown,
  reading: IReading,
): ILayoutDials | undefined => {
  const said = recordIn(value, reading);
  if (said === undefined) {
    return undefined;
  }
  const as = choiceIn(LAYOUT_CONTROLS, said.as, within(reading, 'as'));
  const size = numberIn(said.size, LAYOUT_DIAL_SIZE, within(reading, 'size'));
  const grip = parsePicture(said.grip, within(reading, 'grip'));
  return as === undefined && size === undefined && grip === undefined
    ? undefined
    : {
        ...(as === undefined ? {} : { as }),
        ...(size === undefined ? {} : { size }),
        ...(grip === undefined ? {} : { grip }),
      };
};

const parseCables = (
  value: unknown,
  reading: IReading,
): IStageLayout['cables'] => {
  const said = recordIn(value, reading);
  if (said === undefined) {
    return undefined;
  }
  const inColours = within(reading, 'colours');
  const list = Array.isArray(said.colours) ? said.colours : [];
  if (list.length === 0 || list.length > MAX_CABLE_COLOURS) {
    reading.refuse({
      at: inColours.at,
      wrong: 'out-of-range',
      range: [1, MAX_CABLE_COLOURS],
    });
  }
  const colours = list.slice(0, MAX_CABLE_COLOURS).flatMap((each, index) => {
    const colour = parseLookColour(each);
    if (colour === undefined) {
      reading.refuse({ at: `${inColours.at}.${index}`, wrong: 'not-a-colour' });
      return [];
    }
    return [colour];
  });
  const sag = numberIn(said.sag, SAG, within(reading, 'sag'), CABLE_SAG);
  return colours.length === 0 || sag === undefined
    ? undefined
    : { colours, sag };
};

/** Up to six, each read by `read`; one that is not leaves its place to the skin's own. */
const parseList = (
  value: unknown,
  reading: IReading,
  read: (each: unknown, at: IReading) => string | undefined,
): string[] | undefined => {
  if (value === undefined) {
    return undefined;
  }
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_INKS) {
    reading.refuse({
      at: reading.at,
      wrong: 'out-of-range',
      range: [1, MAX_INKS],
    });
    return undefined;
  }
  const all = value.map((each, index) =>
    read(each, within(reading, `${index}`)),
  );
  // In order or not at all: one left out would hand its colour to the next.
  return all.every((each): each is string => each !== undefined)
    ? all
    : undefined;
};

/** A colour a canvas can be handed as well as a sheet: six digits. */
const inkIn = (value: unknown, { at, refuse }: IReading) => {
  if (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)) {
    return value;
  }
  refuse({ at, wrong: 'not-a-colour' });
  return undefined;
};

/** Everything but the plan's own need to be there, which only a whole arrangement has. */
const parseParts = (
  value: Record<string, unknown>,
  reading: IReading,
): Partial<IStageLayout> => {
  Object.keys(value)
    .filter((name) => !FIELDS.has(name))
    .forEach((name) =>
      reading.refuse({ at: `${reading.at}.${name}`, wrong: 'not-known' }),
    );
  const on = (name: keyof IRackLayout) => within(reading, name);
  const plan = choiceIn(LAYOUT_PLANS, value.plan, on('plan'));
  const lead = parseDials(value.lead, on('lead'));
  const trims = parseDials(value.trims, on('trims'));
  const own = parseSwitch(value.switch, on('switch'));
  const frequencies = choiceIn(
    LAYOUT_FREQUENCIES,
    value.frequencies,
    on('frequencies'),
  );
  const switches = choiceIn(LAYOUT_SWITCHES, value.switches, on('switches'));
  const choices = choiceIn(LAYOUT_CHOICES, value.choices, on('choices'));
  const cables = parseCables(value.cables, on('cables'));
  const ears = parsePicture(value.ears, on('ears'));
  const hand = choiceIn(LAYOUT_HANDS, value.hand, on('hand'));
  const groupInks = parseList(value.groupInks, on('groupInks'), inkIn);
  const trimInks = parseList(value.trimInks, on('trimInks'), inkIn);
  const trimCaps = parseList(value.trimCaps, on('trimCaps'), pictureIn);
  return {
    ...(plan === undefined ? {} : { plan }),
    ...(lead === undefined ? {} : { lead }),
    ...(trims === undefined ? {} : { trims }),
    ...(frequencies === undefined ? {} : { frequencies }),
    ...(switches === undefined ? {} : { switches }),
    ...(own === undefined ? {} : { switch: own }),
    ...(choices === undefined ? {} : { choices }),
    ...(cables === undefined ? {} : { cables }),
    ...(ears === undefined ? {} : { ears }),
    ...(value.wheel === true ? { wheel: true } : {}),
    ...(hand === undefined ? {} : { hand }),
    ...(value.lights === true ? { lights: true } : {}),
    ...(groupInks === undefined ? {} : { groupInks }),
    ...(trimInks === undefined ? {} : { trimInks }),
    ...(trimCaps === undefined ? {} : { trimCaps }),
  };
};

/**
 * A skin's arrangement, or none when it names no plan this app draws. A stage
 * of its own whose plan this app does not know keeps the skin's plan; a stage
 * it has no page for is dropped. Each thing left out is said to `refuse`
 * (`lookPackRefuse.ts`), for whoever is making the pack.
 */
export const parseRackLayout = (
  value: unknown,
  pictures: Record<string, string>,
  refuse: TLookRefuse = refuseSilently,
): IRackLayout | undefined => {
  const reading: IReading = { at: 'rack.layout', pictures, refuse };
  const said = recordIn(value, reading);
  if (said === undefined) {
    return undefined;
  }
  const parts = parseParts(said, reading);
  if (parts.plan === undefined) {
    if (said.plan === undefined) {
      refuse({ at: 'rack.layout.plan', wrong: 'incomplete' });
    }
    return undefined;
  }
  const layout: IRackLayout = { ...parts, plan: parts.plan };
  const inFilters = within(reading, 'filters');
  const filters: IRackLayout['filters'] = {};
  Object.entries(recordIn(said.filters, inFilters) ?? {}).forEach(
    ([stage, own]) => {
      const inStage = within(inFilters, stage);
      if (!isPlacedStage(stage)) {
        refuse({ at: inStage.at, wrong: 'not-known' });
        return;
      }
      // With no pictures: a skin has one set of them for every stage, so one
      // named here is one the stage has not got.
      const of = recordIn(own, inStage);
      const parted = of && parseParts(of, { ...inStage, pictures: {} });
      if (parted && Object.keys(parted).length > 0) {
        filters[stage] = parted;
      }
    },
  );
  if (Object.keys(filters).length > 0) {
    layout.filters = filters;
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
