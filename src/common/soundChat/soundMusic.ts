/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { recordName } from '../recordName';
import type { ISongIdentity } from '../songIdentity';
import { playingPinOf } from './soundPlaying';
import { albumPinId, type TSoundPinKind } from './soundPins';

/**
 * What music plays now, as `read_sound` tells the assistant, with the ids
 * its tools take. The sound chat in FluidEQ names its references by pins;
 * an AI of the member's own has no pins, and asked "let's tune the current
 * album" Ivan's Codex answered "which album?" (2026-12-15): nothing it
 * could read said what was playing. Main adds the Library's tags of the
 * song (`main/soundChat/soundReadTool.ts`).
 */

const NOTHING =
  'Nothing plays in FluidEQ, and no other player on this computer names a song. When the member speaks of "this song" or "the current album", ask them to play it, or which one they mean.';

const WHICH =
  'When the member speaks of this song, the song playing, this album or the current album without naming another, it is this one: never ask which. measure_track takes track and measure_album takes album, each exactly as written here; with no track, listen_live with song set to song. The reference stays this record even when the music moves on while you work.';

/** Where the song plays from, as the assistant is told. */
const FROM: Partial<Record<TSoundPinKind, string>> = {
  library: 'the Library',
  karaoke: 'the Karaoke',
  playing: 'another program, which FluidEQ has no file of',
};

const soundMusic = (
  identity: ISongIdentity | undefined,
  isPlaying: boolean,
) => {
  if (!identity) {
    return { note: NOTHING };
  }
  const pin = playingPinOf(identity);
  const fromLibrary = pin.kind === 'library';
  return {
    song: recordName(identity.title, identity.artist),
    // Paused, it is still the record the member was listening to.
    isPlaying,
    from: FROM[pin.kind] ?? FROM.playing,
    ...(identity.isVideo ? { isVideo: true } : {}),
    ...(pin.kind === 'library' || pin.kind === 'karaoke'
      ? { track: pin.id }
      : {}),
    ...(fromLibrary && identity.albumKey
      ? { album: albumPinId(identity.albumKey) }
      : {}),
    note: `${isPlaying ? '' : 'Paused: the last song that played. '}${WHICH}`,
  };
};

export default soundMusic;
