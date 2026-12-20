/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The album editor's "Album name: from the folder": each song's album
 * proposed from the folder it sits in (or the one above it), read the way
 * `readAlbumFolderName` reads a folder.
 */

import {
  albumFolderOf,
  type IFolderAlbumName,
  isVariousArtists,
  readAlbumFolderName,
  type TAlbumFolderLevel,
} from '../../../common/library/folderNames';
import type { ITrackTagSheet } from '../../../common/library/tagFields';
import { isPlaceholderName } from '../../../common/library/tagFix';
import { effectiveValue, type ISetState } from './tagSetModel';

/** The album each song takes from its folder, while that choice is made. */
export interface IAlbumFrom {
  level: TAlbumFolderLevel;
  /** Song id → the album its folder names; a song whose folder names
   * none keeps its own. */
  albums: ReadonlyMap<string, string>;
}

/**
 * What each folder of `sheets` names, by folder. The artists every song of
 * a folder credits are read together: Ivan's "William Vivanco ( Lo tengo
 * to pensao ) 2002" holds four songs that name William Vivanco and sixteen
 * that name nobody, and all twenty must get one album.
 */
export const folderAlbumNames = (
  sheets: readonly ITrackTagSheet[],
  level: TAlbumFolderLevel,
): Map<string, IFolderAlbumName> => {
  const artistsByFolder = new Map<string, Set<string>>();
  sheets.forEach((sheet) => {
    const artists = artistsByFolder.get(sheet.folder) ?? new Set<string>();
    [sheet.fields.artist, sheet.fields.albumArtist].forEach((artist) => {
      const name = artist?.trim() ?? '';
      if (name !== '' && !isPlaceholderName(name) && !isVariousArtists(name)) {
        artists.add(name);
      }
    });
    artistsByFolder.set(sheet.folder, artists);
  });
  const names = new Map<string, IFolderAlbumName>();
  artistsByFolder.forEach((artists, folder) => {
    const place = albumFolderOf(folder, level);
    const name =
      place === undefined
        ? undefined
        : readAlbumFolderName(place.name, {
            artists: [...artists],
            above: place.above,
          });
    if (name !== undefined) {
      names.set(folder, name);
    }
  });
  return names;
};

/** The choice of a folder level, as the editor's state holds it. */
export const albumFromOf = (
  sheets: readonly ITrackTagSheet[],
  level: TAlbumFolderLevel,
): IAlbumFrom => {
  const names = folderAlbumNames(sheets, level);
  const albums = new Map<string, string>();
  sheets.forEach((sheet) => {
    const name = names.get(sheet.folder);
    if (name !== undefined) {
      albums.set(sheet.trackId, name.album);
    }
  });
  return { level, albums };
};

export interface IAlbumProposal {
  /**
   * The album the folders propose for the title: one name for every song,
   * `null` where the songs' folders name different albums, absent where it
   * changes nothing (or a name was typed over it).
   */
  proposal?: string | null;
  /** The one folder's name, read, for the title to show what was struck
   * out of it: only for one album in one folder. */
  folderName?: IFolderAlbumName;
}

export const albumProposalOf = (
  state: ISetState,
  sheets: readonly ITrackTagSheet[],
): IAlbumProposal => {
  const { albumFrom } = state;
  if (albumFrom === undefined || state.shared.album !== undefined) {
    return {};
  }
  const after = new Set(
    sheets.map(
      (sheet) =>
        albumFrom.albums.get(sheet.trackId) ?? sheet.fields.album ?? '',
    ),
  );
  const before = new Set(sheets.map((sheet) => sheet.fields.album ?? ''));
  const [only] = [...after];
  if (after.size > 1) {
    return { proposal: null };
  }
  if (only === undefined || (before.size === 1 && before.has(only))) {
    return {};
  }
  const folders = new Set(sheets.map((sheet) => sheet.folder));
  const [folder] = [...folders];
  return {
    proposal: only,
    folderName:
      folders.size === 1 && folder !== undefined
        ? folderAlbumNames(sheets, albumFrom.level).get(folder)
        : undefined,
  };
};

/**
 * The album a group of the sheet is about to be named, for its header:
 * where every song of it gets one new album and none of them had it.
 */
export const groupAlbumAfter = (
  state: ISetState,
  sheets: readonly ITrackTagSheet[],
): string | undefined => {
  const after = new Set(
    sheets.map((sheet) => effectiveValue(state, sheet, 'album')),
  );
  const [only] = [...after];
  return after.size === 1 &&
    only !== undefined &&
    only !== '' &&
    sheets.every((sheet) => (sheet.fields.album ?? '') !== only)
    ? only
    : undefined;
};
