/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * WHAT EACH DSP STAGE'S PAGE HOLDS: its groups, the dials in each, and which
 * of them is the group's main one (Ivan, 2026-12-22: "quiero que cada tema
 * ponga su propio layout [...] en cada filtro del dsp"). A theme that brings
 * an arrangement of its own (`lookPackLayout.ts`) says where a group's main
 * dial and its trims stand and what draws them, never which dials there are:
 * that is said here, once, and read by the app, by whoever makes a theme and
 * by the server that checks one.
 *
 * Every dial of a stage's page names its place from this list (`Dial`'s
 * `place`, checked by the type below), and `stagePlaces.test.tsx` draws every
 * page and compares, both ways: a dial added to a page and not to the list,
 * or left in the list and gone from its page, fails there.
 *
 * In the order of the page, which is the keyboard's. Not under `common/dsp`,
 * which holds what the engine is sent: nothing here changes a sound.
 */

export interface IStageDialPlace {
  id: string;
  /** The group's main dial: one in a group, where it has a main one. */
  lead?: true;
  /**
   * The dial says where on the stage's own picture something happens, in
   * hertz: a theme may draw it as a needle on that picture's axis
   * (`dsp/StageNeedles.tsx`).
   */
  onScreen?: true;
}

export interface IStageGroupPlace {
  id: string;
  dials: readonly IStageDialPlace[];
  /** A group of another kind than the ones before it, set apart from them. */
  aside?: true;
}

export interface IStagePlaces {
  groups: readonly IStageGroupPlace[];
  /**
   * The page is a picture worked by hand, with its dials set round it as that
   * picture needs (a band's by its place on the curve, a loudspeaker's by the
   * room): an arrangement moves the card's own parts and leaves these where
   * they are, each still the knob it is.
   */
  own?: true;
  /**
   * What feeds what, in the engine's own order, by group: `in` is what
   * reaches the stage and `out` what leaves it. Only the stages whose groups
   * are steps of one path have one; a theme's cables are drawn from it.
   */
  flow?: readonly (readonly [string, string])[];
}

const exciterBand = (id: 'low' | 'mid' | 'high') =>
  ({
    id,
    dials: [
      { id: 'freq', onScreen: true },
      { id: 'range' },
      { id: 'drive' },
      { id: 'mix', lead: true },
      { id: 'texture' },
    ],
  }) as const;

const knobEqRange = (id: 'bass' | 'mid' | 'treble') =>
  ({
    id,
    dials: [{ id: 'gain', lead: true }, { id: 'freq' }, { id: 'focus' }],
  }) as const;

