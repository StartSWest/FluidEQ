/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { parseLookColour } from './lookPackColour';
import {
  LAYOUT_CHOICES,
  LAYOUT_CONTROLS,
  LAYOUT_DIAL_SIZE,
  LAYOUT_FREQUENCIES,
  LAYOUT_HANDS,
  LAYOUT_LETTERS,
  LAYOUT_MARKS,
  LAYOUT_PLANS,
  LAYOUT_SWITCHES,
  type ILayoutDials,
  type ILayoutPicture,
  type ILayoutWindow,
  type IRackLayout,
  type IStageLayout,
} from './lookPackLayout';
import { refuseSilently, type TLookRefuse } from './lookPackRefuse';
import { isPlacedStage } from './stagePlaces';

// THE READER of a skin's own arrangement (`lookPackLayout.ts`): what this app
// can use of it, each thing left out said to whoever is making the pack.

/** The most groups and small dials a skin gives a colour each. */
const MAX_INKS = 6;
const PART_SIZE = { min: 8, max: 480 } as const;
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
  'wheelFace',
  'hand',
  'marks',
  'letters',
  'glass',
  'case',
  'rail',
  'handles',
  'aside',
  'window',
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

const parseAside = (
  value: unknown,
  reading: IReading,
): IStageLayout['aside'] => {
  const said = recordIn(value, reading);
  if (said === undefined) {
    return undefined;
  }
  const picture = pictureIn(said.picture, within(reading, 'picture'));
  const ink = inkIn(said.ink, within(reading, 'ink'));
  return picture === undefined || ink === undefined
    ? undefined
    : { picture, ink };
};

const parseWindow = (
  value: unknown,
  reading: IReading,
): ILayoutWindow | undefined => {
  const said = recordIn(value, reading);
  if (said === undefined) {
    return undefined;
  }
  const fill = inkIn(said.fill, within(reading, 'fill'));
  const ink = inkIn(said.ink, within(reading, 'ink'));
  return fill === undefined || ink === undefined ? undefined : { fill, ink };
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
  const wheelFace =
    value.wheelFace === undefined
      ? undefined
      : pictureIn(value.wheelFace, on('wheelFace'));
  const hand = choiceIn(LAYOUT_HANDS, value.hand, on('hand'));
  const marks = choiceIn(LAYOUT_MARKS, value.marks, on('marks'));
  const letters = choiceIn(LAYOUT_LETTERS, value.letters, on('letters'));
  const glass = parsePicture(value.glass, on('glass'));
  const mount = parsePicture(value.case, on('case'));
  const rail = parsePicture(value.rail, on('rail'));
  const handles = parsePicture(value.handles, on('handles'));
  const aside = parseAside(value.aside, on('aside'));
  const read = parseWindow(value.window, on('window'));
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
    ...(wheelFace === undefined ? {} : { wheelFace }),
    ...(hand === undefined ? {} : { hand }),
    ...(marks === undefined ? {} : { marks }),
    ...(letters === undefined ? {} : { letters }),
    ...(glass === undefined ? {} : { glass }),
    ...(mount === undefined ? {} : { case: mount }),
    ...(rail === undefined ? {} : { rail }),
    ...(handles === undefined ? {} : { handles }),
    ...(aside === undefined ? {} : { aside }),
    ...(read === undefined ? {} : { window: read }),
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
