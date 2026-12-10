/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { albumPinId, type ISoundPin } from '../../common/soundChat/soundPins';
import { openSoundChat, pinSoundReference } from './soundChatStore';

/**
 * Tune with AI asked for from another page, with its reference already
 * pinned (Ivan, 2026-12-10: "from the lib I want to send to improve or
 * create a preset pinning the album already"). The chat's pane stands beside
 * the DSP page and nowhere else, and the shell owns which page is open, so
 * the shell is asked (`useShellPageRequests`).
 */
export const OPEN_SOUND_CHAT_EVENT = 'fluideq-open-sound-chat';

/** The chat out beside the DSP page, `pin` on the message being written. */
export const tuneWithPin = (pin: ISoundPin): void => {
  pinSoundReference(pin);
  openSoundChat();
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
