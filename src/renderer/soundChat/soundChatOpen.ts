/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { setSmartMode } from './smartEqStore';
import type { ISongIdentity } from '../../common/songIdentity';
import { albumPinId, type ISoundPin } from '../../common/soundChat/soundPins';
import { playingPinOf } from '../../common/soundChat/soundPlaying';
import {
  askSoundChatFor,
  clearSoundPins,
  openSoundChat,
  pinSoundReference,
} from './soundChatStore';
import { recordName } from '../../common/recordName';
import type { ILibraryScope } from '../../common/library/query';
import {
  SOUND_SET_IDS_MOST,
  type ISoundSongScope,
  type ISoundSongSet,
} from '../../common/soundChat/soundSongSet';

/**
 * Tune with AI asked for from another page, with its reference already
 * pinned (Ivan, 2026-12-10: "from the lib I want to send to improve or
 * create a preset pinning the album already"). The chat's pane stands beside
 * the DSP page and the Library, and the shell owns which page is open, so
 * the shell is asked (`useShellPageRequests`).
 */
export const OPEN_SOUND_CHAT_EVENT = 'fluideq-open-sound-chat';

/**
 * The pane out on its Tune with AI side. The pane has two sides since Smart
 * EQ took the other, and it opened on whichever was used last: pressed
 * after a Smart EQ run, the Tune with AI key showed Smart EQ (Ivan,
 * 2026-12-10: "is not automatically selecting tune with AI tab").
 */
export const openTuneWithAi = (): void => {
  setSmartMode('ai');
  openSoundChat();
};

/**
 * The chat out beside its page, `pin` on the message being written. With
 * `again`, a conversation this record already had is set to work again
 * too, as a press on a record in the Library asks; without it, it comes back
 * as it was left.
 */
export const tuneWithPin = (pin: ISoundPin, { again = true } = {}): void => {
  // One conversation to a record (Ivan, 2026-12-10): a chat under way about
  // another one would carry its measurements into this - slower, dearer,
  // and "the draft" meaning two things - so the pane goes back to this
  // record's own chat or starts one (`soundChatResume.ts`). The chat it
  // leaves goes to Past chats, of which FluidEQ keeps thirty. Unsent pins
  // were the other record's too.
  askSoundChatFor({ pin, again });
  clearSoundPins();
  pinSoundReference(pin);
  openTuneWithAi();
  window.dispatchEvent(new Event(OPEN_SOUND_CHAT_EVENT));
};

/**
 * The DSP bar's Tune with AI key, and Auto EQ's: the conversation of the
 * song that is playing, whatever plays it (Ivan, 2026-12-11: "when I want to
 * tune the current playing song with AI make sure to start a new chat if the
 * song is not the same"). Its earlier conversation comes back as it was
 * left - the key also just opens the pane, and pressed again it must not
 * set the assistant to work again - or a new one pins the song and starts by
 * itself. It used to open whatever chat was open last, so a Karaoke song got
 * the previous song's conversation and its draft. With nothing playing, the
 * pane as it was.
 */
export const tunePlaying = (playing: ISongIdentity | undefined): void => {
  if (!playing) {
    openTuneWithAi();
    window.dispatchEvent(new Event(OPEN_SOUND_CHAT_EVENT));
    return;
  }
  tuneWithPin(playingPinOf(playing), { again: false });
};

/** A Library song as the pin picker's own list would pin it. */
export const songPinOf = (track: {
  id: string;
  title: string;
  artist?: string;
}): ISoundPin => ({
  kind: 'library',
  name: recordName(track.title, track.artist),
  id: track.id,
});

/**
 * A Library list's songs as a set Tune with AI tunes as one: a folder's, a
 * genre's, a playlist's or a selection's (`soundSongSet.ts`). None for a
 * scope a set cannot be - an album or an artist, which have their own - or
 * for more songs picked by hand than a set holds.
 */
export const songSetOf = (
  name: string,
  scope: ILibraryScope,
): ISoundSongSet | undefined => {
  let set: ISoundSongScope | undefined;
  if (scope.folder) {
    set = { folder: scope.folder };
  } else if (scope.beneath) {
    set = { beneath: scope.beneath };
  } else if (scope.genre) {
    set = { genre: scope.genre };
  } else if (
    scope.ids &&
    scope.ids.length > 1 &&
    scope.ids.length <= SOUND_SET_IDS_MOST
  ) {
    set = { ids: [...scope.ids] };
  }
  return set && name.trim() ? { name: name.trim(), scope: set } : undefined;
};

/** A Library album as the pin picker's own list would pin it. */
export const albumPinOf = (album: {
  key: string;
  title: string;
  artist: string;
}): ISoundPin => ({
  kind: 'album',
  name: recordName(album.title, album.artist),
  id: albumPinId(album.key),
});
