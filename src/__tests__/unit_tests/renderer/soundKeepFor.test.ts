/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The record a draft is kept for goes with that draft (Ivan, 2026-12-10:
 * "save to song needs to really save it"): Smart EQ's is for the record its
 * run measured, whatever the chat has pinned, and never outlives its draft.
 */
import { keepForOf } from 'renderer/soundChat/soundKeepFor';
import {
  dismissSoundPartOff,
  keepSoundPlaying,
  noteSoundSaved,
  readSoundChat,
  setSoundKeepFor,
} from 'renderer/soundChat/soundChatStore';
import type { TSoundKept } from 'common/soundChat/soundChat';

const draft = { kind: 'draft' } as unknown as TSoundKept;

beforeEach(() => {
  keepSoundPlaying(undefined);
});

it('is the song or the album the run measured', () => {
  expect(
    keepForOf({ reference: { kind: 'song', id: 't7' }, name: 'Rolling star' }),
  ).toEqual({ kind: 'song', trackId: 't7', name: 'Rolling star' });
  expect(
    keepForOf({ reference: { kind: 'album', key: 'k' }, name: 'From Me' }),
  ).toEqual({ kind: 'album', key: 'k', name: 'From Me' });
});

it('stays while its draft is the draft, and goes when it goes', () => {
  keepSoundPlaying(draft);
  const song = { kind: 'song', trackId: 't7', name: 'Rolling star' } as const;
  setSoundKeepFor(song);
  // Before pressed over a draft changed by hand puts the draft on again.
  keepSoundPlaying(draft);
  expect(readSoundChat().keepFor).toEqual(song);
  // Kept, or brought back: the next draft is not this song's.
  keepSoundPlaying(undefined);
  expect(readSoundChat().keepFor).toBeUndefined();
  keepSoundPlaying(draft);
  expect(readSoundChat().keepFor).toBeUndefined();
});

it('offers the switch it waits on until the offer is answered', () => {
  const song = { kind: 'song', trackId: 't7', name: 'Rolling star' } as const;
  noteSoundSaved('Rolling star', song, 'songs');
  expect(readSoundChat()).toMatchObject({
    savedFor: song,
    savedPartOff: 'songs',
  });
  dismissSoundPartOff();
  expect(readSoundChat().savedPartOff).toBeUndefined();
  // What was kept is still said.
  expect(readSoundChat().savedAs).toBe('Rolling star');
});