export const STAGE_PLACES = {
  normalizer: {
    groups: [
      { id: 'mode', dials: [{ id: 'ceiling', lead: true }, { id: 'target' }] },
    ],
  },
  denoise: {
    groups: [
      {
        id: 'hiss',
        dials: [
          { id: 'amount', lead: true },
          { id: 'limit' },
          { id: 'sensitivity' },
          { id: 'smoothing' },
        ],
      },
      {
        id: 'hum',
        dials: [
          { id: 'harmonics' },
          { id: 'depth', lead: true },
          { id: 'width' },
        ],
      },
      {
        id: 'clicks',
        dials: [{ id: 'sensitivity', lead: true }, { id: 'maxRepair' }],
      },
      { id: 'voice', dials: [{ id: 'amount', lead: true }] },
    ],
  },
  deEsser: {
    groups: [
      {
        id: 'find',
        dials: [
          { id: 'sensitivity', lead: true },
          { id: 'low' },
          { id: 'high' },
        ],
      },
      { id: 'reduce', dials: [{ id: 'range', lead: true }, { id: 'width' }] },
      {
        id: 'timing',
        dials: [{ id: 'attack', lead: true }, { id: 'release' }],
      },
      { id: 'where', dials: [{ id: 'keep', lead: true }] },
    ],
    // `chain_process_deesser`: what it listens to, where the S is, how fast
    // it answers, and the cut.
    flow: [
      ['in', 'where'],
      ['where', 'find'],
      ['find', 'timing'],
      ['timing', 'reduce'],
      ['reduce', 'out'],
    ],
  },
  dialogue: {
    groups: [
      { id: 'voices', dials: [{ id: 'clarity', lead: true }] },
      { id: 'guard', dials: [{ id: 'guard', lead: true }] },
    ],
  },
  exciter: {
    groups: [
      exciterBand('low'),
      exciterBand('mid'),
      exciterBand('high'),
      { id: 'align', aside: true, dials: [{ id: 'amount', lead: true }] },
      {
        id: 'organic',
        aside: true,
        dials: [
          { id: 'amount', lead: true },
          { id: 'focus', onScreen: true },
          { id: 'range' },
        ],
      },
    ],
    // `chain_exciter.cpp`: Timing first, then the three bands and Organic
    // side by side on what it gives them.
    flow: [
      ['in', 'align'],
      ['align', 'low'],
      ['align', 'mid'],
      ['align', 'high'],
      ['align', 'organic'],
      ['low', 'out'],
      ['mid', 'out'],
      ['high', 'out'],
      ['organic', 'out'],
    ],
  },
  // The Equaliser and the Curve are bands on their own picture, picked from a
  // row under it; the dials of `band` turn the picked one.
  eq: {
    groups: [
      {
        id: 'band',
        dials: [{ id: 'freq' }, { id: 'gain', lead: true }, { id: 'q' }],
      },
      {
        id: 'dynamics',
        dials: [{ id: 'threshold', lead: true }, { id: 'saturation' }],
      },
      {
        id: 'whole',
        dials: [
          { id: 'character' },
          { id: 'subsonic' },
          { id: 'saturation' },
          { id: 'monoBelow' },
        ],
      },
    ],
    // What a band's threshold hears is what reaches the bands, and what it
    // does is turn the band. The whole EQ's low cut plays before the bands and
    // the rest of it after them: it stands where most of it is.
    flow: [
      ['in', 'band'],
      ['in', 'dynamics'],
      ['dynamics', 'band'],
      ['band', 'whole'],
      ['whole', 'out'],
    ],
  },
  curve: {
    own: true,
    groups: [
      { id: 'curve', dials: [{ id: 'strength' }] },
      {
        id: 'band',
        dials: [{ id: 'freq' }, { id: 'gain', lead: true }, { id: 'q' }],
      },
    ],
  },
  bassForge: {
    groups: [
      {
        id: 'forge',
        dials: [
          { id: 'split', lead: true },
          { id: 'sub' },
          { id: 'presence' },
          { id: 'texture' },
          { id: 'drive' },
          { id: 'mix' },
        ],
      },
    ],
  },
  knobEq: {
    groups: [
      knobEqRange('bass'),
      knobEqRange('mid'),
      knobEqRange('treble'),
      { id: 'texture', aside: true, dials: [{ id: 'texture', lead: true }] },
    ],
  },
  bassPunch: {
    groups: [
      {
        id: 'punch',
        dials: [
          { id: 'split' },
          { id: 'attack', lead: true },
          { id: 'sustain' },
          { id: 'bloom' },
          { id: 'decay' },
          { id: 'duck' },
          { id: 'mix' },
        ],
      },
    ],
  },
  dimension: {
    groups: [
      { id: 'width', dials: [{ id: 'low' }, { id: 'mid' }, { id: 'high' }] },
      {
        id: 'split',
        dials: [{ id: 'low' }, { id: 'high' }, { id: 'decorrelation' }],
      },
    ],
  },
  room: {
    own: true,
    groups: [
      {
        id: 'character',
        dials: [
          { id: 'size', lead: true },
          { id: 'walls' },
          { id: 'decay' },
          { id: 'damping' },
        ],
      },
      {
        id: 'bass',
        dials: [{ id: 'crossover' }, { id: 'centre' }, { id: 'sub' }],
      },
      { id: 'stereo', dials: [{ id: 'music' }] },
      // The page's first look, before its own tuning is opened.
      {
        id: 'quick',
        dials: [
          { id: 'space', lead: true },
          { id: 'ambience' },
          { id: 'distance' },
        ],
      },
      // The loudspeaker picked on the picture.
      { id: 'speaker', dials: [{ id: 'distance' }, { id: 'level' }] },
    ],
  },
  dynamics: {
    groups: [
      { id: 'low', dials: [] },
      { id: 'mid', dials: [] },
      { id: 'high', dials: [] },
      {
        id: 'timing',
        aside: true,
        dials: [
          { id: 'attack', lead: true },
          { id: 'release' },
          { id: 'makeup' },
          { id: 'mix' },
        ],
      },
    ],
    flow: [
      ['in', 'low'],
      ['in', 'mid'],
      ['in', 'high'],
      ['low', 'timing'],
      ['mid', 'timing'],
      ['high', 'timing'],
    ],
  },
  maximizer: {
    groups: [
      { id: 'level', dials: [{ id: 'drive', lead: true }, { id: 'ceiling' }] },
      {
        id: 'timing',
        dials: [{ id: 'lookAhead', lead: true }, { id: 'release' }],
      },
    ],
  },
  master: {
    groups: [
      {
        id: 'level',
        dials: [
          { id: 'trim', lead: true },
          { id: 'ceiling' },
          { id: 'loudness' },
          { id: 'limiting' },
          { id: 'release' },
        ],
      },
    ],
  },
  crossfade: {
    groups: [{ id: 'fade', dials: [{ id: 'duration', lead: true }] }],
  },
  footsteps: {
    groups: [
      { id: 'steps', dials: [{ id: 'lift', lead: true }, { id: 'calm' }] },
      { id: 'voices', dials: [{ id: 'voices', lead: true }] },
      { id: 'environment', dials: [{ id: 'environment', lead: true }] },
    ],
  },
  // The headphone correction: a list to choose from, no dial.
  headset: { own: true, groups: [] },
  // The microphone's own (the Mic page's other cards are the rack's).
  micLowCut: {
    groups: [
      { id: 'below', dials: [{ id: 'cut', lead: true }, { id: 'proximity' }] },
      { id: 'pops', dials: [{ id: 'plosive', lead: true }] },
    ],
  },
  micGate: {
    groups: [
      {
        id: 'level',
        dials: [{ id: 'threshold', lead: true }, { id: 'range' }],
      },
      {
        id: 'time',
        dials: [
          { id: 'attack' },
          { id: 'hold' },
          { id: 'release', lead: true },
        ],
      },
    ],
  },
  micCleaner: {
    // One dial with its sentence beside it.
    own: true,
    groups: [{ id: 'voice', dials: [{ id: 'strength', lead: true }] }],
  },
  micLevel: {
    groups: [
      { id: 'level', dials: [{ id: 'target', lead: true }, { id: 'maxLift' }] },
    ],
  },
  micReverb: {
    groups: [
      {
        id: 'tail',
        dials: [{ id: 'mix', lead: true }, { id: 'decay' }, { id: 'predelay' }],
      },
      {
        id: 'colour',
        dials: [{ id: 'tone', lead: true }, { id: 'lowCut' }, { id: 'width' }],
      },
      { id: 'duck', dials: [{ id: 'depth', lead: true }] },
    ],
  },
  // What Windows adds to the microphone: words and a switch, no dial.
  micOwn: { own: true, groups: [] },
} as const satisfies Record<string, IStagePlaces>;

