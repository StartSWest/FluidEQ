/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Keep is for the record a conversation tunes: the first Library song or
 * album among its pins, and for nothing where there is none.
 */
import { albumPinId } from 'common/soundChat/soundPins';
import { soundKeepTarget } from 'renderer/soundChat/soundKeep';

jest.mock('renderer/soundChat/soundSound', () => ({}));
jest.mock('renderer/audio/songSoundSession', () => ({}));
jest.mock('renderer/utils/songSoundApi', () => ({}));

describe('the record a draft is kept for', () => {
  it('is the pinned Library song, by its id', () => {
    expect(
      soundKeepTarget([
        { kind: 'genre', name: 'J-pop' },
        { kind: 'library', name: 'Rolling star — YUI', id: 't7' },
      ]),
    ).toEqual({ kind: 'song', trackId: 't7', name: 'Rolling star — YUI' });
  });

  it("is the pinned album, by the Library's own key", () => {
    const key = 'cant buy my love\u001fyui';
    expect(
      soundKeepTarget([
        { kind: 'album', name: "CAN'T BUY MY LOVE — YUI", id: albumPinId(key) },
      ]),
    ).toEqual({ kind: 'album', key, name: "CAN'T BUY MY LOVE — YUI" });
  });

  it('is nothing for a song with no file, a genre or the output', () => {
    expect(
      soundKeepTarget([
        { kind: 'playing', name: 'Peg — Steely Dan' },
        { kind: 'genre', name: 'J-pop' },
        { kind: 'output', name: 'The output' },
      ]),
    ).toBeUndefined();
  });
});
