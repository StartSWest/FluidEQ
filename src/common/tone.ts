/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { FilterTypeEnum, IFilter } from './constants';

/**
 * Bass, Mid and Treble, the way an amplifier has them, and Tilt, as a layer
 * of their own.
 *
 * A shelf at each end where Baxandall put them in 1952, and a broad bell at
 * 1 kHz between them (`TONE_SHAPES`): Bass is the bass, Treble is the top
 * octave and a half, and raising both leaves the middle alone. Tilt turns the
 * whole balance about 700 Hz at once (`TILT_SHELVES`).
 *
 * FILTERS OF THEIR OWN, NEVER THE USER'S BANDS. The dials used to be
 * fitted into the bands by least squares over the whole rack, so turning
 * Treble rewrote a tuning somebody had made by hand, and the dials' positions
 * were kept on one machine beside it. Ivan asked for the tone as a curve of its
 * own that leaves his EQ alone (2026-09-23: "ghost the tone into a new eq curve
 * so it doent affect user e settings ... it jumps into EQ mode category"):
 * filters written as their own layer (`fluideq-<slug>-tone.txt`), in Your
 * EQ's group of the EQ mode menu, saved with the profile like every other
 * layer. Bands that already carried a fitted tone when this landed keep it;
 * the dials start from zero.
 */
export interface ITone {
  /** dB at the bottom. */
  bass: number;
  /** dB through the middle. */
  mid: number;
  /** dB at the top. */
  treble: number;
  /**
   * dB at the top and its opposite at the bottom, level about 700 Hz: above
   * zero brighter, below it warmer. A tone saved before the dial existed has
   * none, which reads as zero (`toTone`).
   */
  tilt: number;
}

export type TToneKnob = keyof ITone;

/** The three dials that are one filter each. */
export type TToneBandKnob = Exclude<TToneKnob, 'tilt'>;

export const FLAT_TONE: ITone = { bass: 0, mid: 0, treble: 0, tilt: 0 };

/** Low to high, the order a tone stack is read in, and Tilt over all of it. */
export const TONE_KNOBS: readonly TToneKnob[] = [
  'bass',
  'mid',
  'treble',
  'tilt',
];

const TONE_BAND_KNOBS: readonly TToneBandKnob[] = ['bass', 'mid', 'treble'];

/**
 * How far each of Bass, Mid and Treble goes. Ivan's number, 2026-09-20, from
 * when the tone was fitted into bands and sixteen left four decibels of room
 * under a band's twenty. Filters of its own need no room; the dials keep the
 * travel he set.
 */
export const TONE_MAX_DB = 16;

/**
 * How far Tilt goes: six decibels up at one end and six down at the other.
 * A tilt corrects a balance — a headphone a little bright, a record a little
 * dark — and a decibel or two is most of its use; twelve between the ends is
 * already another headphone.
 */
export const TILT_MAX_DB = 6;

/** Each dial's travel, either side of zero. */
export const toneTravel = (knob: TToneKnob): number =>
  knob === 'tilt' ? TILT_MAX_DB : TONE_MAX_DB;

/**
 * Where the dials work, as a hi-fi amplifier's do (Ivan, 2026-09-23: "make
 * sure tone curves are professional ones").
 *
 * The shelves turn over at Baxandall's own 100 Hz and 10 kHz, and act from
 * about 300 Hz and 3.5 kHz outward, which is where a present-day amplifier's
 * specification puts its turnover. Measured at +6 on a dial: Bass gives 5.6 dB
 * at 50 Hz, 1.0 at 150 Hz and 0.1 at 300 Hz; Treble 0.4 dB at 5 kHz, 3.0 at
 * 10 kHz and 5.6 at 20 kHz. The Mid is a bell at 1 kHz as broad as a band's
 * 0.7, the width a three-band channel strip gives its middle.
 *
 * The first shapes were shelves at 250 Hz and 2.5 kHz with a Q of 0.5: Bass
 * put 3.7 dB into 200 Hz and Treble 4.8 into 5 kHz, which is warmth and
 * presence rather than bass and treble.
 *
 * BUTTERWORTH SHELVES, Q 0.707, because that is the shelf the FluidEQ Engine
 * builds analog-matched (`biquad_matched.cpp`, `playsAnalogMatched`): the
 * Tone is in Your EQ's group, so that group's Treble choice, Precise or
 * Classic, decides how all the dials play, and the graph draws whichever
 * plays. At 0.5 neither shelf could follow the choice, and only the Mid did.
 * Band Q reshapes the Mid alone; Studio and Double scale every dial, as they
 * do a band.
 */
