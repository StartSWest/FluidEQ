/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * "Name albums by their folder" over many folders at once — a big folder or
 * the whole Library: what the window asks main, and what main answers.
 *
 * Read from the Library's index a page at a time, never from the files and
 * never the whole Library at once (Ivan, 2026-09-23: "we cannot load all in
 * the RAM"). Each folder of songs is one album to name.
 */

import {
  albumFolderOf,
  type IFolderAlbumName,
  isVariousArtists,
  readAlbumFolderName,
  type TAlbumFolderLevel,
} from './folderNames';
import { isPlaceholderName } from './tagFix';

/**
 * Which folders the page lists: those whose songs name no album (or only a
 * placeholder), those naming another album than the folder does, or both.
 */
export type TAlbumNamesScope = 'missing' | 'other' | 'all';

export const ALBUM_NAMES_SCOPES: readonly TAlbumNamesScope[] = [
  'missing',
  'other',
  'all',
];

/** Folders in one page of the list. */
export const ALBUM_NAMES_PAGE = 50;

export interface IAlbumNamesQuery {
  /** The folder the list is under (forward slashes); absent for the whole
   * Library. */
  beneath?: string;
  scope: TAlbumNamesScope;
  level: TAlbumFolderLevel;
  offset: number;
}

export interface IAlbumNamesRow {
  /** The folder the songs sit in: the row's identity. */
  folder: string;
  /** The folders above the album's, from its root down: "MUSIC › [Trova]". */
  path: string;
  name: IFolderAlbumName;
  /** The album the songs name today, the most common; '' for none. */
  now: string;
  /** How many different albums the songs name today. */
  nowCount: number;
  songs: number;
}

export interface IAlbumNamesCounts {
  missing: number;
  other: number;
  /** Folders whose songs already carry the folder's album. */
  same: number;
}

export interface IAlbumNamesPage {
  counts: IAlbumNamesCounts;
  /** Songs in the scope's folders. */
  songs: number;
  /** Folders in the scope. */
  total: number;
  rows: IAlbumNamesRow[];
}

/** A Save: the scope as listed, the names typed over, the folders left. */
export interface IAlbumNamesWrite {
  beneath?: string;
  scope: TAlbumNamesScope;
  level: TAlbumFolderLevel;
  /** Folder → the album typed for it in place of the proposal. */
  typed: Readonly<Record<string, string>>;
  /** Folders left as they are. */
  skipped: readonly string[];
}

export interface IAlbumNamesStarted {
  jobId: string;
  /** Folders this write names. */
  folders: number;
  /** Folders of the scope left for another Save: one write holds at most
   * `MAX_WRITE_ITEMS` songs. */
  left: number;
}

/** One folder of songs, as the Library's index holds it. */
export interface IFolderSongs {
  folder: string;
  /** Each song's album as indexed, '' for none. */
  albums: readonly string[];
  /** The artists and album artists the songs credit. */
  artists: readonly string[];
}

export interface IFolderProposal {
  name: IFolderAlbumName;
  scope: Exclude<TAlbumNamesScope, 'all'> | 'same';
  now: string;
  nowCount: number;
}

/**
 * What a folder's name proposes for its songs, and where it lists: under
 * "no album" when every song names none or a placeholder, under "another
 * name" when any song names something else. `undefined` when the folder's
 * name names no album.
 */
export const proposalOf = (
  songs: IFolderSongs,
  level: TAlbumFolderLevel,
): IFolderProposal | undefined => {
  const folder = albumFolderOf(songs.folder, level);
  if (folder === undefined) {
    return undefined;
  }
  const name = readAlbumFolderName(folder.name, {
    artists: songs.artists.filter(
      (artist) =>
        artist !== '' &&
        !isPlaceholderName(artist) &&
        !isVariousArtists(artist),
    ),
    above: folder.above,
  });
  if (name === undefined) {
    return undefined;
  }
  const named = songs.albums.filter(
    (album) => album.trim() !== '' && !isPlaceholderName(album),
  );
  // What the songs say now, placeholders included: "Álbum desconocido
  // (28/09/2010 …)" is shown struck, not as nothing.
  const counts = new Map<string, number>();
  songs.albums
    .filter((album) => album.trim() !== '')
    .forEach((album) => counts.set(album, (counts.get(album) ?? 0) + 1));
  const [now = ''] = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([album]) => album);
  let scope: IFolderProposal['scope'] = 'other';
  if (named.length === 0) {
    scope = 'missing';
  } else if (
    named.length === songs.albums.length &&
    named.every((album) => album === name.album)
  ) {
    scope = 'same';
  }
  return { name, scope, now, nowCount: counts.size };
};

/** True when a folder of `scope` is listed under the page's `listed`. */
export const isListed = (
  scope: IFolderProposal['scope'],
  listed: TAlbumNamesScope,
): boolean => scope !== 'same' && (listed === 'all' || scope === listed);

/** "MUSIC › [Trova] › Buena trova": the folders above the album's, under
 * its root. */
export const pathAbove = (folder: string, root: string): string => {
  const under = folder.startsWith(root) ? folder.slice(root.length) : folder;
  const rootName =
    root
      .split(/[\\/]+/)
      .filter(Boolean)
      .pop() ?? '';
  const parts = under.split(/[\\/]+/).filter(Boolean);
  return [rootName, ...parts.slice(0, -1)].filter(Boolean).join(' › ');
};
