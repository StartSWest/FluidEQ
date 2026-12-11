/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ISmartSubject } from './smartEqStore';

/** The record a conversation tunes: the first Library song or album pinned. */
export type TSoundKeepFor =
  | { kind: 'song'; trackId: string; name: string }
  | { kind: 'album'; key: string; name: string };

/** The record a Smart EQ run is for, as Keep takes it. */
export const keepForOf = ({ reference, name }: ISmartSubject): TSoundKeepFor =>
  reference.kind === 'album'
    ? { kind: 'album', key: reference.key, name }
    : { kind: 'song', trackId: reference.id, name };

/** The most of an album's songs a press here queues. */
const ALBUM_SONGS = 500;

/** The Library songs of the record a draft was kept for, in its order. */
export const songsOfKept = async (
  record: TSoundKeepFor,
): Promise<readonly string[]> =>
  record.kind === 'song'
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
