/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { asRecordName } from './recordName';
import { textFingerprint } from './remoteSongSound';
import {
  USER_DSP_PRESET_PREFIX,
  readStoredUserPreset,
  type IUserDspPreset,
} from './userPresetsFile';

/**
 * A record's own preset: the whole sound - rack, curve - tuned for one song
 * or one album and kept WITH that record, not among the member's presets
 * (Ivan, 2026-12-10: "users can have general presets, but when they build a
 * specific preset for an album ... it gets stored on disc next to the album
 * instead", and of where: "next to the music files, with FluidEQ data as
 * backup").
 *
 * It is a preset in every way a rack can tell - the same shape, an id among
 * the presets' ids, so a song's or an album's saved sound names it as it
 * names any preset - and it is kept apart for two reasons. The member's list
 * holds five hundred and drops what is past that, so a Library of tuned
 * songs in it would push their own presets out. And a preset for one song
 * has no business in a list every other song is picked from.
 *
 * One per record, under an id made from the record: kept again, it replaces
 * itself. It is written twice: in FluidEQ's own folder
 * (`RECORD_PRESETS_FILENAME`), and in a small file beside the music, so it
 * travels with the music and outlives a reinstall (`main/recordPresets.ts`).
 *
 * `stages` is the list of the rack's parts it was saved with. A FluidEQ that
 * has since dropped one, or gained one, plays what it knows and can say so
 * (`recordPresetGaps`), because a preset that silently lost a filter sounds
 * wrong with nothing on screen to say why.
 */

export const RECORD_PRESET_PREFIX = `${USER_DSP_PRESET_PREFIX}rec-`;

export const RECORD_PRESETS_FILENAME = 'record-presets.json';
/** A song's own, beside the song under the song's own name. */
export const RECORD_SONG_FILE_END = '.fluideq.json';
/** An album's own, in the album's folder; the album's mark keeps two
 * albums that share a folder apart. */
export const recordAlbumFileName = (albumKey: string): string =>
  `fluideq-album-${textFingerprint(albumKey)}.json`;

/** Most a store holds: a file of FluidEQ's own, read whole at launch. */
export const RECORD_PRESETS_MAX = 20000;

export type TRecordKind = 'song' | 'album';

/**
 * Where a song that is not the Library's plays: the Karaoke, which plays
 * files of its own, so its song's preset has a file beside it as a Library
 * song's has; or another program, whose song has no file here and whose
 * preset is kept in FluidEQ's own folder alone.
 */
export type TRecordPlayer = 'karaoke' | 'other';

export interface IRecordOf {
  kind: TRecordKind;
  /**
   * The Library's own key - a song's track id, an album's album key - or,
   * for a song of another player, the key Auto EQ knows the song by
   * (`ISongIdentity.key`).
   */
  key: string;
  /** What the member calls it: "Title - Artist" (`recordName.ts`). */
  name: string;
  /** A song of the album, for an album: its folder is the album's. */
  trackId?: string;
  /** A song another player plays; none for the Library's. */
  player?: TRecordPlayer;
}

export interface IRecordPreset extends IUserDspPreset {
  record: IRecordOf;
  /** The rack's parts it was saved with. */
  stages: string[];
}

/**
 * The rack's filters, by the names its settings keep them under: each is a
 * part with settings of its own. The rack's plain values beside them - on
 * or off, its name, game mode - are not filters and are not counted.
 */
export const rackStages = (settings: unknown): string[] =>
  typeof settings === 'object' && settings !== null
    ? Object.entries(settings)
        .filter(([, part]) => typeof part === 'object' && part !== null)
        .map(([stage]) => stage)
    : [];

export const isRecordPresetId = (id: string | undefined): boolean =>
  id !== undefined && id.startsWith(RECORD_PRESET_PREFIX);

