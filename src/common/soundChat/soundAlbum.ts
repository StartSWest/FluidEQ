/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ISoundFigures } from './soundChat';

/**
 * A whole album as one reference (Ivan, 2026-12-09: "add an album from your
 * library so the agent tune a preset for the whole album ... lets make sure
 * we have a safe limit so users dont go crazy with an album with lot of
 * sounds and it will smartly analyze and picks some songs from the album to
 * get a mid on the preset").
 *
 * An album is never measured whole: a box set is a hundred songs and an hour
 * of the member's player. A few songs are chosen to stand for it - its
 * quietest and its loudest, and what lies between - a stretch of each is
 * measured, and the album's sound is what they have in common.
 */

/** Most songs measured for one album, however long it is. */
export const SOUND_ALBUM_SONGS = 5;
/** Seconds of each chosen song that are measured. */
export const SOUND_ALBUM_SECONDS = 120;
/** Shorter than this is an intro, a skit or an interlude, not a song. */
const SHORTEST_SONG_SECONDS = 90;

/** What choosing needs to know of a song. */
export interface IAlbumSong {
  id: string;
  seconds?: number;
  /** Its loudness, where the Library has measured it. */
  integratedLufs?: number;
}

/** `count` places spread from the first to the last of `length`. */
const spread = (length: number, count: number): number[] =>
  Array.from({ length: count }, (_, index) =>
    count === 1
      ? Math.floor((length - 1) / 2)
      : Math.round((index * (length - 1)) / (count - 1)),
  );

/**
 * The songs that stand for an album, in the album's own order.
 *
 * Interludes are left out while enough real songs remain. Where the Library
 * knows how loud most of them are, the choice runs from the quietest to the
 * loudest with the ones between: an album's ballad and its single are the
 * two ends a preset has to sit between. Where it does not, they are taken
 * evenly through the running order. The same album gives the same songs.
 */
export const pickAlbumSongs = <T extends IAlbumSong>(
  songs: readonly T[],
  most = SOUND_ALBUM_SONGS,
): T[] => {
  const whole = songs.filter(
    (song) =>
      song.seconds === undefined || song.seconds >= SHORTEST_SONG_SECONDS,
  );
  const from = whole.length >= Math.min(most, 3) ? whole : [...songs];
  if (from.length <= most) {
    return from;
  }
  const known = from.filter((song) => song.integratedLufs !== undefined);
  const ranked =
    known.length * 2 >= from.length
      ? [...known].sort(
          (a, b) => (a.integratedLufs ?? 0) - (b.integratedLufs ?? 0),
        )
      : from;
  const chosen = new Set(spread(ranked.length, most).map((at) => ranked[at]));
  return from.filter((song) => chosen.has(song));
};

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
