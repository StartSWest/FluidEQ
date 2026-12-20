/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { SOUND_CHAT_KEY } from './soundChat';
import type { ISoundPin } from './soundPins';

/**
 * ONE TUNING PER RECORD, EACH ITS OWN CHAT (Ivan, 2026-12-16, on the
 * Library: "it needs to show and work parallel for different albums").
 *
 * The Studio's chat core already runs one Claude Code per key at once
 * (`main/studioChat/studioChat.ts`, its sessions by key); the sound chat had
 * one key, and its conversation followed whichever record it was asked
 * for, so a second album waited for the first to finish. Now each record
 * has a key of its own: an album, a Library song, a Karaoke song, a set of
 * songs (a folder, a playlist, a selection: `soundSongSet.ts`), and what
 * plays in another program. Its conversations, its pins, its measurements
 * and its draft are that key's, so two albums measure side by side.
 *
 * A message pinned to nothing that names a record - a preset, a genre, an
 * artist, a sound of the member's own words - stays on the bare key, which
 * is also every conversation kept before records had keys of their own.
 */

/**
 * The key the member's own AI holds the output by: not a chat, so not a
 * sound chat key, but it waits its turn for the output as a tuning does.
 */
export const OWN_AI_OUTPUT_KEY = `${SOUND_CHAT_KEY}#own`;

/** The tuning that has the output: listening, or its draft on it. */
export interface ISoundOutputHolder {
  /** The chat key of the tuning holding the output. */
  key: string;
  /** The record's name, for its AI's note; the window names it itself. */
  name: string;
  why: 'listening' | 'draft';
}

/** A tuning waiting for the output, and who it waits for. */
export interface ISoundOutputWaiter {
  key: string;
  name: string;
  holder: ISoundOutputHolder;
}

/** Who has the output and who waits, as the window is told it. */
export interface ISoundOutputTurn {
  holder?: ISoundOutputHolder;
  waiting: readonly ISoundOutputWaiter[];
}

/** Every key of a record starts with this; the bare key is the general one. */
const RECORD_SEPARATOR = '@';

export type TSoundRecordKind = 'album' | 'song' | 'songs' | 'live';

export interface ISoundRecord {
  kind: TSoundRecordKind;
  /** The Library's id of the album or song; none for a song heard live. */
  id?: string;
}

/**
 * A key's id part: the Library's song ids and the albums' pin ids (hex of the
 * album's key, `albumPinId`), kept to a safe set of characters.
 */
const ID = /^[\w.:-]{1,4000}$/;

/** The record a pin names, or none for a pin that names no record. */
export const soundRecordOfPin = (
  pin: Pick<ISoundPin, 'kind' | 'id'>,
): ISoundRecord | undefined => {
  if (pin.kind === 'album') {
    return pin.id ? { kind: 'album', id: pin.id } : undefined;
  }
  // A folder, a playlist, a genre or a selection: one record of its own.
  if (pin.kind === 'songs') {
    return pin.id ? { kind: 'songs', id: pin.id } : undefined;
  }
  if (pin.kind === 'library' || pin.kind === 'karaoke') {
    return pin.id ? { kind: 'song', id: pin.id } : undefined;
  }
  if (pin.kind === 'playing' || pin.kind === 'output') {
    // A song FluidEQ knows is its own record wherever it plays; one only
    // heard from another program is the live tuning's.
    return pin.id ? { kind: 'song', id: pin.id } : { kind: 'live' };
  }
  return undefined;
};

/** The chat key of a record's tuning; the bare key without one. */
export const soundChatKeyOf = (record?: ISoundRecord): string => {
  if (!record) {
    return SOUND_CHAT_KEY;
  }
  if (record.kind === 'live') {
    return `${SOUND_CHAT_KEY}${RECORD_SEPARATOR}live`;
  }
  // Pins carry ids in this set (`soundPins.ts`, `idWord`); one outside it
  // is no record FluidEQ wrote, and tunes in the general chat.
  return record.id && ID.test(record.id)
    ? `${SOUND_CHAT_KEY}${RECORD_SEPARATOR}${record.kind}:${record.id}`
    : SOUND_CHAT_KEY;
};

/** The record a key names, read from the key alone. */
const recordIn = (key: string): ISoundRecord | undefined => {
  const prefix = `${SOUND_CHAT_KEY}${RECORD_SEPARATOR}`;
  if (!key.startsWith(prefix)) {
    return undefined;
  }
  const rest = key.slice(prefix.length);
  if (rest === 'live') {
    return { kind: 'live' };
  }
  const colon = rest.indexOf(':');
  const kind = rest.slice(0, colon);
  const id = rest.slice(colon + 1);
  return (kind === 'album' || kind === 'song' || kind === 'songs') &&
    ID.test(id)
    ? { kind, id }
    : undefined;
};

/**
 * Whether a chat key is one of the sound chat's, the bare one included. A
 * key that only starts like one is not: the window names the tuning in
 * front, and a tuning (its folder, its Claude Code) is made for every key
 * this answers yes to.
 */
export const isSoundChatKey = (key: unknown): key is string =>
  typeof key === 'string' &&
  (key === SOUND_CHAT_KEY || recordIn(key) !== undefined);

/** The record a sound chat key is for; none for the bare key or another chat's. */
export const soundRecordOfKey = (key: string): ISoundRecord | undefined =>
  recordIn(key);

/** Two 32-bit FNV-1a hashes of the text, seeded apart: 16 hex digits. */
const hashOf = (text: string): string =>
  [0x811c9dc5, 0x5ad1e806]
    .map((seed) => {
      let hash = seed;
      for (let at = 0; at < text.length; at += 1) {
        hash = Math.imul(hash ^ text.charCodeAt(at), 0x01000193) >>> 0; // eslint-disable-line no-bitwise -- FNV-1a is defined on 32-bit words
      }
      return hash.toString(16).padStart(8, '0');
    })
    .join('');

/**
 * A folder's name for a key's own files. A record's id can be longer than a
 * folder's name may be (an album's pin id is the hex of its whole key), so
 * it is named by a hash of the key; the bare key keeps the folder every
 * conversation before records had keys of their own was kept in.
 */
export const soundChatFolderName = (key: string): string =>
  key === SOUND_CHAT_KEY ? 'profile' : `record-${hashOf(key)}`;
