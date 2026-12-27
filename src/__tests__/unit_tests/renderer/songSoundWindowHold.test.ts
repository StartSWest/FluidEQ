/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The window's page is kept while a song's own sound is on, driven through
 * the real rules of a song's session (`common/songSoundRecorder.ts`): held
 * from the song that has one to its hand-back, not while anything at all is
 * kept, and main told a song is decided about only once the page holds
 * itself for it.
 */

import { WINDOW_HOLD_CHANNEL } from '../../../common/windowHold';
import {
  getInitialSongSoundState,
  reduceSongSound,
  type ISongSoundState,
  type TSongSoundEvent,
} from '../../../common/songSoundRecorder';
import type { ISongSound } from '../../../common/songSound';
import { buildSongIdentity } from '../../../common/songIdentity';
import {
  isSongSoundAtWork,
  parseConsideredSong,
  parseSongSoundParts,
  SONG_SOUND_CONSIDERED_CHANNEL,
} from '../../../common/songSoundWindow';
import { followSongSound } from '../../../renderer/audio/songSoundWindowHold';
import {
  announceWindowHolds,
  resetWindowHolds,
} from '../../../renderer/shell/useWindowHold';

const identityOf = (title: string) => {
  const identity = buildSongIdentity('system', 'Player', title, 'Somebody');
  if (!identity) {
    throw new Error('no song');
  }
  return identity;
};
const KEPT = identityOf('Kept');
const PLAIN = identityOf('Plain');
const soundOf = (bass: number): ISongSound => ({
  presetId: 'none',
  filters: {},
  tone: { bass, mid: 0, treble: 0, tilt: 0 },
});
const OWN = soundOf(0);
const THEIRS = soundOf(5);

const sendMessage = jest.fn();
let state: ISongSoundState;
let at = 0;
const feed = (event: TSongSoundEvent, lookups = 0) => {
  at += 60_000;
  [state] = reduceSongSound(state, event, at);
  followSongSound(state, lookups);
};
const microtasks = async () => {
  await Promise.resolve();
  await Promise.resolve();
};
const told = () =>
  sendMessage.mock.calls.map(([channel, [first]]) => [channel, first]);

beforeEach(async () => {
  resetWindowHolds();
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: { ipcRenderer: { sendMessage } },
  });
  state = getInitialSongSoundState({ songs: true, albums: true });
  announceWindowHolds();
  await microtasks();
  feed({ kind: 'deviceChanged', deviceId: 'speakers' });
  feed({ kind: 'soundChanged', sound: OWN });
  feed({ kind: 'outputLanded', deviceId: 'speakers', isPlayback: true });
  await microtasks();
  sendMessage.mockClear();
});

it('is held from a song’s own sound going on to the listener’s own back', async () => {
  feed({ kind: 'nowPlaying', identity: KEPT, isPlaying: true }, 1);
  await microtasks();
  expect(told()).toEqual([[WINDOW_HOLD_CHANNEL, ['songs']]]);
  sendMessage.mockClear();

  feed({ kind: 'matched', identity: KEPT, song: THEIRS });
  // Held already, and only then said to be decided about.
  expect(isSongSoundAtWork(state)).toBe(true);
  await microtasks();
  expect(told()).toEqual([[SONG_SOUND_CONSIDERED_CHANNEL, KEPT.key]]);
  sendMessage.mockClear();
  const { pending } = state;
  if (pending) {
    feed({ kind: 'applied', asked: pending, landed: THEIRS });
  }
  feed({ kind: 'soundChanged', sound: THEIRS });
  await microtasks();
  expect(told()).toEqual([]);

  // The next song has none: the listener's own goes back, and then nothing.
  feed({ kind: 'nowPlaying', identity: PLAIN, isPlaying: true }, 1);
  feed({ kind: 'matched', identity: PLAIN });
  const back = state.pending;
  if (back) {
    feed({ kind: 'applied', asked: back, landed: OWN });
  }
  feed({ kind: 'soundChanged', sound: OWN });
  await microtasks();
  expect(isSongSoundAtWork(state)).toBe(false);
  // Decided about while the listener's own is still going back: the hold is
  // the page's until it has.
  expect(told()).toEqual([
    [SONG_SOUND_CONSIDERED_CHANNEL, PLAIN.key],
    [WINDOW_HOLD_CHANNEL, []],
  ]);
});

it('is not held by a song with no sound of its own', async () => {
  feed({ kind: 'nowPlaying', identity: PLAIN, isPlaying: true });
  feed({ kind: 'matched', identity: PLAIN });
  await microtasks();
  expect(isSongSoundAtWork(state)).toBe(false);
  expect(told()).toEqual([[SONG_SOUND_CONSIDERED_CHANNEL, PLAIN.key]]);
  // Paused and started again, it is one main may have asked about again.
  feed({ kind: 'nowPlaying', identity: PLAIN, isPlaying: false });
  feed({ kind: 'nowPlaying', identity: PLAIN, isPlaying: true });
  await microtasks();
  expect(told()).toHaveLength(2);
});

it('is at work with a change to a song’s sound not saved yet, or one lent on another output', () => {
  const idle = getInitialSongSoundState({ songs: true, albums: true });
  expect(isSongSoundAtWork(idle)).toBe(false);
  expect(isSongSoundAtWork({ ...idle, working: {}, parked: {} })).toBe(false);
  expect(
    isSongSoundAtWork({
      ...idle,
      working: { [KEPT.key]: { over: OWN, sound: THEIRS } },
    }),
  ).toBe(true);
  expect(
    isSongSoundAtWork({ ...idle, parked: { headset: { handBack: OWN } } }),
  ).toBe(true);
  expect(isSongSoundAtWork({ ...idle, owed: { sound: OWN } })).toBe(true);
});

it('reads from the window two switches and a key, and nothing else', () => {
  expect(parseSongSoundParts({ songs: true, albums: false, more: 1 })).toEqual({
    songs: true,
    albums: false,
  });
  [undefined, null, [], { songs: true }, { songs: 1, albums: true }].forEach(
    (raw) => expect(parseSongSoundParts(raw)).toBeUndefined(),
  );
  expect(parseConsideredSong('system:a:b:c')).toBe('system:a:b:c');
  ['', 4, undefined, 'x'.repeat(5000)].forEach((raw) =>
    expect(parseConsideredSong(raw)).toBeUndefined(),
  );
});
