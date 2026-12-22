/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A song's other languages, wherever its words are shown.
 *
 * The Maker keeps a song's translations in its draft, and nowhere else: "Save
 * to song" writes the original alone (LRC has no second language), and the
 * player's copy (`song.translations`) exists only after "Use in player" and
 * only until the song is opened again. So every surface that shows a song's
 * words — the Karaoke stage, the Library's Lyrics tab — reads them from the
 * draft, by the song's key, and lays each translated line under the line it
 * translates on that surface.
 *
 * Under it by the original line's id where the surface's lines carry the
 * Maker's ids (a song applied from the Maker, or a file whose parser makes
 * the same ids every time, as UltraStar's does), and otherwise by when the
 * line starts: a translation is seeded over its original line's own window
 * (`seedKaraokeTranslation`), and the Library's lines are the times the file
 * gave, which are the times the Maker was given or saved.
 */
import { IKaraokeLine } from './types';
import {
  IKaraokeMakerProject,
  karaokeMakerLineStartMs,
  karaokeMakerProjectTranslations,
} from './makerProject';

/** The prefix the Maker's project id puts before the song's own key. */
const MAKER_PREFIX = 'maker-';

/**
 * A song's key: its audio file's normalised name, size and time. The Karaoke
 * names a song by it (`karaokeSongIdForFile`), the Maker keeps its draft under
 * it, and the Library computes the same one from a track, so the three find
 * one another's work on the same file.
 *
 * The time is cut to the millisecond, never rounded: a file's own time has a
 * fraction, and a `File` made from it cuts it. Rounded here, a song sent from
 * the Library had one key and the same song restored at the next launch
 * another, half the time.
 */
export const karaokeSongKey = (
  baseName: string,
  sizeBytes: number,
  lastModifiedMs: number,
): string => `${baseName}-${sizeBytes}-${Math.floor(lastModifiedMs)}`;

/** `name-size-time`: the name itself may hold dashes, the last two cannot. */
const SONG_KEY = /^(.*)-(\d+)-(\d+)$/su;

/** The size and the time a song's key carries, for a key that carries them. */
export const karaokeSongKeyParts = (
  key: string,
): { name: string; size: number; lastModified: number } | undefined => {
  const parts = SONG_KEY.exec(key);
  return parts
    ? {
        name: parts[1],
        size: Number(parts[2]),
        lastModified: Number(parts[3]),
      }
    : undefined;
};

/**
 * The key, and the two a millisecond to either side of it: where a song's
 * work may stand if an older FluidEQ rounded the time (`karaokeSongKey`).
 */
export const karaokeSongKeysNear = (key: string): string[] => {
  const parts = karaokeSongKeyParts(key);
  return parts
    ? [0, 1, -1].map((off) =>
        karaokeSongKey(parts.name, parts.size, parts.lastModified + off),
      )
    : [key];
};

/** A Karaoke song id or a Maker project id, as the song's key. */
export const karaokeSongKeyOfId = (id: string): string =>
  id.startsWith(MAKER_PREFIX) ? id.slice(MAKER_PREFIX.length) : id;

/** Where the Maker keeps its draft of the song with this key. */
export const karaokeMakerDraftIdOf = (songKey: string): string =>
  `${MAKER_PREFIX}${songKey}`;

export interface IKaraokeTranslationSheet {
  language: string;
  /** Each line keyed by the id of the original line it translates. */
  lines: IKaraokeLine[];
}

export interface IKaraokeSongTranslations {
  /** The original's language as the Maker knows it, when it was declared. */
  originalLanguage?: string;
  sheets: IKaraokeTranslationSheet[];
  /**
   * Every start the original line has been known by, by its id: its file's
   * stamp and the first word's time, which part when a word was moved or
   * detected. A surface line is the translation's partner at either.
   */
  startsById: ReadonlyMap<string, readonly number[]>;
}

