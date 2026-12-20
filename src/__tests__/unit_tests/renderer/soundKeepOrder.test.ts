/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Keeping a draft for an album: the member's own sound is back before the
 * album has its preset. Given the preset first, the song playing borrowed
 * the draft as the member's sound and then lost the preset to the real one
 * landing over it (Ivan, 2026-12-11: "no album song is set and no preset on
 * top").
 */
import { SOUND_DRAFT_ID, type ISoundProfile } from 'common/soundChat/soundChat';
import { songsOfKept } from 'renderer/soundChat/soundKeepFor';
import { keepSoundDraftFor } from 'renderer/soundChat/soundKeep';

const mockCalls: string[] = [];
const mockStep =
  <T>(name: string, answer?: T) =>
  () => {
    mockCalls.push(name);
    return Promise.resolve(answer);
  };

jest.mock('renderer/soundChat/soundSound', () => ({
  playSoundBefore: () => mockStep('their own sound back')(),
}));
jest.mock('renderer/dsp/recordPresets', () => ({
  putRecordPreset: () =>
    mockStep('the preset kept', {
      preset: { id: 'user-chain:rec-a-1', name: 'From Me' },
    })(),
}));
jest.mock('renderer/dsp/userDspPresets', () => ({
  removeUserDspPreset: () => mockStep('the draft gone')(),
}));
/** The rack playing: the draft, unless a case says another record's. */
let mockPlaying = SOUND_DRAFT_ID;
jest.mock('renderer/dsp/store', () => ({
  readDspSettings: () => ({ presetId: mockPlaying }),
}));
jest.mock('renderer/audio/songSoundSession', () => ({
  readSongSoundParts: () => ({ songs: true, albums: true }),
  songSoundPicked: () => mockStep('the playing song asked again')(),
}));
jest.mock('renderer/utils/songSoundApi', () => ({
  setAlbumSound: () => mockStep('given to the album')(),
}));

const queryLibrary = jest.fn(() => Promise.resolve(['t1', 't2']));
beforeEach(() => {
  mockCalls.length = 0;
  mockPlaying = SOUND_DRAFT_ID;
  window.electron = {
    ipcRenderer: { queryLibrary },
  } as unknown as typeof window.electron;
});

const album = { kind: 'album', key: 'from me\u001fyui', name: 'From Me' };

it('puts their own sound back before the album has its preset', async () => {
  const kept = await keepSoundDraftFor(
    { ...album, kind: 'album' },
    { settings: {} } as unknown as ISoundProfile,
    {} as never,
    {} as never,
  );
  expect(mockCalls).toEqual([
    'the preset kept',
    'their own sound back',
    'given to the album',
    'the draft gone',
    'the playing song asked again',
  ]);
  expect(kept.keptFor).toEqual(album);
});

it("leaves another record's own sound playing when the draft was not", async () => {
  // Kept from the line over the chat while another album plays its own
  // sound (Ivan, 2026-12-19): putting the member's sound back there would
  // take that album's away. The case above is its control.
  mockPlaying = 'user-chain:abbey-road';
  await keepSoundDraftFor(
    { ...album, kind: 'album' },
    { settings: {} } as unknown as ISoundProfile,
    {} as never,
    {} as never,
  );
  expect(mockCalls).toEqual([
    'the preset kept',
    'given to the album',
    'the draft gone',
    'the playing song asked again',
  ]);
});

it('finds the songs of what it was kept for, to play them', async () => {
  expect(await songsOfKept({ ...album, kind: 'album' })).toEqual(['t1', 't2']);
  expect(
    await songsOfKept({ kind: 'song', trackId: 't9', name: 'Peg' }),
  ).toEqual(['t9']);
});
