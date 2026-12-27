/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ISongSoundParts, ISongSoundState } from './songSoundEvents';

/**
 * AUTO EQ'S SAVED SOUNDS AND THE WINDOW PUT AWAY (`windowHold.ts`).
 *
 * The window's page puts a song's own sound on and gives the listener's back,
 * and it used to be kept for that for as long as anything was kept at all:
 * one song given a sound once, and the page was never let go again. Seen on
 * the first real window with game sound out of the way ("keeps its page for:
 * library, songs, share-audio", 2026-12-27).
 *
 * Now it is kept while a saved sound is on, and main, which reads what the
 * machine plays, wakes it for a song that has one (`main/ipc/songSoundWake.ts`).
 */

/** The window's two switches for saved sounds, each time they are not what main has. */
export const SONG_SOUND_PARTS_CHANNEL = 'song-sound-parts';

/**
 * The window has decided about the song playing, by its key: from here what
 * it does about it is its own to hold itself by.
 */
export const SONG_SOUND_CONSIDERED_CHANNEL = 'song-sound-considered';

export const NO_SONG_SOUND_PARTS: ISongSoundParts = {
  songs: false,
  albums: false,
};

/** The switches as main takes them from the window: nothing but two of them. */
export const parseSongSoundParts = (
  raw: unknown,
): ISongSoundParts | undefined => {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return undefined;
  }
  const { songs, albums } = raw as Record<string, unknown>;
  return typeof songs === 'boolean' && typeof albums === 'boolean'
    ? { songs, albums }
    : undefined;
};

/** A key a song can have: a player's name, a title and an artist. */
const LONGEST_KEY = 4096;

export const parseConsideredSong = (raw: unknown): string | undefined =>
  typeof raw === 'string' && raw !== '' && raw.length <= LONGEST_KEY
    ? raw
    : undefined;

const isAny = (kept: Readonly<Record<string, unknown>> | undefined): boolean =>
  kept !== undefined && Object.keys(kept).length > 0;

/**
 * Whether the page letting go now would end something of a saved sound that
 * only the page can: a song's sound on and the listener's own to be given
 * back after it, here or on an output left meanwhile; one on its way; or a
 * change made to a song's sound and not saved yet, which is kept nowhere else.
 */
export const isSongSoundAtWork = (state: ISongSoundState): boolean =>
  state.pending !== undefined ||
  state.owed !== undefined ||
  state.session?.owner !== undefined ||
  state.session?.handBack !== undefined ||
  state.session?.goingOn !== undefined ||
  isAny(state.parked) ||
  isAny(state.working);
