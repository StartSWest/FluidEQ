/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { hexPinId } from './soundPins';
import { PLAYER_SOURCES } from './soundPlaying';

/**
 * What an AI assistant is given in place of the id of a song from another
 * player. The id is the song's whole key (`soundPlaying.ts`) and reads back
 * as it, which is what Keep needs and nobody else does: the assistant gets a
 * note, made at random, that means something on this computer alone
 * (`main/soundChat/soundSongNotes.ts`).
 */

const NOTE = 'song-[0-9a-f]{24}';

/** Every note in a text. */
export const songNotesIn = (): RegExp => new RegExp(NOTE, 'g');

/** A note as wide as any, to hold its place in a text until it is made. */
export const SONG_NOTE_BLANK = `song-${'0'.repeat(24)}`;

/**
 * An id that names a player's song: it opens with the player's word, in hex.
 * With no word boundary asked for before it, as a line break in a message
 * written as JSON is a letter.
 */
const SONG_ID = `(?:${PLAYER_SOURCES.map((source) =>
  hexPinId(`${source}:`),
).join('|')})(?:[0-9a-f]{2})*`;

/** Every such id in a text. */
export const playerSongIdsIn = (): RegExp => new RegExp(SONG_ID, 'g');

const WHOLE_NOTE = new RegExp(`^${NOTE}$`);
const WHOLE_ID = new RegExp(`^${SONG_ID}$`);

export const isSongNote = (value: string): boolean => WHOLE_NOTE.test(value);

export const isPlayerSongId = (value: unknown): value is string =>
  typeof value === 'string' && WHOLE_ID.test(value);
