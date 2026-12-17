/**
 * @jest-environment node
 */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A folder, a playlist or a selection tuned as one (Ivan, 2026-12-17: "dude
 * tune with AI still not apearning"): kept by main under a short id that
 * outlives a restart, and measured as an album is, named as the member
 * named it.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  soundChatKeyOf,
  soundRecordOfKey,
  soundRecordOfPin,
} from '../../../common/soundChat/soundChatKeys';
import {
  isSongSetId,
  readSongSet,
} from '../../../common/soundChat/soundSongSet';
import createSoundLibrary from '../../../main/soundChat/soundLibrary';
import { createSoundSongSets } from '../../../main/soundChat/soundSongSets';

const folderSet = { name: 'Baladas', scope: { folder: 'D:/Music/Baladas' } };

describe('a set of songs', () => {
  it('is one scope with a name, and nothing else', () => {
    expect(readSongSet(folderSet)).toEqual(folderSet);
    expect(
      readSongSet({ name: 'x', scope: { folder: 'a', genre: 'b' } }),
    ).toBeUndefined();
    expect(readSongSet({ name: ' ', scope: { folder: 'a' } })).toBeUndefined();
    expect(readSongSet({ name: 'x', scope: { ids: [] } })).toBeUndefined();
  });

  it('is kept under the same short id, and found again after a restart', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-sets-'));
    const id = createSoundSongSets(dir).put(folderSet);
    expect(id && isSongSetId(id)).toBe(true);
    expect(createSoundSongSets(dir).put(folderSet)).toBe(id);
    expect(createSoundSongSets(dir).read(id)).toEqual(folderSet);
    // Control: what is not a set is not kept.
    expect(createSoundSongSets(dir).put({ name: 'x' })).toBeUndefined();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('is a record of its own, tuned in its own chat', () => {
    const pin = { kind: 'songs' as const, name: 'Baladas', id: 'set-abc123' };
    const key = soundChatKeyOf(soundRecordOfPin(pin));
    expect(soundRecordOfKey(key)).toEqual({ kind: 'songs', id: 'set-abc123' });
    expect(key).not.toBe(soundChatKeyOf());
  });

  it('is measured as an album: its own songs, under its own name', () => {
    const asked: unknown[] = [];
    const songs = createSoundLibrary(
      () => ({
        answer: (request) => {
          asked.push(request);
          return {
            items: ['a', 'b'].map((id) => ({
              kind: 'track',
              track: {
                id,
                kind: 'audio',
                isPlayable: true,
                path: id,
                title: id,
              },
            })),
          };
        },
      }),
      async () => undefined,
      (id) => (id === 'set-abc123' ? folderSet : undefined),
    );
    expect(songs.album('set-abc123')).toMatchObject({
      title: 'Baladas',
      tracks: [{ id: 'a' }, { id: 'b' }],
    });
    expect(asked[0]).toMatchObject({
      query: { scope: { folder: 'D:/Music/Baladas', kind: 'audio' } },
    });
    // Control: a set main does not know measures nothing.
    expect(songs.album('set-zzzz99')).toBeUndefined();
  });
});