export const TONE_SHAPES: Readonly<
  Record<TToneBandKnob, Pick<IFilter, 'type' | 'frequency' | 'quality'>>
> = {
  bass: { type: FilterTypeEnum.LSC, frequency: 100, quality: Math.SQRT1_2 },
  mid: { type: FilterTypeEnum.PK, frequency: 1_000, quality: 0.7 },
  treble: {
    type: FilterTypeEnum.HSC,
    frequency: 10_000,
    quality: Math.SQRT1_2,
  },
};

/**
 * Where Tilt leaves the level alone: 700 Hz as near as eight whole-hertz
 * corners an octave apart allow. The file writes a corner to the hertz
 * (`clampFrequency`), and from 700 the lowest is 87.5, written 88 — which
 * moved the pivot off level by the slip between 88 and its partner's mirror.
 */
export const TILT_PIVOT_HZ = 704;

/** How many octaves apart Tilt's shelves stand, below the pivot and above. */
const TILT_OCTAVES = [3, 2, 1, 0] as const;

/** One of Tilt's filters: a shelf, and the share of the dial it carries. */
export interface ITiltShelf extends Pick<
  IFilter,
  'type' | 'frequency' | 'quality'
> {
  /** The shelf's gain over the dial's: -1/4 below the pivot, +1/4 above. */
  share: number;
}

const tiltShelf = (
  type: FilterTypeEnum,
  frequency: number,
  share: number,
): ITiltShelf => ({ type, frequency, quality: Math.SQRT1_2, share });

/**
 * Tilt as eight Butterworth shelves an octave apart, a quarter of the dial
 * each: low shelves at 88, 176, 352 and 704 Hz going down and high shelves
 * at 704, 1408, 2816 and 5632 Hz going up (for a dial above zero). A tilt is
 * a slope, and this is one: about 1 dB an octave at +3, from 100 Hz to 5 kHz.
 *
 * Measured at +3, analog-matched (what Precise plays and the graph draws):
 * -3.00 dB at 20 Hz, -2.45 at 100 Hz, -1.28 at 300 Hz, 0.00 at 704 Hz (-0.01
 * at 700), +1.94 at 3 kHz, +2.93 at 10 kHz and +2.99 at 20 kHz; the cookbook
 * (Classic, and Equalizer APO) is within 0.03 dB of that at 44.1 and 48 kHz.
 * Each low shelf is the exact reciprocal of the high shelf as far above the
 * pivot as it is below it, so the pivot stays level whatever the dial and
 * whichever design plays.
 *
 * Not two shelves at the pivot, the quick answer: a Butterworth low and high
 * shelf at one frequency multiply into a fourth-order step, not a slope. At
 * +3 that is -2.6 dB at 350 Hz and +2.6 at 1.4 kHz, flat from there outward —
 * a shelf each way that moves the octave round the pivot and nothing else. A
 * first-order pair would slope, but the engine builds no first-order shelf
 * that Precise and Classic could both move. Butterworth, Q 0.707, for the
 * reason the other dials are (`TONE_SHAPES`), and lines both engines read.
 */
export const TILT_SHELVES: readonly ITiltShelf[] = [
  ...TILT_OCTAVES.map((octaves) =>
    tiltShelf(FilterTypeEnum.LSC, TILT_PIVOT_HZ / 2 ** octaves, -1 / 4),
  ),
  ...[...TILT_OCTAVES]
    .reverse()
    .map((octaves) =>
      tiltShelf(FilterTypeEnum.HSC, TILT_PIVOT_HZ * 2 ** octaves, 1 / 4),
    ),
];

/** One dial's value within its travel, to the tenth the dials step by. */
const dialValue = (knob: TToneKnob, value: unknown): number => {
  const travel = toneTravel(knob);
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.round(Math.min(travel, Math.max(-travel, value)) * 10) / 10
    : 0;
};

export const hasTone = (tone: ITone | undefined): boolean =>
  tone !== undefined && TONE_KNOBS.some((knob) => tone[knob] !== 0);

/**
 * Whether a value is a tone as the window sends one: four numbers, each one
 * finite. Anything else is refused rather than read as flat, which would
 * clear somebody's tone over a malformed message.
 */
export const isToneValues = (value: unknown): value is ITone =>
  typeof value === 'object' &&
  value !== null &&
  TONE_KNOBS.every(
    (knob) =>
      knob in value &&
      typeof (value as Record<string, unknown>)[knob] === 'number' &&
      Number.isFinite((value as Record<string, unknown>)[knob]),
  );

