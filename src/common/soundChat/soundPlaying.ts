/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { recordName } from '../recordName';
import {
  normalizeSongAlias,
  type ISongIdentity,
  type TSongSource,
} from '../songIdentity';
import { hexPinId, textOfPinId, type ISoundPin } from './soundPins';

/**
 * The song that is playing as a pin, whatever plays it (Ivan, 2026-12-11:
 * "this is not from the library, it is karaoke or any other karaoke; still
 * we have the files and we can do something similar to lib, but for any
 * system sound").
 *
 * - A Library song is a file of the Library: pinned as that song, by its id,
 *   exactly as the Library's own Tune with AI pins it.
 * - A Karaoke song is a file too, of the Karaoke's: `@karaoke`, measured as
 *   a file (`main/karaokeSongFile.ts`).
 * - Anything else - Spotify, a browser, another computer - has no file here:
 *   `@playing`, heard live.
 *
 * The last two carry the song as Auto EQ knows it - its key, title and
 * artist - in the pin's id, so Keep can give the song its own sound from the
 * conversation alone, after a restart or from Past chats, with nothing
 * stored beside it. Such an id reads back as the song's key - a page's
 * address, a file's name, a computer's - so it stays on this computer: an AI
 * assistant is given a note in its place (`songNote.ts`).
 */

/** A Library identity's key is the word and the song's own id. */
const LIBRARY_KEY = 'library:';

/** Between the parts of a song's pin id: no title or key holds it. */
const PART = '\u001f';

/** The players whose songs travel in a pin's id, by their key's word. */
export const PLAYER_SOURCES: readonly TSongSource[] = [
  'karaoke',
  'media',
  'system',
  'remote',
];

export const playingPinOf = (identity: ISongIdentity): ISoundPin => {
  const name = recordName(identity.title, identity.artist);
  if (identity.source === 'library' && identity.key.startsWith(LIBRARY_KEY)) {
    return {
      kind: 'library',
      name,
      id: identity.key.slice(LIBRARY_KEY.length),
    };
  }
  const id = hexPinId(
    [identity.key, identity.title, identity.artist ?? ''].join(PART),
  );
  return identity.source === 'karaoke'
    ? { kind: 'karaoke', name, id }
    : { kind: 'playing', name, id };
};

/**
 * The song a Karaoke or `@playing` pin was made from, as Auto EQ keys it:
 * the key the player gave it, and its alias made again from its title and
 * artist as the player gave them. Nothing for any other pin, or for a
 * `@playing` pin from before pins carried their song.
 */
export const songOfPin = (pin: ISoundPin): ISongIdentity | undefined => {
  if ((pin.kind !== 'karaoke' && pin.kind !== 'playing') || !pin.id) {
    return undefined;
  }
  const [key, title, artist, ...rest] = textOfPinId(pin.id).split(PART);
  const source = PLAYER_SOURCES.find((one) => key.startsWith(`${one}:`));
  if (
    !source ||
    !title ||
    rest.length > 0 ||
    // The word says which: a Karaoke pin is the Karaoke's song alone.
    (pin.kind === 'karaoke') !== (source === 'karaoke')
  ) {
    return undefined;
  }
  // Karaoke never has an alias (`buildSongIdentity`).
  const alias =
    source === 'karaoke'
      ? undefined
      : normalizeSongAlias(title, artist || undefined);
  return {
    key,
    title,
    source,
    ...(artist ? { artist } : {}),
    ...(alias ? { alias } : {}),
  };
};

/** The Karaoke's own id for a song of its, from the song's key. */
export const karaokeSongIdOf = (key: string): string | undefined =>
  key.startsWith('karaoke:') ? key.slice('karaoke:'.length) : undefined;
