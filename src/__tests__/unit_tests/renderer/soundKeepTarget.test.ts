/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Keep is for the record a conversation tunes: the first Library song or
 * album among its pins, and for nothing where there is none.
 */
import { SOUND_CHAT_KEY } from 'common/soundChat/soundChat';
import { albumPinId, withPins } from 'common/soundChat/soundPins';
import type { IStudioChat } from 'common/studioChat';
import { soundChatRecord, soundKeepTarget } from 'renderer/soundChat/soundKeep';

jest.mock('renderer/soundChat/soundSound', () => ({}));
jest.mock('renderer/audio/songSoundSession', () => ({}));
jest.mock('renderer/utils/songSoundApi', () => ({}));

describe('the record a draft is kept for', () => {
  it('is the pinned Library song, by its id', () => {
    expect(
      soundKeepTarget([
        { kind: 'genre', name: 'J-pop' },
        { kind: 'library', name: 'Rolling star - YUI', id: 't7' },
      ]),
    ).toEqual({ kind: 'song', trackId: 't7', name: 'Rolling star - YUI' });
  });

  it("is the pinned album, by the Library's own key", () => {
    const key = 'cant buy my love\u001fyui';
    expect(
      soundKeepTarget([
        { kind: 'album', name: "CAN'T BUY MY LOVE - YUI", id: albumPinId(key) },
      ]),
    ).toEqual({ kind: 'album', key, name: "CAN'T BUY MY LOVE - YUI" });
  });

  it('is nothing for a song with no file, a genre or the output', () => {
    expect(
      soundKeepTarget([
        { kind: 'playing', name: 'Peg - Steely Dan' },
        { kind: 'genre', name: 'J-pop' },
        { kind: 'output', name: 'The output' },
      ]),
    ).toBeUndefined();
  });
});

describe('the record a draft is made for', () => {
  const mine = { kind: 'album' as const, name: 'Aja', id: albumPinId('aja') };
  const next = { kind: 'album' as const, name: 'Gaucho', id: albumPinId('g') };
  const chat = (over: Partial<IStudioChat> = {}): IStudioChat => ({
    projectId: SOUND_CHAT_KEY,
    busy: true,
    entries: [
      { kind: 'me', id: 'a', text: withPins([mine], 'tune this album') },
      { kind: 'claude', id: 'b', text: '', steps: [], state: 'done' },
      { kind: 'me', id: 'c', text: withPins([next], 'now this one') },
      { kind: 'claude', id: 'd', text: '', steps: [], state: 'working' },
    ],
    ...over,
  });

  it('is the one of the message being answered', () => {
    expect(soundChatRecord(chat())).toEqual({
      kind: 'album',
      key: 'g',
      name: 'Gaucho',
    });
  });

  it('is left to the box with no reply running, or in another chat', () => {
    expect(soundChatRecord(chat({ busy: false }))).toBeUndefined();
    expect(soundChatRecord(chat({ projectId: 'a-scene' }))).toBeUndefined();
    expect(soundChatRecord(undefined)).toBeUndefined();
  });
});
