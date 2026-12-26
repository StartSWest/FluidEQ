/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import fs from 'fs';
import path from 'path';
import BUILT from './built';
import type { ILibraryTrack } from '../../src/common/library/types';
import { createLibraryQueries } from '../../src/main/library/libraryQuery';
import parseLibraryRequest from '../../src/main/library/libraryRequestGuard';
import {
  openLibraryStore,
  type IOpenedLibraryStore,
} from '../../src/main/library/libraryStoreOpen';

/**
 * A large library nobody owns, in main's own store: the shelves, the lists
 * and the search the window draws are answered by the code that answers them
 * in the app.
 */

/** The size of a real one: 14,000 songs of 1,010 albums, 340 artists. */
const SONGS = 14_000;
const SONGS_PER_ALBUM = 14;
const ARTISTS = 340;

const FIRST = 'Amber Blue Cold Deep East Faded Glass Hollow Iron Jade'.split(
  ' ',
);
const SECOND = 'Harbour Lantern Meadow Engine River Signal Winter Garden'.split(
  ' ',
);
const THIRD = 'Road Song Letters Parade Weather Theory Hours'.split(' ');
const GENRES = ['Rock', 'Jazz', 'Electronic', 'Latin', 'Soul', 'Classical'];

const ROOT = 'D:\\Music';
const ROOT_ID = 'window-cost-root';

const name = (at: number) =>
  [
    FIRST[at % FIRST.length],
    SECOND[Math.floor(at / 3) % SECOND.length],
    THIRD[Math.floor(at / 7) % THIRD.length],
    at,
  ].join(' ');

/** The art's id as the store keeps one: hex, and one per album. */
const artOf = (album: number) =>
  (album + 0x100000).toString(16).padStart(8, '0');

const inventSongs = (): ILibraryTrack[] =>
  Array.from({ length: SONGS }, (_, at): ILibraryTrack => {
    const albumAt = Math.floor(at / SONGS_PER_ALBUM);
    const artist = `Artist ${name(albumAt % ARTISTS)}`;
    const album = `Album ${name(albumAt)}`;
    const title = `Song ${name(at)}`;
    const trackNo = (at % SONGS_PER_ALBUM) + 1;
    return {
      id: at.toString(16).padStart(16, '0'),
      rootId: ROOT_ID,
      path: `${ROOT}\\${artist}\\${album}\\${trackNo} ${title}.flac`,
      kind: 'audio',
      isPlayable: true,
      title,
      artist,
      albumArtist: artist,
      album,
      trackNo,
      discNo: 1,
      year: 1970 + (albumAt % 56),
      genre: GENRES[albumAt % GENRES.length],
      durationMs: 150_000 + ((at * 7919) % 200_000),
      bitrate: 900_000,
      sampleRate: 44_100,
      channels: 2,
      codec: 'FLAC',
      artId: artOf(albumAt),
      artworkChecked: true,
      sizeBytes: 30_000_000,
      mtimeMs: 1_700_000_000_000 + at * 1000,
      addedAt: 1_700_000_000_000 + at * 1000,
    };
  });

export interface ILibrary {
  answer(question: string, body: unknown): unknown;
  close(): void;
}

/** Written once and kept between runs: the songs never change. */
const openStore = (): IOpenedLibraryStore => {
  const folder = path.join(BUILT, `library-of-${SONGS}`);
  const isNew = !fs.existsSync(folder);
  const opened = openLibraryStore(folder);
  if (isNew) {
    opened.store.addRoots([
      {
        id: ROOT_ID,
        path: ROOT,
        addedAt: 1,
        trackCount: SONGS,
        karaokeSkipped: 0,
      },
    ]);
    opened.store.upsertTracks(inventSongs(), 0);
  }
  return opened;
};

export const openLibrary = (): ILibrary => {
  const { store } = openStore();
  const queries = createLibraryQueries(store);
  return {
    answer: (question, body) => {
      if (question === 'summary') {
        return {
          version: store.version(),
          roots: store.roots(),
          trackCount: store.trackCount(),
          videoCount: store.videoCount(),
          wasReset: false,
        };
      }
      const request = parseLibraryRequest(body);
      if (question !== 'query' || request === undefined) {
        throw new Error(`Not a question for the Library: ${question}`);
      }
      return queries.answer(request) ?? null;
    },
    close: () => store.close(),
  };
};