/**
 * A tone as stored or asked for, bounded to the dials' travel, or undefined
 * when every dial is at zero: no tone is no layer, the way a flat EQ has no
 * chip. A field missing or not a number reads as that dial at zero, which is
 * how a tone saved before Tilt existed comes back.
 */
export const toTone = (value: unknown): ITone | undefined => {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  const stored: Partial<Record<TToneKnob, unknown>> = value;
  const tone: ITone = {
    bass: dialValue('bass', stored.bass),
    mid: dialValue('mid', stored.mid),
    treble: dialValue('treble', stored.treble),
    tilt: dialValue('tilt', stored.tilt),
  };
  return hasTone(tone) ? tone : undefined;
};

type TToneFilter = Pick<IFilter, 'type' | 'frequency' | 'gain' | 'quality'>;

/**
 * How far a written Q may sit from its dial's own and still be that dial: the
 * file carries two places (a Butterworth 0.7071 is written 0.71), and the
 * engine takes a shelf this close as Butterworth.
 */
const TONE_QUALITY_TOLERANCE = 0.02;

/**
 * How far apart Tilt's eight shelves may read and still be one dial. Each
 * carries a quarter of it written to the hundredth, so each reads back within
 * 0.02 dB of the dial and two of them within 0.04 of each other; a shelf
 * edited by hand moves further than that, and is then no dial at all.
 */
const TILT_READING_TOLERANCE = 0.05;

const isShape = (
  shape: Pick<IFilter, 'type' | 'frequency' | 'quality'>,
  filter: TToneFilter,
): boolean =>
  shape.type === filter.type &&
  Math.abs(shape.frequency - filter.frequency) < 1 &&
  Math.abs(shape.quality - filter.quality) <= TONE_QUALITY_TOLERANCE;

/**
 * The dials a Tone file's filters still are, and how many filters are not a
 * dial at all: each of Bass, Mid and Treble is one of `TONE_SHAPES` with only
 * its gain moved, and Tilt is all eight of `TILT_SHELVES` agreeing on one
 * value. A Tilt with a shelf missing or moved on its own is eight filters no
 * dial can hold, counted as such — read back as some tilt, the next write
 * would quietly replace the hand edit with a curve nobody drew.
 */
export const readToneFilters = (
  filters: readonly TToneFilter[],
): { tone: ITone; unsupported: number } => {
  const tone: ITone = { ...FLAT_TONE };
  const taken = new Set<TToneBandKnob>();
  const tiltReadings = new Map<ITiltShelf, number>();
  let unsupported = 0;
  filters.forEach((filter) => {
    const knob = TONE_BAND_KNOBS.find(
      (candidate) =>
        !taken.has(candidate) && isShape(TONE_SHAPES[candidate], filter),
    );
    if (knob !== undefined) {
      if (Math.abs(filter.gain) > TONE_MAX_DB) {
        unsupported += 1;
        return;
      }
      taken.add(knob);
      tone[knob] = filter.gain;
      return;
    }
    const shelf = TILT_SHELVES.find(
      (candidate) => !tiltReadings.has(candidate) && isShape(candidate, filter),
    );
    if (shelf === undefined) {
      unsupported += 1;
      return;
    }
    tiltReadings.set(shelf, filter.gain / shelf.share);
  });
  if (tiltReadings.size > 0) {
    const readings = [...tiltReadings.values()];
    const tilt =
      readings.reduce((sum, reading) => sum + reading, 0) / readings.length;
    const isOneDial =
      tiltReadings.size === TILT_SHELVES.length &&
      readings.every(
        (reading) => Math.abs(reading - tilt) <= TILT_READING_TOLERANCE,
      ) &&
      Math.abs(tilt) <= TILT_MAX_DB + TILT_READING_TOLERANCE;
    if (isOneDial) {
      tone.tilt = tilt;
    } else {
      unsupported += tiltReadings.size;
    }
  }
  return { tone, unsupported };
};

/** The filters the layer is written as, for every dial away from zero. */
export const getToneFilters = (tone: ITone | undefined): TToneFilter[] => {
  const bounded = toTone(tone);
  if (!bounded) {
    return [];
  }
  const bands = TONE_BAND_KNOBS.filter((knob) => bounded[knob] !== 0).map(
    (knob) => ({ ...TONE_SHAPES[knob], gain: bounded[knob] }),
  );
  const tilt =
    bounded.tilt === 0
      ? []
      : TILT_SHELVES.map(({ type, frequency, quality, share }) => ({
          type,
          frequency,
          quality,
          gain: share * bounded.tilt,
        }));
  return [...bands, ...tilt];
};
