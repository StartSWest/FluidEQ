/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * THE LIBRARY PLAYS ON WITH THE WINDOW'S PAGE LET GO.
 *
 * A song is played by the native host, which is main's; the page is needed
 * only where something is decided about it: what comes next, the fade into
 * it, a press. It used to be kept for the whole of every song, four hundred
 * megabytes for a window nobody saw (Ivan, 2026-12-27: "make sure lib also
 * release the ram").
 *
 * So once a song is under way the page tells main that it can go on without
 * it, and until where. Put away, the page is let go; main follows the host's
 * own clock and has the page back a little before the song's end, or as soon
 * as anything else happens to it (`main/libraryPlaysOn.ts`). The page that
 * comes back takes the song over as it plays, without touching it
 * (`renderer/dsp/takeOver.ts`), chooses the next one by its own rules, and
 * can go again. No rule of the queue is anywhere but in the page.
 */

/** Window to main: what plays on and until where, or null for not without me. */
export const LIBRARY_PLAYS_ON_CHANNEL = 'library-plays-on';

/** Asked of main by a page as it starts: the song the host is playing. */
export const PLAYING_DECK_CHANNEL = 'dsp-host-playing-deck';

export interface ILibraryPlaysOn {
  /** The song's file, as the host was given it. */
  path: string;
  /** Where in the song the page is wanted back. */
  wakeAtSeconds: number;
}

/** The deck being heard, for a page that takes it over. */
export interface IPlayingDeck {
  path: string;
  deck: 0 | 1;
  positionSeconds: number;
  isPlaying: boolean;
  /** Which opening of the output this is; another one has empty decks. */
  deviceGeneration: number;
}

const LONGEST_PATH = 32_768;

export const parseLibraryPlaysOn = (
  raw: unknown,
): ILibraryPlaysOn | undefined => {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return undefined;
  }
  const { path, wakeAtSeconds } = raw as Record<string, unknown>;
  return typeof path === 'string' &&
    path !== '' &&
    path.length <= LONGEST_PATH &&
    typeof wakeAtSeconds === 'number' &&
    Number.isFinite(wakeAtSeconds) &&
    wakeAtSeconds > 0
    ? { path, wakeAtSeconds }
    : undefined;
};

/** A page comes up in a second or two; on a slow machine, in several. */
export const ROOM_TO_COME_BACK_MS = 25_000;

/**
 * Not worth letting a page go for less of a song than this: it would be back
 * almost at once, and coming back is the dear part.
 */
export const WORTH_LEAVING_FOR_MS = 45_000;

/** The first seconds of a song belong to the page: its fade, its level. */
export const SONG_SETTLED_MS = 8_000;

/**
 * Where a page is wanted back in a song, or nothing for one it is not to
 * leave: too near its end, just begun, or of no known length.
 */
export const wakeAtMs = ({
  positionMs,
  endMs,
  crossfadeMs,
}: {
  positionMs: number;
  /** Where the music ends, which may be before the file does. */
  endMs: number;
  crossfadeMs: number;
}): number | undefined => {
  const at = endMs - crossfadeMs - ROOM_TO_COME_BACK_MS;
  return Number.isFinite(endMs) &&
    positionMs >= SONG_SETTLED_MS &&
    at - positionMs >= WORTH_LEAVING_FOR_MS
    ? at
    : undefined;
};
