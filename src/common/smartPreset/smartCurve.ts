/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { FilterTypeEnum } from '../constants';
import { DSP_DEFAULTS, type IEqSettings } from '../dsp/chain';
import { SOUND_BAND_HZ } from '../soundChat/soundChat';
import {
  SOUND_BAND_REACH_DB,
  SOUND_CURVE_BANDS_MAX,
} from '../soundChat/soundDraft';

/**
 * A change of tone, asked for third octave by third octave, made into bands
 * of the Curve.
 *
 * The bands are few and stand at fixed places - a shelf at each end and five
 * wide bells between - so the same record always gives the same curve and a
 * row of its card reads the same from one run to the next. Where the curve
 * it starts from already has a band of that shape there, that band is moved
 * and no second one is laid beside it.
 *
 * What a band does is asked of the caller (`gainAt`): the Preset layer plays
 * each band at its curve's model Q, which widens or narrows with the gain,
 * so the gains are found by trying them against the real response and never
 * by adding bells up on paper.
 */

type TBand = IEqSettings['bands'][number];

/** What a curve does at a frequency, dB, as the Preset layer plays it. */
export type TCurveGain = (curve: IEqSettings, hz: number) => number;

const PLACES: readonly {
  type: FilterTypeEnum;
  frequency: number;
  quality: number;
}[] = [
  { type: FilterTypeEnum.LSC, frequency: 80, quality: 0.7 },
  { type: FilterTypeEnum.PK, frequency: 200, quality: 1 },
  { type: FilterTypeEnum.PK, frequency: 500, quality: 1 },
  { type: FilterTypeEnum.PK, frequency: 1_250, quality: 1 },
  { type: FilterTypeEnum.PK, frequency: 3_150, quality: 1 },
  { type: FilterTypeEnum.PK, frequency: 6_300, quality: 1 },
  { type: FilterTypeEnum.HSC, frequency: 10_000, quality: 0.7 },
];

/** A starting curve with this many bands of its own is moved by them alone. */
const OWN_BANDS_ENOUGH = 5;
/** A band of the starting curve this near a place is that place's band. */
const SAME_PLACE_OCTAVES = 1 / 3;
/** A new band under this does nothing worth a row; it is left out. */
export const SMART_LEAST_BAND_DB = 0.5;
/** A band already there is left as it was for less than this. */
const LEAST_MOVE_DB = 0.3;
const ROUNDS = 4;
const STEP_DB = 0.5;

export interface ISmartCurveMove {
  /** The band's place among the curve's bands. */
  index: number;
  /** What it was moved by, dB; a new band's whole gain. */
  byDb: number;
  fresh: boolean;
}

export interface ISmartCurveAsk {
  /** The curve to start from: the genre's, or none. */
  start?: IEqSettings | undefined;
  /** The change wanted at each of `SOUND_BAND_HZ`, dB. */
  targetDb: readonly number[];
  /** Which of those bands count toward the fit. */
  counted: readonly boolean[];
  /** How far one band may move from where it started: up, and down. */
  reach: { upDb: number; downDb: number };
  gainAt: TCurveGain;
}

/** `a·x = b` for a small square system, by elimination with pivoting. */
const solved = (a: number[][], b: number[]): number[] => {
  const size = b.length;
  const rows = a.map((row, index) => [...row, b[index]]);
  for (let column = 0; column < size; column += 1) {
    let pivot = column;
    for (let row = column + 1; row < size; row += 1) {
      if (Math.abs(rows[row][column]) > Math.abs(rows[pivot][column])) {
        pivot = row;
      }
    }
    [rows[column], rows[pivot]] = [rows[pivot], rows[column]];
    const lead = rows[column][column];
    if (Math.abs(lead) > 1e-12) {
      for (let row = 0; row < size; row += 1) {
        if (row !== column) {
          const by = rows[row][column] / lead;
          for (let at = column; at <= size; at += 1) {
            rows[row][at] -= by * rows[column][at];
          }
        }
      }
    }
  }
  return rows.map((row, index) =>
    Math.abs(row[index]) > 1e-12 ? row[size] / row[index] : 0,
  );
};

const tenth = (value: number): number => Math.round(value * 10) / 10;

const emptyCurve = (): IEqSettings => ({
  ...DSP_DEFAULTS.eq,
  enabled: true,
  presetId: '',
  bands: [],
});

/**
 * The curve that plays `start` changed by `targetDb`, and which of its bands
 * moved. With nothing worth moving it is `start` itself, untouched.
 */
