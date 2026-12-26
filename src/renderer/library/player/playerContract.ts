/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What the library player promises its consumers, and the constants that shape
 * how it behaves.
 *
 * Split out of `LibraryPlayerContext` because the contract is read far more
 * often than the machinery behind it: every bar, menu and test that drives
 * playback imports this and none of them care how a deck is cued. It is also
 * the half that can be read without holding the whole transport in your head.
 */
import { ILibraryQueue, TLibraryRepeat } from '../../../common/library/queue';
import { ILibraryTrack } from '../../../common/library/types';
import type { ILastSurprise } from './useSurprise';

export const REPEAT_CYCLE: readonly TLibraryRepeat[] = ['off', 'all', 'one'];

export const nextRepeat = (repeat: TLibraryRepeat): TLibraryRepeat =>
  REPEAT_CYCLE[(REPEAT_CYCLE.indexOf(repeat) + 1) % REPEAT_CYCLE.length];

export const clampVolume = (value: number): number =>
  Math.min(1, Math.max(0, value));

export const normalizationChanged = (
  previous: ILibraryTrack['normalization'],
  next: NonNullable<ILibraryTrack['normalization']>,
): boolean =>
  !previous ||
  previous.version !== next.version ||
  Math.abs(previous.truePeakDbtp - next.truePeakDbtp) >= 0.01 ||
  Math.abs(previous.integratedLufs - next.integratedLufs) >= 0.01 ||
  previous.maxShortTermLufs !== next.maxShortTermLufs ||
  previous.foldTrimDb !== next.foldTrimDb ||
  previous.edges?.leadInMs !== next.edges?.leadInMs ||
  previous.edges?.endMs !== next.edges?.endMs;

/**
 * How much leading silence is worth a seek.
 *
 * Below this the jump costs a decoder re-sync for something nobody could hear
 * missing, and the incoming deck is better off simply starting at the file's
 * first sample.
 */
export const MIN_LEAD_IN_TRIM_MS = 250;

/**
 * How long the level takes to come back after a seek.
 *
 * Long enough to cover the decoder's re-sync and short enough that nobody
 * reads it as a fade. Ramped on the audio clock, by the deck's own gain — see
 * `fadeInDspDeck`. It was ramped on animation frames, on the reasoning that it
 * should run in step with what is painted; a level is heard rather than
 * painted, and frames stop behind a minimised window while the music does not.
 */
export const SEEK_FADE_MS = 70;
/** Pop-free source handoff; longer than a seek because the decoder is new. */
export const TRACK_FADE_IN_MS = 80;
/** Past this point Previous restarts first; inside it, Previous changes track. */
export const PREVIOUS_RESTART_THRESHOLD_MS = 10_000;

