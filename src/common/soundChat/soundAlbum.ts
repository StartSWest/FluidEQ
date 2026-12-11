/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ISoundFigures } from './soundChat';

/**
 * A whole album as one reference (Ivan, 2026-12-09: "add an album from your
 * library so the agent tune a preset for the whole album ... lets make sure
 * we have a safe limit so users dont go crazy with an album with lot of
 * sounds and it will smartly analyze and picks some songs from the album to
 * get a mid on the preset").
 *
 * It was five songs chosen to stand for the album, its quietest to its
 * loudest. He then asked for the album itself (2026-12-10: "make sure both
 * smart EQ and AI tune on album works with all songs in the album and no
 * more than 20 so it only tune the first max 20"): a preset for an album is
 * made of every song of it, and the limit is there for the box set - a
 * hundred songs and an hour of the member's player - which gives its first
 * twenty. A stretch of each is measured, and the album's sound is what they
 * have in common.
 */

/** Most songs measured for one album: its first ones, in its own order. */
export const SOUND_ALBUM_SONGS = 20;
/** Seconds of each chosen song that are measured. */
export const SOUND_ALBUM_SECONDS = 120;
/** What choosing needs to know of a song. */
export interface IAlbumSong {
  id: string;
  seconds?: number;
  /** Its loudness, where the Library has measured it. */
  integratedLufs?: number;
}

/**
 * The songs an album is measured by: all of them, in the album's own order,
 * and the first `most` of a longer one. The same album gives the same
 * songs.
 */
export const pickAlbumSongs = <T extends IAlbumSong>(
  songs: readonly T[],
  most = SOUND_ALBUM_SONGS,
): T[] => songs.slice(0, most);

/** The stretch of a song that is measured: past its intro, never past its end. */
export const albumStretch = (
  seconds: number | undefined,
): { from: number; seconds: number } => {
  const whole = seconds ?? SOUND_ALBUM_SECONDS;
  const length = Math.max(10, Math.min(SOUND_ALBUM_SECONDS, whole));
  return {
    from: Math.max(0, Math.min(whole * 0.2, whole - length)),
    seconds: length,
  };
};

const mean = (values: readonly number[]): number =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

const tenth = (value: number): number => Math.round(value * 10) / 10;

const meanOf = (
  all: readonly ISoundFigures[],
  read: (figures: ISoundFigures) => number | undefined,
): number | undefined => {
  const values = all.map(read).filter((value) => value !== undefined);
  return values.length === all.length ? tenth(mean(values)) : undefined;
};

/**
 * What the measured songs have in common: each band's level and each figure
 * as their mean, song by song, so a long song weighs what a short one does.
 * The true peak is the highest of them, which is the one a limiter meets.
 * Undefined with nothing measured.
 */
export const albumFigures = (
  all: readonly ISoundFigures[],
): ISoundFigures | undefined => {
  if (all.length === 0) {
    return undefined;
  }
  const bands = Math.min(...all.map((figures) => figures.spectrumDb.length));
  const integratedLufs = meanOf(all, (figures) => figures.integratedLufs);
  const maxShortTermLufs = meanOf(all, (figures) => figures.maxShortTermLufs);
  const crestDb = meanOf(all, (figures) => figures.crestDb);
  const rangeLu = meanOf(all, (figures) => figures.rangeLu);
  const sideDb = meanOf(all, (figures) => figures.sideDb);
  const peaks = all
    .map((figures) => figures.truePeakDbtp)
    .filter((value) => value !== undefined);
  return {
    seconds: tenth(all.reduce((sum, figures) => sum + figures.seconds, 0)),
    spectrumDb: Array.from({ length: bands }, (_, band) =>
      tenth(mean(all.map((figures) => figures.spectrumDb[band]))),
    ),
    ...(integratedLufs !== undefined ? { integratedLufs } : {}),
    ...(maxShortTermLufs !== undefined ? { maxShortTermLufs } : {}),
    ...(peaks.length === all.length
      ? { truePeakDbtp: Math.max(...peaks) }
      : {}),
    ...(crestDb !== undefined ? { crestDb } : {}),
    ...(rangeLu !== undefined ? { rangeLu } : {}),
    ...(sideDb !== undefined ? { sideDb } : {}),
  };
};

/**
 * How far apart the measured songs are, band by band: the widest gap between
 * two of them in any third octave, and across their loudness. A small spread
 * is an album one preset fits; a large one is a compilation, and says so.
 */
export const albumSpread = (
  all: readonly ISoundFigures[],
): { bandsDb: number; loudnessLu?: number } => {
  const bands = Math.min(...all.map((figures) => figures.spectrumDb.length));
  // Each song against its own level, so a quiet song is not a dull one.
  const shapes = all.map((figures) => {
    const level = mean(figures.spectrumDb.slice(0, bands));
    return figures.spectrumDb.slice(0, bands).map((value) => value - level);
  });
  const widest = Math.max(
    0,
    ...Array.from({ length: bands }, (_, band) => {
      const values = shapes.map((shape) => shape[band]);
      return Math.max(...values) - Math.min(...values);
    }),
  );
  const loud = all
    .map((figures) => figures.integratedLufs)
    .filter((value) => value !== undefined);
  return {
    bandsDb: tenth(widest),
    ...(loud.length === all.length && loud.length > 1
      ? { loudnessLu: tenth(Math.max(...loud) - Math.min(...loud)) }
      : {}),
  };
};
