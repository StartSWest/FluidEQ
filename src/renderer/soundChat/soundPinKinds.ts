/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TranslationKey } from '../../common/i18n/en';
import type {
  TPickedPinKind,
  TSoundPinKind,
} from '../../common/soundChat/soundPins';
import type { MenuIconName } from '../icons/MenuIcon';

/**
 * What each kind of pin is called and drawn with, for the picker that lists
 * them (`SoundPinPicker.tsx`) and the chips over the box (`SoundPinRow.tsx`).
 */

export const SOUND_PIN_KIND_ROWS: Record<
  TPickedPinKind,
  { icon: MenuIconName; label: TranslationKey; hint: TranslationKey }
> = {
  library: {
    icon: 'song',
    label: 'soundChat.pin.library',
    hint: 'soundChat.pin.libraryHint',
  },
  album: {
    icon: 'album',
    label: 'soundChat.pin.album',
    hint: 'soundChat.pin.albumHint',
  },
  playing: {
    icon: 'play',
    label: 'soundChat.pin.playing',
    hint: 'soundChat.pin.playingHint',
  },
  output: {
    icon: 'volume',
    label: 'soundChat.pin.output',
    hint: 'soundChat.pin.outputHint',
  },
  preset: {
    icon: 'eqBars',
    label: 'soundChat.pin.preset',
    hint: 'soundChat.pin.presetHint',
  },
  genre: {
    icon: 'genre',
    label: 'soundChat.pin.genre',
    hint: 'soundChat.pin.genreHint',
  },
  artist: {
    icon: 'artist',
    label: 'soundChat.pin.artist',
    hint: 'soundChat.pin.artistHint',
  },
  sound: {
    icon: 'sparkle',
    label: 'soundChat.pin.sound',
    hint: 'soundChat.pin.soundHint',
  },
};

export const SOUND_PIN_ICONS: Record<TSoundPinKind, MenuIconName> = {
  library: SOUND_PIN_KIND_ROWS.library.icon,
  album: SOUND_PIN_KIND_ROWS.album.icon,
  playing: SOUND_PIN_KIND_ROWS.playing.icon,
  // Never in the picker: what is playing, when the Karaoke plays it.
  karaoke: 'microphone',
  // Never in the picker: a folder, a playlist or a selection, from its menu.
  songs: 'playlist',
  output: SOUND_PIN_KIND_ROWS.output.icon,
  preset: SOUND_PIN_KIND_ROWS.preset.icon,
  genre: SOUND_PIN_KIND_ROWS.genre.icon,
  artist: SOUND_PIN_KIND_ROWS.artist.icon,
  sound: SOUND_PIN_KIND_ROWS.sound.icon,
};

/** The kinds with a list or a name to give; the other two are pinned as they are. */
export type TListedKind = Exclude<TPickedPinKind, 'playing' | 'output'>;

export const SOUND_PIN_SEARCH: Record<TListedKind, TranslationKey> = {
  library: 'soundChat.pin.searchLibrary',
  album: 'soundChat.pin.searchAlbum',
  preset: 'soundChat.pin.searchPreset',
  genre: 'soundChat.pin.searchGenre',
  artist: 'soundChat.pin.searchArtist',
  sound: 'soundChat.pin.searchSound',
};