export interface ILibraryPlayerContextValue {
  queue: ILibraryQueue | undefined;
  track: ILibraryTrack | undefined;
  isPlaying: boolean;
  positionMs: number;
  durationMs: number;
  isShuffled: boolean;
  repeat: TLibraryRepeat;
  /**
   * Set while the current track is a video — `LibraryVideoStage` reads this
   * to decide what its own `<video>` should show, instead of this context
   * ever pointing the hidden `Audio()` at it. That split is what keeps video
   * and audio from ever sounding at once.
   */
  videoTrackId: string | undefined;
  /** True once a track Chromium has no demuxer for (`isPlayable === false`,
   * see `isLibraryPlayable`) is asked to play. Nothing is ever handed to a
   * media element in this state — there is no `error` event to swallow,
   * because nothing was ever attempted. */
  isUnplayable: boolean;
  /**
   * A song whose file would not open, said on the bar while the song it led
   * to plays: passed over (`skipped`), or where the list stopped
   * (`useUnplayableSkip`). Optional, so a player without one says nothing.
   */
  unplayableNotice?: { title: string; skipped: boolean };
  /** The queue is whatever list the caller was looking at — a double click
   * inside an album hands the album's own track ids, a filtered search hands
   * the filtered list. */
  playTracks: (trackIds: readonly string[], startTrackId: string) => void;
  /**
   * Pauses and rewinds the loaded item while preserving the track and queue.
   * This is the same Stop contract as Karaoke and Online Media: the controls
   * remain usable from another tab, and Play can resume the item from zero.
   */
  stop: () => void;
  /**
   * Puts the picture away and stops it, leaving the queue untouched.
   *
   * Not the same command as `stop`, and this is the distinction the video
   * stage's Back button was missing: stopping rewinds and pauses, and a
   * stopped video is still the current track, so the picture stayed up over
   * a library nobody could get back to. Closing takes the stage down and
   * gives the shelves the tab back; what is queued behind it survives, and
   * asking that video to play again brings the picture with it.
   */
  closeVideo: () => void;
  toggle: () => void;
  /**
   * Puts the list a song was pressed in under that song, without touching
   * what is playing — the half of a press that arrives once the store has
   * said where the song stands in its list.
   *
   * Only a press re-aims the queue. It used to follow whatever list was on
   * screen, at every change of song and of view, so browsing the Library —
   * or the Library hidden behind the amp — replaced a playlist being played
   * with whatever shelf was open (Ivan, 2026-10-25). Browsing is looking;
   * what plays next is what was played.
   *
   * The current track keeps playing and keeps its place in the new list. If
   * it is not in that list at all the queue is left exactly as it was.
   *
   * `listKey` names the list, so the one the queue is already aimed at is
   * known when it is asked for again: that only tops the queue up, keeping
   * the order the listener made (`extendQueue`).
   */
  retargetQueue: (trackIds: readonly string[], listKey: string) => void;
  /**
   * Tops the queue up from the list it plays — `listKey` naming it as
   * `retargetQueue`'s does — and leaves it alone for any other list. What a
   * change of song asks, so a long list refills the queue as it is played.
   */
  topUpQueue: (trackIds: readonly string[], listKey: string) => void;
  /**
   * WHAT THE LISTENER PUT THERE, AND NOTHING ELSE.
   *
   * Not the rest of the album, not the rest of the shelf — those are the
   * context the queue is playing through, and a panel that listed them would
   * be a copy of the view already on screen. This is only what was added by
   * hand, still ahead of the playhead, in the order it will arrive. It
   * empties itself as it is played.
   */
  upNext: readonly {
    position: number;
    trackId: string;
    isAdded: boolean;
    /** Drawn by continuation once the shelf ran short — see
     * `isContinuationOn`. Neither a pick nor the rest of the record. */
    isContinued: boolean;
  }[];
  /**
   * Whether the player keeps going once the queue runs out, with more of the
   * playing track's genre drawn from the whole library.
   *
   * On unless it has been turned off. A player that stops dead at the end of
   * a record is the surprising one; the toggle lives in the Up Next panel,
   * beside the list it changes, so what it does is visible from where it is
   * pressed rather than buried in a settings page.
   */
  isContinuationOn: boolean;
  setIsContinuationOn: (next: boolean) => void;
  /**
   * Keep playing is about to add, or is asking for, more songs after the
   * last one (`useUpNext`). Up Next shows the rows coming rather than its
   * empty state, so a Surprise me press does not flash "nothing queued".
   */
  isDrawingMore: boolean;
  /** An empty Up Next is not yet an answer (`useUpNext`'s `isSettling`). */
  isUpNextSettling: boolean;
  /**
   * Straight to a track already in the queue, without rebuilding it.
   *
   * `playTracks` would do the job but at a price: it builds a new queue, and
   * a queue built while shuffle is on gets a NEW shuffle, so jumping to the
   * fourth song in Up Next would reorder everything after it. This only moves
   * `position`; the loader effect sees a new `trackId` and starts it.
   */
  jumpToQueuePosition: (position: number) => void;
  /**
   * Puts a list at the end of what is already queued, without disturbing what
   * is playing.
   *
   * With nothing playing it starts the list instead, because "add to up next"
   * on an empty player means the same thing as pressing play and there is no
   * sense in a queue nobody is listening to. Tracks already queued are left
   * where they are rather than duplicated. Answers how many joined, so a
   * drop that added nothing can say so.
   */
  appendToQueue: (trackIds: readonly string[]) => number;
  /** Takes one entry back out of what is queued ahead, by its place in the
   * run — the same song can be in the list more than once. */
  removeUpNextAt: (position: number) => void;
  /**
   * Moves one queued entry to sit at another's place. Refuses to move
   * anything to or past the playhead: this list is what happens NEXT, and
   * dropping something behind the current track would drop it into the past.
   */
  moveUpNext: (from: number, to: number) => void;
  /**
   * Surprise me: a random song from the whole library starts now, from
   * another genre than the one playing when there is one, and Keep playing
   * carries on in its style. The listener's own picks in Up Next stay and
   * play after it; the record they were in and Keep playing's old guesses
   * go. Answers the song started, or null when there was none
   * (`useSurprise`).
   */
  surprise: () => Promise<string | null>;
  /** Whether a surprise left a list to go back to (`useSurpriseReturn`). */
  canReturn: boolean;
  /** Plays that list again, from the song and the second it was left at. */
  returnToList: () => void;
  /** The last surprise started, which the Library's draw plays for. */
  lastSurprise: ILastSurprise | undefined;
  skip: (direction: 1 | -1) => void;
  seek: (positionMs: number) => void;
  /**
   * Where the playhead is now, read when called: for a press that hands the
   * song somewhere else (Open in Karaoke) and must not redraw at every tick
   * to know it, as subscribing to the clock would make it.
   */
  readPositionMs: () => number;
  setShuffle: (isShuffled: boolean) => void;
  cycleRepeat: () => void;
  /**
   * `LibraryVideoStage`'s own registration hook: hand it the `<video>` it
   * just mounted and get back the cleanup that un-registers it. While
   * registered, `toggle`/`seek`/volume commands reach that element instead of
   * the hidden `Audio()` — see `videoTrackId`.
   */
  registerVideoElement: (element: HTMLVideoElement | null) => () => void;
}

/** The only fields that change continuously during ordinary playback. */
export type ILibraryPlayerClock = Pick<
  ILibraryPlayerContextValue,
  'positionMs' | 'durationMs'
>;

/** Everything a library surface needs without subscribing to the playhead. */
export type ILibraryPlayerSession = Omit<
  ILibraryPlayerContextValue,
  keyof ILibraryPlayerClock
>;
