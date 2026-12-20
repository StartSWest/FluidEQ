/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { REFERENCE_SLOPE_DB_PER_DECADE } from '../referenceCurve';
import { SOUND_BAND_HZ, type ISoundFigures } from '../soundChat/soundChat';

/**
 * Where a measured record stands against the balance Smart correction holds
 * every record to (`referenceCurve.ts`): too much here, too little there,
 * third octave by third octave.
 *
 * The reference is that same line, on this measurement's axis. Smart
 * correction reads a spectrum bin by bin, where pink noise falls ten
 * decibels a decade; a third-octave spectrum (`soundMeter.ts`) sums wider
 * and wider bands, and pink noise is flat on it. So the slope here is the
 * reference's with those ten taken off.
 */
export const SMART_SLOPE_DB_PER_DECADE = REFERENCE_SLOPE_DB_PER_DECADE + 10;

/**
 * The stretch that is judged. Under 50 Hz and over 12.5 kHz a record's own
 * roll-off - a master's subsonic filter, an encoder's lowpass - reads as a
 * lack, and lifting it back is lifting nothing.
 */
export const SMART_FROM_HZ = 50;
export const SMART_TO_HZ = 12_500;
/** A band this far down was not heard; the meter's floor is -120. */
const UNHEARD_DB = -100;
/** Fewer judged bands than this is not a record's balance. */
export const SMART_FEWEST_BANDS = 12;
/** The level is taken where every record has sound. */
const LEVEL_FROM_HZ = 100;
const LEVEL_TO_HZ = 8_000;

export interface ISmartBalance {
  /**
   * Each third octave over (+) or under (-) the balance, dB, smoothed across
   * an octave so only tone is read and never one note. Zero where not judged.
   */
  deviationDb: number[];
  judged: boolean[];
}

const mean = (values: readonly number[]): number =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

const median = (values: readonly number[]): number => {
  const sorted = [...values].sort((a, b) => a - b);
  const half = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[half]
    : (sorted[half - 1] + sorted[half]) / 2;
};

/** A record's balance, or nothing where too little of it was heard. */
export const smartBalance = (
  spectrumDb: readonly number[],
): ISmartBalance | undefined => {
  const judged = SOUND_BAND_HZ.map(
    (hz, band) =>
      hz >= SMART_FROM_HZ * 0.99 &&
      hz <= SMART_TO_HZ * 1.01 &&
      (spectrumDb[band] ?? UNHEARD_DB) > UNHEARD_DB,
  );
  if (judged.filter(Boolean).length < SMART_FEWEST_BANDS) {
    return undefined;
  }
  const raw = SOUND_BAND_HZ.map(
    (hz, band) =>
      (spectrumDb[band] ?? 0) - SMART_SLOPE_DB_PER_DECADE * Math.log10(hz),
  );
  const smoothed = raw.map((_, band) => {
    let sum = 0;
    let weight = 0;
    for (let near = band - 2; near <= band + 2; near += 1) {
      if (judged[near]) {
        const counts = 3 - Math.abs(near - band);
        sum += raw[near] * counts;
        weight += counts;
      }
    }
    return weight > 0 ? sum / weight : 0;
  });
  const middle = smoothed.filter(
    (_, band) =>
      judged[band] &&
      SOUND_BAND_HZ[band] >= LEVEL_FROM_HZ &&
      SOUND_BAND_HZ[band] <= LEVEL_TO_HZ,
  );
  // The middle one, not the mean: a record with far too much top is level
  // everywhere else, and a mean would read the rest of it as lacking.
  const level = median(
    middle.length > 0 ? middle : smoothed.filter((_, band) => judged[band]),
  );
  return {
    deviationDb: smoothed.map((value, band) =>
      judged[band] ? value - level : 0,
    ),
    judged,
  };
};

/** The mean deviation between two frequencies, or 0 where none was judged. */
export const smartDeviation = (
  balance: ISmartBalance | undefined,
  fromHz: number,
  toHz: number,
): number => {
  if (!balance) {
    return 0;
  }
  const inside = balance.deviationDb.filter(
    (_, band) =>
      balance.judged[band] &&
      SOUND_BAND_HZ[band] >= fromHz * 0.99 &&
      SOUND_BAND_HZ[band] <= toHz * 1.01,
  );
  return inside.length > 0 ? mean(inside) : 0;
};

/** Songs this close in a band agree about it. */
const AGREE_WITHIN_DB = 3;
/** Past this much further apart they are corrected a quarter as far. */
const DISAGREE_OVER_DB = 9;
export const SMART_LEAST_AGREEMENT = 0.25;

/**
 * How far an album's songs agree, band by band, as what a correction there
 * is multiplied by: 1 where they are within 3 dB of one another, down to a
 * quarter from about 10 dB apart. A band the ballad has too much of and
 * the single too little of is nobody's fault to correct for both. Each song
 * is read against its own level, so a quiet song is not a dull one.
 */
export const smartAgreement = (
  songs: readonly ISoundFigures[] | undefined,
): number[] => {
  if (!songs || songs.length < 2) {
    return SOUND_BAND_HZ.map(() => 1);
  }
  const shapes = songs.map((song) => {
    const level = mean(song.spectrumDb);
    return song.spectrumDb.map((value) => value - level);
  });
  return SOUND_BAND_HZ.map((_, band) => {
    const values = shapes.map((shape) => shape[band] ?? 0);
    const apart = Math.max(...values) - Math.min(...values);
    return Math.max(
      SMART_LEAST_AGREEMENT,
      Math.min(1, 1 - (apart - AGREE_WITHIN_DB) / DISAGREE_OVER_DB),
    );
  });
};
