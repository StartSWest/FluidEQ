/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * References pinned to a message of the sound chat (Ivan, 2026-12-09: "I
 * want to pin songs, or anything ... @library-sound it list and show search
 * or current playing on top ... @presets or @artist @sound and what ever
 * name custom names ... as base or material to work with").
 *
 * A pin names one thing to work from: a song of the Library, what is playing
 * now, a preset, a genre, or a name of the member's own - an artist, a
 * sound - that nothing lists. It travels as the first line of the message,
 * `@kind "name"`, which is also how the member wrote it, so the bubble in
 * the chat reads as what was sent and the assistant needs no second channel.
 */

import { asRecordName } from '../recordName';

/** The kinds the member picks from, in the picker's own order. */
export const SOUND_PIN_KINDS = [
  'library',
  'album',
  'playing',
  'output',
  'preset',
  'genre',
  'artist',
  'sound',
] as const;
export type TPickedPinKind = (typeof SOUND_PIN_KINDS)[number];

/**
 * A song of the Karaoke, which plays files of its own: pinned only as what
 * is playing (`playingPinOf`), never picked from a list, so it is not one of
 * the picker's kinds. The Karaoke has the file, so it is measured as a file,
 * and saying so in its own word is what tells the assistant it can be.
 *
 * `songs` is a set of the Library's songs - a folder, a playlist, a genre,
 * a selection (`soundSongSet.ts`) - pinned from its own menu, never picked
 * from a list: measured as an album is, kept for each of its songs.
 */
export type TSoundPinKind = TPickedPinKind | 'karaoke' | 'songs';

export interface ISoundPin {
  kind: TSoundPinKind;
  /** What it is called, as the member sees it and the assistant reads it. */
  name: string;
  /**
   * A Library song's own id, or a Library album's: the file it is, or the
   * album it is, whatever is playing by the time the assistant gets to it.
   * A song playing in the Karaoke or another program carries the song as
   * FluidEQ knows it (`soundPlaying.ts`), so its sound can be kept for it.
   * Nothing else has one.
   */
  id?: string;
}

/** What each kind is called in the line the assistant reads. */
export const SOUND_PIN_WORDS: Record<TSoundPinKind, string> = {
  library: 'song',
  album: 'album',
  playing: 'playing',
  karaoke: 'karaoke',
  songs: 'songs',
  output: 'output',
  preset: 'preset',
  genre: 'genre',
  artist: 'artist',
  sound: 'sound',
};

/**
 * What the member may type after `@` for each kind, besides its own name:
 * `@library-sound` and `@song` are the Library, `@presets` a preset.
 */
const ALIASES: Record<TPickedPinKind, readonly string[]> = {
  library: ['library', 'library-sound', 'song', 'track'],
  album: ['album', 'albums', 'record'],
  playing: ['playing', 'now', 'current'],
  output: ['output', 'out', 'live'],
  preset: ['preset', 'presets'],
  genre: ['genre', 'gendre', 'style'],
  artist: ['artist', 'band'],
  sound: ['sound', 'name'],
};

/** A pin's name, on one line and with nothing that ends its quotes. */
export const cleanPinName = (name: string): string =>
  asRecordName(name)
    .replace(/["“”]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);

export const samePin = (a: ISoundPin, b: ISoundPin): boolean =>
  a.kind === b.kind && a.name.toLowerCase() === b.name.toLowerCase();

/** Most pins a message carries: more is a list, not a reference. */
export const SOUND_PINS_MAX = 6;

/** `pins` with one more, never the same one twice, never past the most. */
export const withPin = (
  pins: readonly ISoundPin[],
  pin: ISoundPin,
): ISoundPin[] => {
  const next: ISoundPin = {
    kind: pin.kind,
    name: cleanPinName(pin.name),
    ...(pin.id ? { id: pin.id } : {}),
  };
  if (!next.name || pins.some((one) => samePin(one, next))) {
    return [...pins];
  }
  return [...pins, next].slice(-SOUND_PINS_MAX);
};

/** An id as one word of the line: nothing in it that ends the word. */
const idWord = (id: string): string => id.replace(/[^\w.:-]/g, '');

/**
 * One pin as the assistant reads it. A Library song carries its id, so the
 * file measured is the one pinned; the output has no name, being whatever
 * comes out.
 */
const pinWord = (pin: ISoundPin): string => {
  if (pin.kind === 'output') {
    return '@output';
  }
  const named = `@${SOUND_PIN_WORDS[pin.kind]} "${cleanPinName(pin.name)}"`;
  return pin.id && idWord(pin.id) ? `${named} id:${idWord(pin.id)}` : named;
};

/**
 * Whether a chat is about `pin`: its first message, or the title a kept
 * chat carries (that message's first line, cut short with an ellipsis),
 * begins with the pin as a message writes it. By kind and name, without the
 * id: a title is cut before the id more often than not.
 */
export const chatStartsWithPin = (text: string, pin: ISoundPin): boolean => {
  const named = pinWord({ kind: pin.kind, name: pin.name });
  const line = asRecordName(text.split(/\r?\n/)[0].trim());
  if (line.startsWith(named)) {
    return true;
  }
  const cut = line.endsWith('…') ? line.slice(0, -1).trimEnd() : '';
  // A title cut inside the name: enough of it to tell two records apart.
  return cut.length >= 16 && named.startsWith(cut);
};

/** The pins as the first line of a message, or nothing with none. */
export const pinsLine = (pins: readonly ISoundPin[]): string =>
  pins.map(pinWord).join('  ');

const plain = (words: string): string =>
  cleanPinName(words)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/**
 * Whether what is playing is the song a pin named: its title in the pin's
 * words, and its artist too where the pin has more than the title. Names
 * are compared as words, so a dash or a comma written another way is the
 * same song.
 */
export const isPinnedSong = (
  pinned: string,
  playing: { title: string; artist?: string },
): boolean => {
  const wanted = plain(pinned);
  const title = plain(playing.title);
  if (!wanted || !title || !wanted.includes(title)) {
    return false;
  }
  const rest = wanted.replace(title, ' ').trim();
  const artist = plain(playing.artist ?? '');
  return !rest || !artist || rest.includes(artist) || artist.includes(rest);
};

/**
 * What a draft starts from when it is a new preset: nothing. The
 * `start_from` the assistant gives when the member's words ask for one; a
 * switch for it over the box was taken out the day it went in (Ivan,
 * 2026-12-09: "I dont think we need those two option").
 */
export const SOUND_NEW_START = 'new';

/** A message with its pins ahead of the member's own words. */
export const withPins = (pins: readonly ISoundPin[], text: string): string =>
  pins.length === 0 ? text : `${pinsLine(pins)}\n\n${text}`.trim();

/**
 * The `@word` being typed at the end of the box, without its `@`: what the
 * picker opens on. Only at the end, and only after a space or at the start:
 * an address in the middle of a sentence is a word of the member's.
 */
export const mentionAtEnd = (text: string): string | undefined => {
  const found = /(?:^|\s)@([\p{L}-]{0,24})$/u.exec(text);
  return found ? found[1].toLowerCase() : undefined;
};

/** The box's words with the `@word` at their end taken off. */
export const withoutMention = (text: string): string =>
  text.replace(/(^|\s)@[\p{L}-]{0,24}$/u, '$1');

/** The kinds a typed word may mean, in their own order; all of them for none. */
export const pinKindsFor = (word: string): TPickedPinKind[] =>
  SOUND_PIN_KINDS.filter(
    (kind) =>
      word === '' || ALIASES[kind].some((alias) => alias.startsWith(word)),
  );

/**
 * An album's id as one word of the pins' line. The Library's key for an
 * album is its name and its artist's with a separator between them: spaces,
 * punctuation, any script. Written into the line as it is, it was cut down
 * to its letters by `idWord`, and measure_album was handed a key no album
 * has (Ivan's first album, 2026-12-09: the assistant "didn't recognise the
 * album's ID" and measured seven songs one by one). It travels as the hex of
 * its UTF-8 bytes behind an `x`, which is a word in any line. So does a song
 * of another player (`soundPlaying.ts`), whose key holds an app's name or a
 * page's address: anyone can read it back, so no assistant is given that one
 * (`songNote.ts`).
 */
export const hexPinId = (text: string): string =>
  `x${Array.from(new TextEncoder().encode(text), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')}`;

export const albumPinId = hexPinId;

/** The text back from `hexPinId`; anything else as it came. */
export const textOfPinId = (id: string): string => {
  if (!/^x(?:[0-9a-f]{2})+$/.test(id)) {
    return id;
  }
  const bytes = new Uint8Array(
    (id.slice(1).match(/../g) ?? []).map((pair) => parseInt(pair, 16)),
  );
  return new TextDecoder().decode(bytes);
};

/** The Library's album key back from `albumPinId`. */
export const albumKeyOfPinId = textOfPinId;
