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
import type { IRecordOf } from '../../common/recordPresets';
import pinsOfMessage from '../../common/soundChat/soundPinsRead';
import {
  SOUND_DRAFT_ID,
  playsSoundDraft,
} from '../../common/soundChat/soundChat';
import { isSoundChatKey } from '../../common/soundChat/soundChatKeys';
import type { IStudioChat } from '../../common/studioChat';
import { libraryTrackIdentity } from '../../common/songIdentity';
import { canKeepSongSound } from '../../common/songSoundMemory';
import { songOfPin } from '../../common/soundChat/soundPlaying';
import { pickCovers } from '../../common/songSoundChoices';
import { readSongSoundParts, songSoundPicked } from '../audio/songSoundSession';
import { putRecordPreset } from '../dsp/recordPresets';
import { readDspSettings } from '../dsp/store';
import { removeUserDspPreset } from '../dsp/userDspPresets';
import {
  pickLibrarySongSounds,
  saveSongSound,
  setAlbumSound,
} from '../utils/songSoundApi';
import { songsOfKept, type TSoundKeepFor } from './soundKeepFor';
import {
  keepSoundDraft,
  playSoundBefore,
  saveSoundDraft,
  type ISoundLayers,
} from './soundSound';
import { recordNameParts } from '../../common/recordName';

/**
 * A draft kept for the record it was tuned on (Ivan, 2026-12-10: "if a song
 * is pinned, instead of creating a preset it creates that song's sound ...
 * same as we do for album", and "we should be able to choose in the chat if
 * he wants it as preset instead").
 *
 * A song's or an album's sound names a preset, and the preset is where a
 * rack and its curve live (`ISongSound`, `IPresetPick`), so the draft is
 * saved as the record's own preset - kept with the record and beside its
 * music, never among the member's presets (`common/recordPresets.ts`) - and
 * that preset is given to the record as Auto EQ gives one in the Library. Then
 * the member's own sound goes back to what it was before the chat: the
 * tuning is the record's now, it plays when the record plays and gives way
 * when another does. Left as the playing sound it would have been
 * everything's.
 */

export type { TSoundKeepFor } from './soundKeepFor';

/** A pin as the record Keep keeps a draft for, where it is one. */
export const keepForPin = (pin: ISoundPin): TSoundKeepFor | undefined => {
  if (pin.kind === 'songs' && pin.id) {
    return { kind: 'songs', setId: pin.id, name: pin.name };
  }
  if ((pin.kind === 'library' || pin.kind === 'album') && pin.id) {
    return pin.kind === 'album'
      ? { kind: 'album', key: albumKeyOfPinId(pin.id), name: pin.name }
      : { kind: 'song', trackId: pin.id, name: pin.name };
  }
  // A song the Karaoke or another program played: Auto EQ keeps a sound
  // for it as it does for a Library song (Ivan, 2026-12-11: "we can do
  // something similar to lib, but for any system sound"), and not for a
  // page that is not a song (`canKeepSongSound`).
  const song = songOfPin(pin);
  return song && canKeepSongSound(song)
    ? { kind: 'played', identity: song, name: pin.name }
    : undefined;
};

export const soundKeepTarget = (
  pins: readonly ISoundPin[],
): TSoundKeepFor | undefined =>
  pins.reduce<TSoundKeepFor | undefined>(
    (found, pin) => found ?? keepForPin(pin),
    undefined,
  );

/**
 * The pins of the message the chat is answering. The box's pins are the
 * NEXT message's, and may be another record's by the time Keep is pressed;
 * a draft is kept for, and named after, what it was measured and made for.
 * None where no reply is running: the box says then.
 */
export const answeredPins = (chat: IStudioChat | undefined): ISoundPin[] => {
  if (!isSoundChatKey(chat?.projectId) || !chat?.busy) {
    return [];
  }
  const mine = chat.entries.filter(({ kind }) => kind === 'me');
  const asked = mine[mine.length - 1];
  return asked?.kind === 'me' ? pinsOfMessage(asked.text) : [];
};

/** The record the chat is at work on, where what it answers names one. */
export const soundChatRecord = (
  chat: IStudioChat | undefined,
): TSoundKeepFor | undefined => soundKeepTarget(answeredPins(chat));

/**
 * The record a draft just put on was made for. FluidEQ's own chat answers a
 * message, and that message's pins say. A draft from the member's own AI
 * answers no message of FluidEQ's: it was made for the record Tune with AI
 * was pressed on, the one its request was written for (`ownAiPrompt`).
 * Left to the box, Keep took the pins a conversation of FluidEQ's own chat
 * had put back there: an album tuned days before was given the draft, and
 * the album it was made for kept nothing (Ivan, 2026-12-16: "it sets to no
 * preset ... and not album sound is set").
 */
export const soundDraftRecord = (
  chat: IStudioChat | undefined,
  askedPin: ISoundPin | undefined,
): TSoundKeepFor | undefined =>
  soundChatRecord(chat) ?? (askedPin ? keepForPin(askedPin) : undefined);

/**
 * A draft kept for a set of songs - a folder, a playlist, a selection: it
 * is saved as one of the member's presets, named after the set, and each
 * song is given it, as the set's Sound menu gives a preset to a selection.
 * A record's own preset is one record's; fifty copies of one sound, one
 * beside each song, would be fifty presets to tell apart later.
 */