export type TPlacedStage = keyof typeof STAGE_PLACES;

type TGroupsOf<Stage extends TPlacedStage> =
  (typeof STAGE_PLACES)[Stage]['groups'][number];
type TDialsOf<Stage extends TPlacedStage, Group> = Group extends {
  id: infer GroupId extends string;
  dials: infer Dials;
}
  ? Dials extends readonly { id: infer DialId extends string }[]
    ? `${Stage}.${GroupId}.${DialId}`
    : never
  : never;

/** A dial's place, as its page names it: `exciter.low.freq`. */
export type TStagePlace = {
  [Stage in TPlacedStage]: TDialsOf<Stage, TGroupsOf<Stage>>;
}[TPlacedStage];

export const isPlacedStage = (stage: string): stage is TPlacedStage =>
  Object.prototype.hasOwnProperty.call(STAGE_PLACES, stage);

const PLACES: ReadonlyMap<string, IStageDialPlace> = new Map(
  Object.entries(STAGE_PLACES).flatMap(([stage, { groups }]) =>
    (groups as readonly IStageGroupPlace[]).flatMap((group) =>
      group.dials.map(
        (dial) => [`${stage}.${group.id}.${dial.id}`, dial] as const,
      ),
    ),
  ),
);

/**
 * Where a dial stands among the colours a skin gives its groups and its small
 * dials: its group's place on the page, and its own among that group's
 * trims. A desk paints every strip's second knob green.
 */
export const stageOrderAt = (
  place: TStagePlace,
): { group: number; trim: number } => {
  const [stage, group] = place.split('.');
  const groups: readonly IStageGroupPlace[] = isPlacedStage(stage)
    ? STAGE_PLACES[stage].groups
    : [];
  const at = groups.findIndex(({ id }) => id === group);
  const trims = (groups[at]?.dials ?? []).filter(({ lead }) => !lead);
  return {
    group: at,
    trim: trims.findIndex(({ id }) => `${stage}.${group}.${id}` === place),
  };
};

/** What the list says of a place. */
export const stageDialAt = (place: TStagePlace): IStageDialPlace => {
  const dial = PLACES.get(place);
  if (dial === undefined) {
    // The type names every place there is, so a miss is a list and a type
    // that no longer agree.
    throw new Error(`No dial at ${place}`);
  }
  return dial;
};

/** Whether a stage's page keeps its dials as they are (`IStagePlaces.own`). */
export const keepsOwnDials = (stage: TPlacedStage): boolean =>
  (STAGE_PLACES[stage] as IStagePlaces).own === true;

/** Every place of a stage, in the page's order. */
export const placesOf = (stage: TPlacedStage): string[] =>
  [...PLACES.keys()].filter((place) => place.startsWith(`${stage}.`));

export const flowOf = (
  stage: TPlacedStage,
): readonly (readonly [string, string])[] =>
  (STAGE_PLACES[stage] as IStagePlaces).flow ?? [];
