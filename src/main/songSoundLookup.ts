/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ISongIdentity } from '../common/songIdentity';
import {
  albumKeyForSound,
  canKeepSongSound,
  lookupAlbumSound,
  lookupSongSound,
  soundScopeOf,
  type IAlbumSoundEntry,
  type ISongSoundEntry,
  type ISongSoundSettings,
} from '../common/songSoundMemory';
import { storedSoundIdentity } from './songMemoryNames';

/** What is kept for a song: its own sound, and its album's, as they are filed. */
export interface IKeptForSong {
  entry?: ISongSoundEntry;
  album?: IAlbumSoundEntry;
}

/**
 * What Auto EQ keeps for the song `identity` names, asked by the window for
 * the song it plays (`ipc/songSound.ts`) and by main for one that starts
 * while the window's page is let go (`songSoundWake.ts`): one question with
 * one answer, or a song would play its sound with the window open and not
 * with it put away.
 */
export const keptForSong = (
  settings: ISongSoundSettings,
  identity: ISongIdentity,
): IKeptForSong => {
  if (!canKeepSongSound(identity)) {
    return {};
  }
  const stored = storedSoundIdentity(identity);
  // A linked computer's Library song plays as the same song from this
  // Library would (`remoteSongIdentity`): a sound saved while it played
  // here first, as for any remote song, then this Library's song sound,
  // found by name — the Library's alias, as a file moved on disk is found.
  const entry =
    lookupSongSound(settings, stored, soundScopeOf(identity.source)) ??
    (identity.fromLinkedLibrary === true
      ? lookupSongSound(
          settings,
          storedSoundIdentity({ ...identity, source: 'library' }),
          'library',
        )
      : undefined);
  // Albums are the Library's alone, a linked computer's Library song's
  // included.
  const albumKey = albumKeyForSound(identity);
  const album =
    albumKey === undefined ? undefined : lookupAlbumSound(settings, albumKey);
  return { ...(entry ? { entry } : {}), ...(album ? { album } : {}) };
};
