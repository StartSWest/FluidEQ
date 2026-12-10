/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import log from 'electron-log/renderer';
import type {
  ISoundBefore,
  ISoundProfile,
} from '../../common/soundChat/soundChat';
import {
  albumKeyOfPinId,
  type ISoundPin,
} from '../../common/soundChat/soundPins';
import { libraryTrackIdentity } from '../../common/songIdentity';
import { pickCovers } from '../../common/songSoundChoices';
import {
  readSongSoundParts,
  setSongSoundParts,
  songSoundPicked,
} from '../audio/songSoundSession';
import { pickLibrarySongSounds, setAlbumSound } from '../utils/songSoundApi';
import {
  keepSoundDraft,
  playSoundBefore,
  type ISoundLayers,
} from './soundSound';

/**
 * A draft kept for the record it was tuned on (Ivan, 2026-12-10: "if a song
 * is pinned, instead of creating a preset it creates that song's sound ...
 * same as we do for album", and "we should be able to choose in the chat if
 * he wants it as preset instead").
 *
 * A song's or an album's sound names a preset, and the preset is where a
 * rack and its curve live (`ISongSound`, `IPresetPick`), so the draft is
 * saved as one of the member's presets under the record's name and that
 * preset is given to the record as Auto EQ gives one in the Library. Then
 * the member's own sound goes back to what it was before the chat: the
 * tuning is the record's now, it plays when the record plays and gives way
 * when another does. Left as the playing sound it would have been
 * everything's.
 */

/** The record a conversation tunes: the first Library song or album pinned. */
export type TSoundKeepFor =
  | { kind: 'song'; trackId: string; name: string }
  | { kind: 'album'; key: string; name: string };

export const soundKeepTarget = (
  pins: readonly ISoundPin[],
): TSoundKeepFor | undefined => {
  const pin = pins.find(
    (one) => (one.kind === 'library' || one.kind === 'album') && one.id,
  );
  if (!pin?.id) {
    return undefined;
  }
  return pin.kind === 'album'
    ? { kind: 'album', key: albumKeyOfPinId(pin.id), name: pin.name }
    : { kind: 'song', trackId: pin.id, name: pin.name };
};

/** "Title — Artist" as the pin wrote it, apart again. */
const SEPARATOR = ' — ';
const albumNameParts = (name: string): { title: string; artist: string } => {
  const at = name.lastIndexOf(SEPARATOR);
  return at < 0
    ? { title: name, artist: '' }
    : { title: name.slice(0, at), artist: name.slice(at + SEPARATOR.length) };
};

/** What a draft was saved as, and the record it plays for, if it does. */
interface ISoundKept {
  name: string;
  keptFor?: TSoundKeepFor['kind'];
}

export const keepSoundDraftFor = async (
  target: TSoundKeepFor,
  profile: ISoundProfile,
  before: ISoundBefore,
  layers: ISoundLayers,
): Promise<ISoundKept> => {
  const saved = await keepSoundDraft(target.name, profile, layers);
  const pick = { presetId: saved.id };
  let reach: Parameters<typeof songSoundPicked>[0];
  if (target.kind === 'album') {
    const { title, artist } = albumNameParts(target.name);
    await setAlbumSound(target.key, title, artist, pick);
    reach = (playing) => pickCovers(playing, { albumKey: target.key });
  } else {
    const tracks = await window.electron.ipcRenderer.queryLibrary({
      type: 'tracks',
      ids: [target.trackId],
    });
    const identity = tracks[0] ? libraryTrackIdentity(tracks[0]) : undefined;
    if (!identity) {
      // Kept as a preset all the same: nothing of the draft is lost.
      log.error('The song a draft was kept for is not in the Library');
      return { name: saved.name };
    }
    await pickLibrarySongSounds([identity], pick);
    reach = (playing) => pickCovers(playing, { keys: [identity.key] });
  }
  // A sound kept for a part that is switched off would never play: choosing
  // "for this song" is choosing that songs play their own.
  const part = target.kind === 'album' ? 'albums' : 'songs';
  const parts = readSongSoundParts();
  if (!parts[part]) {
    setSongSoundParts({ ...parts, [part]: true });
  }
  await playSoundBefore(before, layers);
  songSoundPicked(reach);
  return { name: saved.name, keptFor: target.kind };
};
