/*
Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later

@jest-environment node
*/

/**
 * A Karaoke song's file, found from the song's id through the Karaoke's own
 * saved list: what Tune with AI measures, and what a song's own preset is
 * written beside.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { karaokeFileBaseName } from 'common/karaoke/fileTypes';
import { karaokeSongKey } from 'common/karaoke/songTranslations';
import findKaraokeSongFile from 'main/karaokeSongFile';
import { KARAOKE_SESSION_FILENAME } from 'main/karaokeSession';

jest.mock('electron-log', () => ({ warn: jest.fn(), error: jest.fn() }));

/** The id the Karaoke gives a song: its file's name, size and time. */
const songIdOf = (file: string): string => {
  const stats = fs.statSync(file);
  return karaokeSongKey(
    karaokeFileBaseName(path.basename(file)),
    stats.size,
    stats.mtimeMs,
  );
};

const setUp = (listed: readonly string[]) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'feq-karaoke-'));
  const data = path.join(root, 'data');
  fs.mkdirSync(data);
  fs.writeFileSync(
    path.join(data, KARAOKE_SESSION_FILENAME),
    JSON.stringify({
      version: 1,
      files: listed.map((one) => ({
        localPath: path.join(root, one),
        relativePath: one,
      })),
      playlistOrder: [],
      playheadMs: 0,
    }),
  );
  const write = (name: string, bytes: string) => {
    const file = path.join(root, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, bytes);
    return file;
  };
  return { root, data, write };
};

describe('a Karaoke song’s file', () => {
  it('is the file of the Karaoke’s list that the song’s id names', async () => {
    const { data, write } = setUp([
      'Coulton/Furry Old Lobster.mp3',
      'Coulton/Furry Old Lobster.txt',
      'Coulton/Code Monkey.mp3',
    ]);
    const lobster = write('Coulton/Furry Old Lobster.mp3', 'lobster');
    write('Coulton/Code Monkey.mp3', 'monkey!');
    expect(await findKaraokeSongFile(data, songIdOf(lobster))).toEqual({
      file: lobster,
      title: 'Furry Old Lobster',
    });
  });

  it('is nothing for a file the Karaoke does not list, or one that changed', async () => {
    const { data, write } = setUp(['Coulton/Code Monkey.mp3']);
    const lobster = write('Coulton/Furry Old Lobster.mp3', 'lobster');
    const monkey = write('Coulton/Code Monkey.mp3', 'monkey!');
    // Not in the list: never answered, whatever the window asks.
    expect(await findKaraokeSongFile(data, songIdOf(lobster))).toBeUndefined();
    // Listed, but another size than the song's: not that song.
    const id = songIdOf(monkey);
    fs.writeFileSync(monkey, 'a longer monkey');
    expect(await findKaraokeSongFile(data, id)).toBeUndefined();
  });

  it('is never a file of the list that is not audio', async () => {
    // The song's lyrics: the same name, the same size, listed beside it.
    const { data, write } = setUp(['Coulton/Furry Old Lobster.txt']);
    const lobster = write('Coulton/Furry Old Lobster.mp3', 'lobster');
    write('Coulton/Furry Old Lobster.txt', 'lyrics!');
    expect(await findKaraokeSongFile(data, songIdOf(lobster))).toBeUndefined();
  });

  it('is nothing without a saved session, or for what is not a song’s id', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'feq-karaoke-'));
    expect(
      await findKaraokeSongFile(root, 'furry old lobster-7-1'),
    ).toBeUndefined();
    const { data } = setUp(['a.mp3']);
    expect(await findKaraokeSongFile(data, 'not an id')).toBeUndefined();
  });
});
