/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ILibraryTrack } from '../../common/library/types';
import type {
  TLibraryNaturalOrder,
  TLibraryRequest,
} from '../../common/library/query';
import {
  isSongSetId,
  type ISoundSongScope,
  type ISoundSongSet,
} from '../../common/soundChat/soundSongSet';
import {
  karaokeSongIdOf,
  songOfPin,
} from '../../common/soundChat/soundPlaying';
import type { IKaraokeSongFile } from '../karaokeSongFile';
import type { ISoundAlbum } from './soundAlbumTool';
import type { ISoundTrack } from './soundTools';

/**
 * The Library as the sound chat's tools and Smart EQ read it: songs found
 * by words, one song by its id, an album's songs in its running order - and
 * a Karaoke song by its pin's id, the Karaoke's files being the member's
 * music too. Each carries its file for the measuring player and never hands
 * it on.
 */

/** A Karaoke song's file, from the Karaoke's own list (`karaokeSongFile.ts`). */
export type TKaraokeSongFiles = (
  songId: string,
) => Promise<IKaraokeSongFile | undefined>;

/** What the Library offers: its questions, answered. */
export interface ISoundLibrary {
  answer(request: TLibraryRequest): unknown;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const trackOf = (track: ILibraryTrack): ISoundTrack => ({
  id: track.id,
  file: track.path,
  title: track.title,
  ...(track.artist ? { artist: track.artist } : {}),
  ...(track.album ? { album: track.album } : {}),
  ...(track.genre ? { genre: track.genre } : {}),
  ...(track.year ? { year: track.year } : {}),
  ...(track.durationMs ? { seconds: Math.round(track.durationMs / 1000) } : {}),
  ...(track.normalization
    ? {
        integratedLufs: track.normalization.integratedLufs,
        truePeakDbtp: track.normalization.truePeakDbtp,
      }
    : {}),
});

const isSong = (track: ILibraryTrack) =>
  track.kind === 'audio' && track.isPlayable;

const songsOf = (page: unknown): ILibraryTrack[] => {
  const items = isRecord(page) && Array.isArray(page.items) ? page.items : [];
  return items
    .map((item: unknown) =>
      isRecord(item) && item.kind === 'track'
        ? (item.track as ILibraryTrack)
        : undefined,
    )
    .filter(
      (track): track is ILibraryTrack => track !== undefined && isSong(track),
    );
};

/** The order a set's songs are measured in: its own, as its page lists it. */
const naturalOf = (scope: ISoundSongScope): TLibraryNaturalOrder => {
  if (scope.ids) {
    return 'ids';
  }
  return scope.genre ? 'album' : 'path';
};

const createSoundLibrary = (
  library: () => ISoundLibrary | undefined,
  karaokeFiles: TKaraokeSongFiles,
  /** A set of songs by its id (`soundSongSets.ts`). */
  songSet: (id: string) => ISoundSongSet | undefined = () => undefined,
) => ({
  find: (query: string): ISoundTrack[] =>
    songsOf(
      library()?.answer({
        type: 'page',
        query: {
          shelf: 'tracks',
          scope: {},
          search: query,
          direction: 'asc',
        },
        offset: 0,
        limit: 25,
      }),
    ).map(trackOf),
  // An album's own songs, in its running order. A page of them is all
  // that is read: the songs that stand for it are chosen from these.
  // A set of songs - a folder, a playlist, a genre, a selection - by its
  // id, is measured as an album is, named as the member named it.
  album: (id: string): ISoundAlbum | undefined => {
    const set = isSongSetId(id) ? songSet(id) : undefined;
    if (isSongSetId(id) && !set) {
      return undefined;
    }
    const songs = songsOf(
      library()?.answer({
        type: 'page',
        query: {
          shelf: 'tracks',
          scope: set ? { ...set.scope, kind: 'audio' } : { album: id },
          direction: 'asc',
          natural: set ? naturalOf(set.scope) : 'album',
        },
        offset: 0,
        limit: 200,
      }),
    );
    if (set) {
      return songs.length > 0
        ? { title: set.name, tracks: songs.map(trackOf) }
        : undefined;
    }
    const [first] = songs;
    if (!first) {
      return undefined;
    }
    const artist = first.albumArtist ?? first.artist;
    return {
      title: first.album ?? first.title,
      ...(artist ? { artist } : {}),
      tracks: songs.map(trackOf),
    };
  },
  track: (id: string): ISoundTrack | undefined => {
    const found = library()?.answer({ type: 'tracks', ids: [id] });
    const track = Array.isArray(found)
      ? (found[0] as ILibraryTrack | undefined)
      : undefined;
    return track && isSong(track) ? trackOf(track) : undefined;
  },
  /** A `@karaoke` pin's song, by the pin's id, named as the pin names it. */
  karaoke: async (id: string): Promise<ISoundTrack | undefined> => {
    const song = songOfPin({ kind: 'karaoke', name: '', id });
    const songId = song ? karaokeSongIdOf(song.key) : undefined;
    const found =
      song && songId !== undefined ? await karaokeFiles(songId) : undefined;
    return song && found
      ? {
          id,
          file: found.file,
          title: song.title,
          ...(song.artist ? { artist: song.artist } : {}),
        }
      : undefined;
  },
});

export type TSoundLibrary = ReturnType<typeof createSoundLibrary>;

export default createSoundLibrary;
