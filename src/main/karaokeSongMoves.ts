/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import path from 'path';
import { karaokeFileBaseName } from '../common/karaoke/fileTypes';
import {
  karaokeMakerDraftIdOf,
  karaokeSongKey,
  karaokeSongKeyOfId,
  karaokeSongKeyParts,
  karaokeSongKeysNear,
} from '../common/karaoke/songTranslations';

/**
 * Which key a song's Karaoke work is kept under, when the song's own key is
 * no longer the one the work was saved with.
 *
 * A song is known by its audio file's name, size and time, so the Library's
 * own tag editor made a new song of every file it wrote: the Maker's draft,
 * the translations inside it and the separated stems stayed on disk under a
 * key nothing would ask for again. Main moves them as it writes the file
 * (`karaokeSongFollow.ts`) and remembers the move here, because a window
 * already open on the song goes on asking, and saving, by the key it opened
 * with.
 */

/** One audio file as it was or is, which is all a song's key is made of. */
export interface IKaraokeAudioFacts {
  path: string;
  size: number;
  mtimeMs: number;
}

/** Each key a tag write left behind, and the key it became. */
const moves = new Map<string, string>();
/** The file's own name under each key a move named: a key holds only a
 * normalised one, and a draft is adopted by the whole name. */
const names = new Map<string, string>();

export const karaokeSongKeyOfFacts = (facts: IKaraokeAudioFacts): string =>
  karaokeSongKey(
    karaokeFileBaseName(path.basename(facts.path)),
    facts.size,
    facts.mtimeMs,
  );

export const noteKaraokeSongMove = (
  from: IKaraokeAudioFacts,
  to: IKaraokeAudioFacts,
): void => {
  const fromKey = karaokeSongKeyOfFacts(from);
  const toKey = karaokeSongKeyOfFacts(to);
  if (fromKey === toKey) {
    return;
  }
  // Undo puts a file back as it was: the key it returns to is its own again,
  // and a move still leading away from it would go round for ever.
  moves.delete(toKey);
  moves.set(fromKey, toKey);
  names.set(fromKey, path.basename(from.path));
  names.set(toKey, path.basename(to.path));
};

const withKeyOf = (id: string, songKey: string): string =>
  karaokeSongKeyOfId(id) === id ? songKey : karaokeMakerDraftIdOf(songKey);

/** A song's key now, wherever tag writes have taken it since `id`. */
const keyNow = (id: string): string => {
  let key = karaokeSongKeyOfId(id);
  for (let to = moves.get(key); to !== undefined; to = moves.get(key)) {
    key = to;
  }
  return key;
};

/**
 * Every id a Maker draft of the song may be kept under: its own now, where a
 * tag write moved it, then the neighbours an older FluidEQ saved it with.
 */
export const makerDraftIdsOf = (id: string): string[] =>
  karaokeSongKeysNear(keyNow(id)).map((near) => withKeyOf(id, near));

/**
 * The key a song's stems are kept under, or its own now where none are. A
 * song opened from the Maker asked for them by the Maker's id, so an older
 * FluidEQ kept those under that.
 */
export const keptStemsKey = (
  id: string,
  isKept: (candidate: string) => boolean,
): string => {
  const near = karaokeSongKeysNear(keyNow(id));
  return [...near, ...near.map(karaokeMakerDraftIdOf)].find(isKept) ?? near[0];
};

/** What an id says of its song's file, for a draft passing between two. */
export const karaokeAudioOfId = (
  id: string,
): { name?: string; size: number; lastModified: number } | undefined => {
  const key = karaokeSongKeyOfId(id);
  const parts = karaokeSongKeyParts(key);
  const name = names.get(key);
  return parts
    ? {
        ...(name === undefined ? {} : { name }),
        size: parts.size,
        lastModified: parts.lastModified,
      }
    : undefined;
};
