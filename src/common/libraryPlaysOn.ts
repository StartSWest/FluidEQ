/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * THE LIBRARY PLAYS ON WITH THE WINDOW'S PAGE LET GO.
 *
 * A song is played by the native host, which is main's, and its rack is the
 * FluidEQ Engine's. The page used to be kept for the whole of every song all
 * the same, four hundred megabytes for a window nobody saw (Ivan, 2026-12-27:
 * "make sure lib also release the ram"), and then for the change from each
 * song to the next ("esto es un proceso en C++, no tiene por qué pararse si
 * está minimizado").
 *
 * So once a song is under way the page tells main what follows it: the songs
 * of the queue in the order they play, as the page's own rules put them, and
 * the fade between them. Put away, the page is let go; main follows the
 * host's own clock and carries the queue from one song to the next itself
 * (`main/libraryPlaysOn.ts`), and has the page back only where something is
 * left to be decided: a song nobody has measured yet, one with a sound of its
 * own, the end of the list. The page that comes back takes over the song that
 * plays by then without touching it (`renderer/dsp/takeOver.ts`).
 *
 * No rule of the queue is anywhere but in the page: main is given an order,
 * and keeps to it.
 */
import type { ISourceAnalysisUpdate } from './dsp/sourceAnalysis';
import type { IHearingNow } from './library/hearing';

/** Window to main: what plays on and until where, or null for not without me. */
export const LIBRARY_PLAYS_ON_CHANNEL = 'library-plays-on';

/** Asked of main by a page as it starts: the song the host is playing. */
export const PLAYING_DECK_CHANNEL = 'dsp-host-playing-deck';

/** Asked of main by a page as it starts: where FluidEQ was closed, if asleep. */
export const LIBRARY_LEFT_AT_CHANNEL = 'library-left-at';

/** How one song goes into the next, as the host is told it. */
export interface ILibraryFade {
  durationMs: number;
  /** Its place in `CROSSFADE_CURVES`. */
  curve: number;
  /** The Custom curve sampled, outgoing then incoming. */
  table?: readonly number[];
  /** The fade begins before the music ends, and not once it has. */
  isEarly: boolean;
}

export interface ILibraryPlaysOn {
  /** The song's file, as the host was given it, and its id. */
  path: string;
  trackId: string;
  /** Where in the song the page is wanted back, if nothing follows by itself. */
  wakeAtSeconds: number;
  /** The songs after it, in the order they play. */
  next: readonly string[];
  /** Repeat one: it starts again each time it ends. */
  isRepeated: boolean;
  fade?: ILibraryFade;
  /** What has been heard of it so far, for its play to be counted once. */
  heard?: IHearingNow;
}

/** The queue moved on with no page there: what the next page has to know. */
export interface ILibraryMoved {
  trackId: string;
  /** How many songs of the queue on from the one the page left. */
  steps: number;
  /** What the output was last told of the sound. */
  source: ISourceAnalysisUpdate;
  heard?: IHearingNow;
}

/** The deck being heard, for a page that takes it over. */
export interface IPlayingDeck {
  path: string;
  deck: 0 | 1;
  positionSeconds: number;
  isPlaying: boolean;
  /** Which opening of the output this is; another one has empty decks. */
  deviceGeneration: number;
  moved?: ILibraryMoved;
}

/** Where the Library stood as FluidEQ was closed with its page let go. */
export interface ILibraryLeftAt {
  trackId: string;
  steps: number;
  positionMs: number;
}

const LONGEST_PATH = 32_768;
const LONGEST_ID = 512;
/** More songs than are listened to in a day; the page is had back after them. */
export const LONGEST_RUN = 500;
const LONGEST_FADE_MS = 60_000;
const LONGEST_TABLE = 1_024;

const isObject = (raw: unknown): raw is Record<string, unknown> =>
  typeof raw === 'object' && raw !== null && !Array.isArray(raw);
const isAmount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;
const isId = (value: unknown): value is string =>
  typeof value === 'string' && value !== '' && value.length <= LONGEST_ID;

const parseFade = (raw: unknown): ILibraryFade | undefined => {
  if (
    !isObject(raw) ||
    !isAmount(raw.durationMs) ||
    raw.durationMs > LONGEST_FADE_MS ||
    !isAmount(raw.curve) ||
    !Number.isInteger(raw.curve)
  ) {
    return undefined;
  }
  const { table } = raw;
  const isTable =
    Array.isArray(table) &&
    table.length <= LONGEST_TABLE &&
    table.every((value) => typeof value === 'number' && Number.isFinite(value));
  return {
    durationMs: raw.durationMs,
    curve: raw.curve,
    isEarly: raw.isEarly === true,
    ...(isTable ? { table: table as number[] } : {}),
  };
};

const parseHeard = (raw: unknown): IHearingNow | undefined =>
  isObject(raw) && isAmount(raw.heardMs) && isAmount(raw.atMs)
    ? {
        heardMs: raw.heardMs,
        atMs: raw.atMs,
        isCounted: raw.isCounted === true,
      }
    : undefined;

export const parseLibraryPlaysOn = (
  raw: unknown,
): ILibraryPlaysOn | undefined => {
  if (!isObject(raw)) {
    return undefined;
  }
  const { path, trackId, wakeAtSeconds, next } = raw;
  if (
    typeof path !== 'string' ||
    path === '' ||
    path.length > LONGEST_PATH ||
    !isId(trackId) ||
    !isAmount(wakeAtSeconds) ||
    wakeAtSeconds === 0 ||
    !Array.isArray(next) ||
    next.length > LONGEST_RUN ||
    !next.every(isId)
  ) {
    return undefined;
  }
  const fade = parseFade(raw.fade);
  const heard = parseHeard(raw.heard);
  return {
    path,
    trackId,
    wakeAtSeconds,
    next: [...next],
    isRepeated: raw.isRepeated === true,
    ...(fade ? { fade } : {}),
    ...(heard ? { heard } : {}),
  };
};

export const parseLibraryLeftAt = (raw: unknown): ILibraryLeftAt | undefined =>
  isObject(raw) &&
  isId(raw.trackId) &&
  isAmount(raw.steps) &&
  Number.isInteger(raw.steps) &&
  isAmount(raw.positionMs)
    ? { trackId: raw.trackId, steps: raw.steps, positionMs: raw.positionMs }
    : undefined;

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
