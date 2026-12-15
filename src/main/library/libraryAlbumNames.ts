/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * "Name albums by their folder" over a big folder or the whole Library,
 * answered from the Library's index: one pass over its folders, a summary
 * per folder kept only while that folder is read, so a library of any size
 * costs a page of rows and three counts (`library-never-whole-in-ram`).
 */

import {
  ALBUM_NAMES_PAGE,
  type IAlbumNamesPage,
  type IAlbumNamesQuery,
  type IAlbumNamesWrite,
  type IFolderSongs,
  isListed,
  pathAbove,
  proposalOf,
} from '../../common/library/albumNames';
import { cleanTagValue } from '../../common/library/tagFields';
import { beneathSql, binder } from './libraryQuerySql';
import type { ILibraryStore } from './libraryStore';

interface IIndexedFolder extends IFolderSongs {
  rootId: string;
}

/**
 * Every folder of songs at or under `beneath`, in path order, each handed
 * to `visit` once all of its songs are read. Grouped by the database, so a
 * folder of twenty songs tagged alike is one row.
 */
const eachFolder = (
  store: ILibraryStore,
  beneath: string | undefined,
  visit: (folder: IIndexedFolder) => void,
): void => {
  const { params, bind } = binder();
  const where = ["kind = 'audio'"];
  if (beneath !== undefined) {
    where.push(beneathSql('folder', beneath, bind));
  }
  const rows = store.database
    .prepare(
      `SELECT folder, root_id AS rootId, COALESCE(album, '') AS album,
         COALESCE(artist, '') AS artist,
         COALESCE(album_artist, '') AS albumArtist, COUNT(*) AS songs
       FROM tracks WHERE ${where.join(' AND ')}
       GROUP BY folder, album, artist, album_artist
       ORDER BY folder`,
    )
    .iterate(params);
  let current:
    | { folder: string; rootId: string; albums: string[]; artists: Set<string> }
    | undefined;
  const flush = () => {
    if (current !== undefined) {
      visit({
        folder: current.folder,
        rootId: current.rootId,
        albums: current.albums,
        artists: [...current.artists],
      });
    }
  };
  // eslint-disable-next-line no-restricted-syntax -- a database cursor is read in order, one row at a time
  for (const row of rows) {
    const folder = String(row.folder);
    if (current?.folder !== folder) {
      flush();
      current = {
        folder,
        rootId: String(row.rootId),
        albums: [],
        artists: new Set(),
      };
    }
    const album = String(row.album);
    for (let song = 0; song < Number(row.songs); song += 1) {
      current.albums.push(album);
    }
    current.artists.add(String(row.artist));
    current.artists.add(String(row.albumArtist));
  }
  flush();
};

/** The root folders, as the index writes folders (forward slashes). */
const rootPaths = (store: ILibraryStore): Map<string, string> =>
  new Map(
    store.roots().map((root) => [root.id, root.path.replace(/\\/g, '/')]),
  );

/** One page of the list, with the counts of every scope. */
export const albumNamesPage = (
  store: ILibraryStore,
  query: IAlbumNamesQuery,
): IAlbumNamesPage => {
  const page: IAlbumNamesPage = {
    counts: { missing: 0, other: 0, same: 0 },
    songs: 0,
    total: 0,
    rows: [],
  };
  const roots = rootPaths(store);
  eachFolder(store, query.beneath, (folder) => {
    const proposal = proposalOf(folder, query.level);
    if (proposal === undefined) {
      return;
    }
    page.counts[proposal.scope] += 1;
    if (!isListed(proposal.scope, query.scope)) {
      return;
    }
    if (page.total >= query.offset && page.rows.length < ALBUM_NAMES_PAGE) {
      page.rows.push({
        folder: folder.folder,
        path: pathAbove(folder.folder, roots.get(folder.rootId) ?? ''),
        name: proposal.name,
        now: proposal.now,
        nowCount: proposal.nowCount,
        songs: folder.albums.length,
      });
    }
    page.total += 1;
    page.songs += folder.albums.length;
  });
  return page;
};

export interface IAlbumNamesEdits {
  edits: { trackId: string; fields: { album: string } }[];
  folders: number;
  left: number;
}

/**
 * The songs a Save names, as edits the tag writer takes: every listed
 * folder not left out, its album as typed or as proposed, for the songs
 * whose album is not that already. Whole folders only, up to `limit` songs;
 * the folders past it are counted as left for the next Save.
 */
export const albumNamesEdits = (
  store: ILibraryStore,
  request: IAlbumNamesWrite,
  limit: number,
): IAlbumNamesEdits => {
  const skipped = new Set(request.skipped);
  const named: { folder: string; album: string }[] = [];
  eachFolder(store, request.beneath, (folder) => {
    const proposal = proposalOf(folder, request.level);
    if (
      proposal === undefined ||
      !isListed(proposal.scope, request.scope) ||
      skipped.has(folder.folder)
    ) {
      return;
    }
    const typed = request.typed[folder.folder];
    const album = cleanTagValue('album', typed ?? proposal.name.album);
    if (album !== undefined && album !== '') {
      named.push({ folder: folder.folder, album });
    }
  });
  const songsOf = store.database.prepare(
    `SELECT id, COALESCE(album, '') AS album FROM tracks
     WHERE folder = ? AND kind = 'audio' ORDER BY path`,
  );
  const result: IAlbumNamesEdits = { edits: [], folders: 0, left: 0 };
  named.forEach(({ folder, album }) => {
    const songs = songsOf
      .all(folder)
      .filter((row) => String(row.album) !== album)
      .map((row) => ({ trackId: String(row.id), fields: { album } }));
    if (songs.length === 0) {
      return;
    }
    if (result.edits.length + songs.length > limit) {
      result.left += 1;
      return;
    }
    result.edits.push(...songs);
    result.folders += 1;
  });
  return result;
};