export const recordPresetId = (kind: TRecordKind, key: string): string =>
  `${RECORD_PRESET_PREFIX}${kind === 'album' ? 'a' : 's'}-${textFingerprint(key)}`;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const text = (value: unknown, most: number): string | undefined =>
  typeof value === 'string' && value !== '' && value.length <= most
    ? value
    : undefined;

const readRecordOf = (value: unknown): IRecordOf | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  // Another player's song is keyed by its player's key, which holds a
  // page's whole address where a browser plays it.
  const player =
    value.player === 'karaoke' || value.player === 'other'
      ? value.player
      : undefined;
  const key = text(value.key, player ? 2400 : 600);
  const name = text(value.name, 300);
  const trackId = text(value.trackId, 600);
  if (
    (value.kind !== 'song' && value.kind !== 'album') ||
    !key ||
    !name ||
    (player !== undefined && value.kind !== 'song') ||
    (value.player !== undefined && player === undefined)
  ) {
    return undefined;
  }
  return {
    kind: value.kind,
    key,
    name: asRecordName(name),
    ...(trackId ? { trackId } : {}),
    ...(player ? { player } : {}),
  };
};

/**
 * A record's preset as a file or the window gave it, or nothing for what is
 * not one. Its rack is read as any saved rack is (`readStoredUserPreset`):
 * values held to their ranges, parts this FluidEQ does not know left out,
 * parts it has gained since at their own defaults.
 */
export const readRecordPreset = (value: unknown): IRecordPreset | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const record = readRecordOf(value.record);
  const preset = readStoredUserPreset(value);
  if (
    !record ||
    !preset ||
    preset.id !== recordPresetId(record.kind, record.key)
  ) {
    return undefined;
  }
  const said = Array.isArray(value.stages) ? value.stages : undefined;
  const stages = (said ?? rackStages(value.settings))
    .filter((stage): stage is string => typeof stage === 'string')
    .slice(0, 200);
  const { sharedId: _shared, forumPost: _post, ...own } = preset;
  return { ...own, name: asRecordName(own.name), record, stages };
};

export const readRecordPresetList = (value: unknown): IRecordPreset[] => {
  if (!Array.isArray(value)) {
    return [];
  }
  const seen = new Set<string>();
  return value
    .map(readRecordPreset)
    .filter((preset): preset is IRecordPreset => {
      if (!preset || seen.has(preset.id)) {
        return false;
      }
      seen.add(preset.id);
      return true;
    })
    .slice(0, RECORD_PRESETS_MAX);
};

export interface IRecordPresetGaps {
  /** Parts it was saved with that this FluidEQ does not have: not played. */
  gone: string[];
  /** Parts this FluidEQ has that it was saved before: at their defaults
   * until it is tuned again. */
  added: string[];
}

/** What a record's preset and this FluidEQ's rack do not share. */
export const recordPresetGaps = (preset: IRecordPreset): IRecordPresetGaps => {
  const now = rackStages(preset.settings);
  return {
    // Against every name the rack has, filter or not: a preset saved
    // before only filters were listed names the rack's plain values too.
    gone: preset.stages.filter((stage) => !(stage in preset.settings)),
    added: now.filter((stage) => !preset.stages.includes(stage)),
  };
};

/** The window's calls (`main/recordPresets.ts`). */
export const RECORD_PRESETS_LOAD = 'record-presets-load';
export const RECORD_PRESETS_PUT = 'record-presets-put';
export const RECORD_PRESETS_REMOVE = 'record-presets-remove';
/** The presets beside a song that the store does not hold yet. */
export const RECORD_PRESETS_BESIDE = 'record-presets-beside';
/** A file beside the music is read only while it is this small: it is a
 * rack's numbers, and anything larger is not one of these. */
export const RECORD_FILE_MAX_BYTES = 512 * 1024;

/** What a put answers: kept, and whether the copy beside the music was written. */
export interface IRecordPresetPut {
  preset: IRecordPreset;
  beside: boolean;
}