export const fitSmartCurve = ({
  start,
  targetDb,
  counted,
  reach,
  gainAt,
}: ISmartCurveAsk): {
  curve: IEqSettings | undefined;
  moves: ISmartCurveMove[];
} => {
  const base = start ?? emptyCurve();
  const bands: TBand[] = base.bands.map((band) => ({ ...band }));
  // Each place's band: one of the starting curve's, or a new one at its end.
  const slots: { index: number; from: number; fresh: boolean }[] = [];
  // A genre's curve is a whole graphic equaliser already, fifteen bands from
  // end to end: those are the bands that move, and none is laid beside them.
  // (Looked for at the fixed places only, a genre's curve gave four bands to
  // move and no room for a fifth, and a record 5 dB heavy at the bottom came
  // back with its bottom untouched.)
  const own = bands
    .map((band, index) => ({ band, index }))
    .filter(
      ({ band }) =>
        band.enabled &&
        !band.dynamic &&
        (band.type === FilterTypeEnum.PK ||
          band.type === FilterTypeEnum.LSC ||
          band.type === FilterTypeEnum.HSC),
    );
  if (own.length >= OWN_BANDS_ENOUGH) {
    own.forEach(({ band, index }) =>
      slots.push({ index, from: band.gainDb, fresh: false }),
    );
  }
  (own.length >= OWN_BANDS_ENOUGH ? [] : PLACES).forEach((place) => {
    const at = bands.findIndex(
      (band, index) =>
        band.enabled &&
        !band.dynamic &&
        band.type === place.type &&
        Math.abs(Math.log2(band.frequency / place.frequency)) <=
          SAME_PLACE_OCTAVES &&
        !slots.some((slot) => slot.index === index),
    );
    if (at >= 0) {
      slots.push({ index: at, from: bands[at].gainDb, fresh: false });
    } else if (bands.length < SOUND_CURVE_BANDS_MAX) {
      bands.push({
        enabled: true,
        type: place.type,
        frequency: place.frequency,
        gainDb: 0,
        quality: place.quality,
        dynamic: false,
        thresholdDb: -24,
      });
      slots.push({ index: bands.length - 1, from: 0, fresh: true });
    }
  });

  const at = SOUND_BAND_HZ.map((_, band) => band).filter(
    (band) => counted[band],
  );
  const curveOf = (list: readonly TBand[]): IEqSettings => ({
    ...base,
    bands: [...list],
    sourceBands: list.map((band) => ({ ...band })),
  });
  const heard = (list: readonly TBand[]): number[] => {
    const curve = curveOf(list);
    return at.map((band) => gainAt(curve, SOUND_BAND_HZ[band]));
  };
  const wanted = heard(base.bands).map(
    (value, row) => value + (targetDb[at[row]] ?? 0),
  );
  const held = (slot: (typeof slots)[number], gain: number): number =>
    Math.max(
      Math.max(-SOUND_BAND_REACH_DB, slot.from - reach.downDb),
      Math.min(Math.min(SOUND_BAND_REACH_DB, slot.from + reach.upDb), gain),
    );

  for (let round = 0; round < ROUNDS && slots.length > 0; round += 1) {
    const now = heard(bands);
    const short = wanted.map((value, row) => value - now[row]);
    // What half a decibel more on each band does, at every counted band.
    const does = slots.map((slot) => {
      const tried = bands.map((band, index) =>
        index === slot.index
          ? { ...band, gainDb: band.gainDb + STEP_DB }
          : band,
      );
      return heard(tried).map((value, row) => (value - now[row]) / STEP_DB);
    });
    const size = slots.length;
    const normal = does.map((one) =>
      does.map((other) =>
        one.reduce((sum, value, row) => sum + value * other[row], 0),
      ),
    );
    // A little held back on every band: two that overlap must not be driven
    // apart, one up and one down, to buy a tenth of a decibel of fit.
    const ridge =
      0.03 *
      (normal.reduce((sum, row, index) => sum + row[index], 0) / size || 1);
    const step = solved(
      normal.map((row, index) =>
        row.map((value, column) => (index === column ? value + ridge : value)),
      ),
      does.map((one) =>
        one.reduce((sum, value, row) => sum + value * short[row], 0),
      ),
    );
    slots.forEach((slot, index) => {
      bands[slot.index] = {
        ...bands[slot.index],
        gainDb: held(slot, bands[slot.index].gainDb + step[index]),
      };
    });
  }

  const moves: ISmartCurveMove[] = [];
  const dropped = new Set<number>();
  slots.forEach((slot) => {
    const gain = tenth(bands[slot.index].gainDb);
    const byDb = tenth(gain - slot.from);
    if (slot.fresh && Math.abs(gain) < SMART_LEAST_BAND_DB) {
      dropped.add(slot.index);
    } else if (!slot.fresh && Math.abs(byDb) < LEAST_MOVE_DB) {
      bands[slot.index] = { ...bands[slot.index], gainDb: slot.from };
    } else {
      bands[slot.index] = { ...bands[slot.index], gainDb: gain };
      moves.push({ index: slot.index, byDb, fresh: slot.fresh });
    }
  });
  if (moves.length === 0) {
    return { curve: start, moves: [] };
  }
  // New bands stand after the starting curve's, so one dropped moves no
  // starting band; the ones kept are counted again from where they now stand.
  const kept = bands.filter((_, index) => !dropped.has(index));
  return {
    curve: curveOf(kept),
    moves: moves.map((move) => ({
      ...move,
      index: kept.indexOf(bands[move.index]),
    })),
  };
};