/** The project's translations, ready to be laid under any surface's lines. */
export const karaokeSongTranslationsOf = (
  project: IKaraokeMakerProject,
): IKaraokeSongTranslations => {
  const startsById = new Map<string, number[]>();
  project.lyrics.lines.forEach((line) => {
    const starts = [
      karaokeMakerLineStartMs(line),
      line.given?.startMs,
      line.startMs,
    ].filter(
      (value, index, all): value is number =>
        value !== undefined &&
        Number.isFinite(value) &&
        all.indexOf(value) === index,
    );
    startsById.set(line.id, starts);
  });
  return {
    originalLanguage: project.lyrics.language,
    sheets: karaokeMakerProjectTranslations(project).filter(
      (sheet) => sheet.lines.length > 0,
    ),
    startsById,
  };
};

/** A line on the surface the translation is laid under. */
export interface IKaraokeTranslationTarget {
  /** How the caller names the line in the answer. */
  key: string;
  /** The line's own id, where the surface's lines carry the Maker's. */
  id?: string;
  startMs?: number;
}

/**
 * How far apart two starts may be and still be one line. LRC stamps a line
 * to the hundredth, and a file read twice reads the same stamp; past this the
 * lines are different lines, or the surface's file is not the one the Maker
 * worked on, and a translation under the wrong line is worse than none.
 */
export const KARAOKE_TRANSLATION_START_TOLERANCE_MS = 150;

/**
 * Which translated line goes under which surface line, by the caller's keys.
 *
 * By id first, then each line left by its start, nearest first and within
 * `KARAOKE_TRANSLATION_START_TOLERANCE_MS`, each translated line used once —
 * a chorus sung three times has three translated lines at three times, never
 * one line under all three.
 */
export const alignKaraokeTranslation = (
  targets: readonly IKaraokeTranslationTarget[],
  sheet: IKaraokeTranslationSheet,
  startsById: ReadonlyMap<string, readonly number[]>,
): Map<string, IKaraokeLine> => {
  const aligned = new Map<string, IKaraokeLine>();
  const byId = new Map(sheet.lines.map((line) => [line.id, line]));
  const used = new Set<string>();
  const unmatched: IKaraokeTranslationTarget[] = [];
  targets.forEach((target) => {
    const line = target.id === undefined ? undefined : byId.get(target.id);
    if (line && !used.has(line.id)) {
      aligned.set(target.key, line);
      used.add(line.id);
    } else {
      unmatched.push(target);
    }
  });
  unmatched.forEach((target) => {
    const { startMs } = target;
    if (startMs === undefined || !Number.isFinite(startMs)) {
      return;
    }
    let best: { line: IKaraokeLine; distance: number } | undefined;
    sheet.lines.forEach((line) => {
      if (used.has(line.id)) {
        return;
      }
      const starts = startsById.get(line.id) ?? [];
      const own = line.startMs === undefined ? [] : [line.startMs];
      [...starts, ...own].forEach((start) => {
        const distance = Math.abs(start - startMs);
        if (
          distance <= KARAOKE_TRANSLATION_START_TOLERANCE_MS &&
          (best === undefined || distance < best.distance)
        ) {
          best = { line, distance };
        }
      });
    });
    if (best !== undefined) {
      aligned.set(target.key, best.line);
      used.add(best.line.id);
    }
  });
  return aligned;
};

/**
 * The translations restamped with the surface's own line ids, the shape the
 * Karaoke stage reads as `song.translations`: a line with no partner is left
 * out and paints alone, and a sheet with none at all is left out entirely.
 */
export const alignKaraokeTranslationsToLines = (
  lines: readonly IKaraokeLine[],
  translations: IKaraokeSongTranslations,
): IKaraokeTranslationSheet[] => {
  const targets = lines
    .filter((line) => line.kind !== 'section')
    .map((line) => ({ key: line.id, id: line.id, startMs: line.startMs }));
  return translations.sheets.flatMap((sheet) => {
    const aligned = alignKaraokeTranslation(
      targets,
      sheet,
      translations.startsById,
    );
    const restamped = lines.flatMap((line): IKaraokeLine[] => {
      const partner = aligned.get(line.id);
      return partner ? [{ ...partner, id: line.id }] : [];
    });
    return restamped.length
      ? [{ language: sheet.language, lines: restamped }]
      : [];
  });
};
