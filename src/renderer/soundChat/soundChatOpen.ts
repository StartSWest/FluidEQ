/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { setSmartMode } from './smartEqStore';
import { albumPinId, type ISoundPin } from '../../common/soundChat/soundPins';
import {
  askSoundChatFor,
  clearSoundPins,
  openSoundChat,
  pinSoundReference,
} from './soundChatStore';

/**
 * Tune with AI asked for from another page, with its reference already
 * pinned (Ivan, 2026-12-10: "from the lib I want to send to improve or
 * create a preset pinning the album already"). The chat's pane stands beside
 * the DSP page and nowhere else, and the shell owns which page is open, so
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

/** The chat out beside the DSP page, `pin` on the message being written. */
export const tuneWithPin = (pin: ISoundPin): void => {
  // One conversation to a record (Ivan, 2026-12-10): a chat under way about
  // another one would carry its measurements into this - slower, dearer,
  // and "the draft" meaning two things - so the pane goes back to this
  // record's own chat or starts one (`soundChatResume.ts`). The chat it
  // leaves goes to Past chats, of which FluidEQ keeps thirty. Unsent pins
  // were the other record's too.
  askSoundChatFor(pin);
  clearSoundPins();
  pinSoundReference(pin);
  openTuneWithAi();
  window.dispatchEvent(new Event(OPEN_SOUND_CHAT_EVENT));
};

/** A Library song as the pin picker's own list would pin it. */
export const songPinOf = (track: {
  id: string;
  title: string;
  artist?: string;
}): ISoundPin => ({
  kind: 'library',
  name: track.artist ? `${track.title} — ${track.artist}` : track.title,
  id: track.id,
});

/** A Library album as the pin picker's own list would pin it. */
export const albumPinOf = (album: {
  key: string;
  title: string;
  artist: string;
}): ISoundPin => ({
  kind: 'album',
  name: album.artist ? `${album.title} — ${album.artist}` : album.title,
  id: albumPinId(album.key),
});
