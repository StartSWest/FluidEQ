/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { FOLDER_ART_EXTENSIONS, findFolderArt } from './folderArt';
import {
  discOfFolderName,
  isUsableFolderName,
  LABEL_FOLDER,
  nameKey,
  readAlbumFolderName,
} from './folderNames';

export { isVariousArtists } from './folderNames';

/** Where a value read from the folders came from. */
export type TFolderSource = 'folder' | 'parentFolder';

export interface IFolderValue {
  value: string;
  source: TFolderSource;
}

/** What an album's folders say about it, where they say anything. */
export interface IFolderTags {
  album?: IFolderValue;
  artist?: IFolderValue;
  year?: IFolderValue;
  genre?: IFolderValue;
  discNo?: IFolderValue;
}

/**
 * The album, its artist, its year, a disc number and a genre, read from the
 * folders an album sits in, for an album whose songs carry none of them:
 *
 *   [Rock]\Avril Lavigne\Avril Lavigne - 2011 - Goodbye Lullaby
 *     album "Goodbye Lullaby", artist "Avril Lavigne", year 2011, genre Rock
 *   Marea Alta\Luna de Papel                album, artist from the folder above
 *   Pink Floyd\The Wall\CD2                 the album folder is above the disc
 *
 * The album folder's own name is read by `readAlbumFolderName`, the same
 * reading the editor's "Album name: from the folder" shows; the artist
 * may be one the songs credit (`artists`), told at the start of the name;
 * otherwise it comes from the folder above, unless that name is a generic one
 * ("Music") or a shelf label in brackets, which is read as the genre instead.
 */
export const readFolderTags = (
  folder: string,
  artists: readonly string[] = [],
): IFolderTags => {
  const parts = folder.split(/[\\/]+/).filter((part) => part !== '');
  const read: IFolderTags = {};
  let albumIndex = parts.length - 1;
  const disc = discOfFolderName(parts[albumIndex] ?? '');
  if (disc !== undefined && albumIndex > 0) {
    read.discNo = { value: disc, source: 'folder' };
    albumIndex -= 1;
  }
  const own = parts[albumIndex];
  if (own === undefined || !isUsableFolderName(own)) {
    return read;
  }
  const albumSource: TFolderSource =
    albumIndex === parts.length - 1 ? 'folder' : 'parentFolder';
  const above = parts[albumIndex - 1];
  const aboveIsArtist = above !== undefined && isUsableFolderName(above);
  const name = readAlbumFolderName(own, {
    artists,
    above: aboveIsArtist ? above : undefined,
  });
  if (name === undefined) {
    return read;
  }
  read.album = { value: name.album, source: albumSource };
  if (name.year !== undefined) {
    read.year = { value: name.year, source: albumSource };
  }
  if (name.disc !== undefined) {
    read.discNo ??= { value: name.disc, source: albumSource };
  }
  if (name.artist !== undefined) {
    read.artist = { value: name.artist, source: albumSource };
  } else if (aboveIsArtist) {
    read.artist = { value: above.trim(), source: 'parentFolder' };
  }

  // A shelf label in brackets, just above the album or above its artist.
  const labels = [parts[albumIndex - 1], parts[albumIndex - 2]];
  const label = labels
    .map((part) => (part === undefined ? null : LABEL_FOLDER.exec(part)))
    .find((match) => match !== null && match !== undefined);
  if (label) {
    read.genre = { value: label[1].trim(), source: 'parentFolder' };
  }
  return read;
};

/** A picture in an album folder: its name and size in bytes. */
export interface IFolderPicture {
  name: string;
  size: number;
}

const splitName = (name: string): { stem: string; ext: string } => {
  const dot = name.lastIndexOf('.');
  return dot > 0
    ? {
        stem: name.slice(0, dot).toLocaleLowerCase(),
        ext: name.slice(dot + 1).toLocaleLowerCase(),
      }
    : { stem: name.toLocaleLowerCase(), ext: '' };
};

/** True for a file name the folder picture can be read from. */
export const isFolderPicture = (name: string): boolean =>
  FOLDER_ART_EXTENSIONS.includes(splitName(name).ext);

/**
 * The album picture among a folder's pictures, as the Library finds it
 * first ("cover.jpg", "folder.jpg"… — `findFolderArt`), so Fix offers the
 * picture the Library already draws. Past the Library's names: Windows
 * Media Player's large "AlbumArt_{…}_Large.jpg", a picture named after the
 * folder or the album ("Goodbye Lullaby.jpg"), then the largest picture —
 * a front scan is the usual one, and the offer is looked at before it is
 * written.
 */
export const pickFolderCover = (
  pictures: readonly IFolderPicture[],
  folderName: string,
): string | undefined => {
  const names = pictures.map((picture) => picture.name);
  const library = findFolderArt(names);
  if (library !== undefined) {
    return library;
  }
  const mediaPlayer = names.find((name) =>
    /^albumart_.+_large$/.test(splitName(name).stem),
  );
  if (mediaPlayer) {
    return mediaPlayer;
  }
  const folderKey = nameKey(folderName);
  const named = names.find((name) => {
    const key = nameKey(splitName(name).stem);
    return key !== '' && (folderKey === key || folderKey.endsWith(` - ${key}`));
  });
  if (named) {
    return named;
  }
  return [...pictures].sort((a, b) => b.size - a.size)[0]?.name;
};

/** The folder's CUE sheet: the first by name where a rip left several. */
export const pickCueFile = (names: readonly string[]): string | undefined =>
  [...names]
    .filter((name) => splitName(name).ext === 'cue')
    .sort((a, b) => a.localeCompare(b))[0];
