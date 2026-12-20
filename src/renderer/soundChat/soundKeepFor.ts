/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ISongIdentity } from '../../common/songIdentity';
import type { ISmartSubject } from './smartEqStore';

/**
 * The record a conversation tunes: the first song or album pinned - a
 * Library song or album, or a song the Karaoke or another program played,
 * known by the song Auto EQ keys its sound under (`songOfPin`).
 */
export type TSoundKeepFor =
  | { kind: 'song'; trackId: string; name: string }
  /** A set of songs - a folder, a playlist, a selection - by its id. */
  | { kind: 'songs'; setId: string; name: string }
  | { kind: 'album'; key: string; name: string }
  | { kind: 'played'; identity: ISongIdentity; name: string };

/** The record a Smart EQ run is for, as Keep takes it. */
export const keepForOf = ({ reference, name }: ISmartSubject): TSoundKeepFor =>
  reference.kind === 'album'
    ? { kind: 'album', key: reference.key, name }
    : { kind: 'song', trackId: reference.id, name };

/** The most of an album's songs a press here queues. */
const ALBUM_SONGS = 500;
/** The most of a set's songs played, or given its sound: a whole folder. */
const SET_SONGS = 5000;

/**
 * The Library songs of the record a draft was kept for, in its order; none
 * for a song another player played, which only that player can play.
 */
export const songsOfKept = async (
  record: TSoundKeepFor,
): Promise<readonly string[]> => {
  if (record.kind === 'played') {
    return [];
  }
  if (record.kind === 'songs') {
    const set = await window.electron.ipcRenderer.soundSetRead?.(record.setId);
    return set
      ? window.electron.ipcRenderer.queryLibrary({
          type: 'ids',
          query: {
            shelf: 'tracks',
            // Songs alone: a folder's videos have no sound of their own.
            scope: { ...set.scope, kind: 'audio' },
            direction: 'asc',
            ...(set.scope.ids ? { natural: 'ids' as const } : {}),
          },
          offset: 0,
          limit: SET_SONGS,
        })
      : [];
  }
  return record.kind === 'song'
    ? [record.trackId]
    : window.electron.ipcRenderer.queryLibrary({
        type: 'ids',
        query: {
          shelf: 'tracks',
          scope: { album: record.key },
          direction: 'asc',
        },
        offset: 0,
        limit: ALBUM_SONGS,
      });
};
