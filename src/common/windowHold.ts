/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What the window is doing that only the window can do, and so keeps its page
 * loaded while it is put away (`main/windowUnload.ts`). The page says which of
 * these it holds every time the set changes; with none, and nothing main
 * holds it for either, a window minimised or in the tray lets its page go and
 * has it again when it is opened.
 *
 * EVERYTHING THAT GOES ON BY ITSELF IN THE WINDOW IS HERE, each for as long as
 * it is in use, and whoever adds another adds it here. A piece of work that
 * is missing does not fail in any test of its own: it stops, with nobody
 * looking, the first time the window is put away. What only answers a hand on
 * the window (a preset picked, an engine switched) is not here: with no page
 * there is no hand.
 *
 * - `player`: Online media or Karaoke playing: the sound comes from this
 *   page. Paused, each keeps its own place and is back at it with the page;
 *   and whether one that plays keeps the page is its listener's choice
 *   (`outOfSight.ts`).
 * - `library`: the Library playing or going from one song to the next,
 *   wherever something is left to decide about it: its start, its end, the
 *   fade. In between it plays on without this page (`libraryPlaysOn.ts`).
 * - `games`: a game's sound being put on, or the music's put back, until its
 *   card is sent. Waiting for a game is main's (`main/ipc/games.ts`).
 * - `maker`: the Karaoke Maker's models at work.
 * - `listening`: the page hears the output as work and not to draw it: the
 *   desk lights, Auto normalize under Equalizer APO, what Share Audio sends,
 *   the Studio hearing a song for its AI.
 * - `lamps`: the desk lights on, which go on in silence with no sound to hear.
 * - `smart-eq`: Smart EQ running, a song at a time.
 * - `songs`: a song's or an album's own sound on, going on or being given
 *   back. Waiting for a song that has one is main's
 *   (`main/ipc/songSoundWake.ts`).
 * - `share-audio`: a linked computer's song heard here, or the links being
 *   made. A link that is only there is main's (`main/remoteAudioStandIn.ts`).
 * - `chat`: a chat of the Studio or of Tune with AI answering, or waiting on
 *   its member.
 * - `busy`: put away in the middle of something of the listener's that only
 *   the page holds: a question or a dialog open, a reply half written, a
 *   search being typed (`renderer/shell/windowBusy.ts`). Not work that goes
 *   on by itself, and here all the same: it is somebody's text, and a page
 *   let go would come back without it. Said as the window is put away and
 *   let go of when it is back.
 *
 * Only what the page decides is the page's to say. What main knows first it
 * holds for itself (`TMainWindowHold`): a page that said "nothing" before
 * that had reached it would be let go a moment too early.
 */
export const WINDOW_HOLD_CHANNEL = 'window-holds';

/**
 * Main to the page, with the number of the asking: say your holds again, now
 * that you have done what was just asked of you. The page's words carry the
 * last number it has answered beside its holds, so main never takes one said
 * before for the answer (`main/windowUnload.ts`).
 */
export const WINDOW_HOLD_ASK_CHANNEL = 'window-holds-ask';

export const WINDOW_HOLDS = [
  'player',
  'library',
  'games',
  'maker',
  'listening',
  'lamps',
  'smart-eq',
  'songs',
  'share-audio',
  'chat',
  'busy',
] as const;

export type TWindowHold = (typeof WINDOW_HOLDS)[number];

const isWindowHold = (value: unknown): value is TWindowHold =>
  WINDOW_HOLDS.includes(value as TWindowHold);

/** The page's holds, each once; anything else is not a report. */
export const parseWindowHolds = (raw: unknown): TWindowHold[] | undefined =>
  Array.isArray(raw) && raw.every(isWindowHold) ? [...new Set(raw)] : undefined;