const keepSoundDraftForSongs = async (
  target: Extract<TSoundKeepFor, { kind: 'songs' }>,
  profile: ISoundProfile,
  before: ISoundBefore,
  layers: ISoundLayers,
): Promise<ISoundKept> => {
  const ids = await songsOfKept(target);
  const tracks = ids.length
    ? await window.electron.ipcRenderer.queryLibrary({
        type: 'tracks',
        ids: [...ids],
      })
    : [];
  const identities = tracks.flatMap((track) => {
    const identity = libraryTrackIdentity(track);
    return identity ? [identity] : [];
  });
  // Saved, not put on: what plays now goes on playing until the member's
  // own sound comes back below, and only where the draft was what played.
  const wasPlaying = playsSoundDraft(readDspSettings());
  const saved = await saveSoundDraft(target.name, profile);
  if (identities.length === 0) {
    // Kept as a preset all the same: nothing of the draft is lost.
    log.error('None of the songs a draft was kept for is in the Library');
    return { name: saved.name };
  }
  // The member's own sound back BEFORE the songs have theirs, as for a
  // record (`keepSoundDraftFor`): given first, a song of the set playing
  // would hand back the draft at its end.
  if (wasPlaying) {
    await playSoundBefore(before, layers);
  }
  await pickLibrarySongSounds(identities, { presetId: saved.id });
  const keys = identities.map((identity) => identity.key);
  songSoundPicked((playing) => pickCovers(playing, { keys }));
  return {
    name: saved.name,
    keptFor: target,
    ...(readSongSoundParts().songs ? {} : { partOff: 'songs' as const }),
  };
};

/** What a draft was saved as, and the record it plays for, if it does. */
interface ISoundKept {
  name: string;
  keptFor?: TSoundKeepFor;
  /** Its part of Auto EQ is off: kept, and not playing yet. */
  partOff?: 'songs' | 'albums';
}

export const keepSoundDraftFor = async (
  target: TSoundKeepFor,
  profile: ISoundProfile,
  before: ISoundBefore,
  layers: ISoundLayers,
): Promise<ISoundKept> => {
  if (target.kind === 'songs') {
    return keepSoundDraftForSongs(target, profile, before, layers);
  }
  const library = window.electron.ipcRenderer;
  let reach: Parameters<typeof songSoundPicked>[0];
  let give: (presetId: string) => Promise<void>;
  let record: IRecordOf;
  if (target.kind === 'played') {
    // Kept as a Library song's is, keyed by the song its player gave: the
    // Karaoke's has a file beside its music, another program's lives in
    // FluidEQ's own folder alone (`main/recordPresets.ts`).
    const { identity } = target;
    record = {
      kind: 'song',
      key: identity.key,
      name: target.name,
      player: identity.source === 'karaoke' ? 'karaoke' : 'other',
    };
    give = (presetId) => saveSongSound(identity, { presetId });
    reach = (playing) => pickCovers(playing, { keys: [identity.key] });
  } else if (target.kind === 'album') {
    const { title, artist } = recordNameParts(target.name);
    // A song of the album: its folder is where the album's copy goes.
    const [trackId] = await library.queryLibrary({
      type: 'ids',
      query: {
        shelf: 'tracks',
        scope: { album: target.key },
        direction: 'asc',
      },
      offset: 0,
      limit: 1,
    });
    record = {
      kind: 'album',
      key: target.key,
      name: target.name,
      ...(trackId ? { trackId } : {}),
    };
    give = (presetId) => setAlbumSound(target.key, title, artist, { presetId });
    reach = (playing) => pickCovers(playing, { albumKey: target.key });
  } else {
    const tracks = await library.queryLibrary({
      type: 'tracks',
      ids: [target.trackId],
    });
    const identity = tracks[0] ? libraryTrackIdentity(tracks[0]) : undefined;
    if (!identity) {
      // Kept as a preset all the same: nothing of the draft is lost.
      log.error('The song a draft was kept for is not in the Library');
      const saved = await keepSoundDraft(target.name, profile, layers);
      return { name: saved.name };
    }
    record = { kind: 'song', key: target.trackId, name: target.name };
    give = (presetId) => pickLibrarySongSounds([identity], { presetId });
    reach = (playing) => pickCovers(playing, { keys: [identity.key] });
  }
  // The record's own preset, kept with the record and beside its music
  // (`recordPresets.ts`), in place of the one it had: not one of the
  // member's presets, and in no list but that record's own.
  const { modifiedFrom: _from, ...settings } = profile.settings;
  // Kept from the line over the chat while another record plays, the draft
  // is not what plays: that record's own sound stays (Ivan, 2026-12-19).
  const wasPlaying = playsSoundDraft(readDspSettings());
  const { preset } = await putRecordPreset(record, settings, profile.curve);
  // The member's own sound back BEFORE the record has its preset: giving it
  // one is told to the window at once, and a song of that record playing
  // borrows what it finds playing to hand back at its end. Given first, what
  // it found was the draft - which is about to go - and the member's sound,
  // put back a moment later, landed over the preset the song had just taken,
  // as a change made by hand (Ivan, 2026-12-11: "I am trying to set as album
  // song and nothing happens").
  if (wasPlaying) {
    await playSoundBefore(before, layers);
  }
  await give(preset.id);
  // A sound kept for a part that is switched off does not play. The switch
  // is the member's: it is said and offered, as the Library offers it, and
  // not thrown for them (Ivan, 2026-12-10: "if song sound is off it needs
  // to offer to turn it on like we do in lib").
  const part = target.kind === 'album' ? 'albums' : 'songs';
  const partOff = readSongSoundParts()[part] ? undefined : part;
  // The draft's own entry among the presets is done with, now that
  // nothing plays it.
  await removeUserDspPreset(SOUND_DRAFT_ID);
  songSoundPicked(reach);
  return {
    name: preset.name,
    keptFor: target,
    ...(partOff ? { partOff } : {}),
  };
};
