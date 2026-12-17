/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { textFingerprint } from '../remoteSongSound';

/**
 * A SET OF SONGS TO TUNE (Ivan, 2026-12-17, on a folder of ballads by several
 * artists: "dude tune with AI still not apearning"). Tune with AI tuned a
 * song or an album; a folder, a playlist, a genre or a few songs picked by
 * hand is neither, so their menus had no Tune with AI.
 *
 * A set is the Library's own way of naming songs - a scope - with the name
 * the member knows it by. It is measured as an album is (`measure_album`),
 * and Keep gives each of its songs the sound, as a selection's Sound menu
 * does. Main keeps each set under a short id (`soundSongSets.ts`): a pin
 * travels in every message, and fifty songs' ids would be most of it.
 */

/** The scopes a set may be: one of them, as the Library reads it. */
export interface ISoundSongScope {
  /** One folder's own songs. */
  folder?: string;
  /** A folder and every folder beneath it. */
  beneath?: string;
  /** One genre, by `genreKey`. */
  genre?: string;
  /** These songs: a playlist, or a selection. */
  ids?: readonly string[];
}

export interface ISoundSongSet {
  /** What the member calls it: the folder's, the playlist's, "12 songs". */
  name: string;
  scope: ISoundSongScope;
}

/** The most songs a set picked by hand holds: past it, a folder is the set. */
export const SOUND_SET_IDS_MOST = 1000;

/** A set's id starts with this, which no album key or song id does. */
const SET_ID = /^set-[a-z0-9]{4,40}$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const text = (value: unknown, most: number): string | undefined =>
  typeof value === 'string' && value.trim() && value.length <= most
    ? value.trim()
    : undefined;

/** A set as it came, checked: exactly one scope, and a name. */
export const readSongSet = (raw: unknown): ISoundSongSet | undefined => {
  if (!isRecord(raw) || !isRecord(raw.scope)) {
    return undefined;
  }
  const name = text(raw.name, 200);
  const { folder, beneath, genre, ids } = raw.scope;
  const scopes: ISoundSongScope[] = [];
  const place = text(folder, 4000);
  if (place) {
    scopes.push({ folder: place });
  }
  const under = text(beneath, 4000);
  if (under) {
    scopes.push({ beneath: under });
  }
  const style = text(genre, 400);
  if (style) {
    scopes.push({ genre: style });
  }
  if (
    Array.isArray(ids) &&
    ids.length > 0 &&
    ids.length <= SOUND_SET_IDS_MOST &&
    ids.every(
      (id): id is string =>
        typeof id === 'string' && id.length > 0 && id.length <= 200,
    )
  ) {
    scopes.push({ ids: [...ids] });
  }
  const [scope] = scopes;
  return name && scope && scopes.length === 1 ? { name, scope } : undefined;
};

/**
 * A set's id: from what it is, so the same folder asked for twice is the
 * same set, and its tuning the same conversation (`soundChatKeys.ts`).
 */
export const songSetId = ({ name, scope }: ISoundSongSet): string =>
  `set-${textFingerprint(JSON.stringify({ name, scope }))}`;

/** Whether an id is a set's, and not an album's or a song's. */
export const isSongSetId = (id: string): boolean => SET_ID.test(id);
