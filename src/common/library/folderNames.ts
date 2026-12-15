/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * An album's name read out of the folder its songs sit in, and the folder
 * words every reading of folders shares ("Music" names nothing, "CD1" is a
 * disc, "VA" is many artists).
 *
 * Folders say what tags often do not: Ivan's "William Vivanco ( Lo tengo to
 * pensao ) 2002" holds songs tagged "Álbum desconocido (28/09/2010 …)" or
 * nothing at all (2026-12-15). A name is cleaned by taking pieces OUT of it,
 * never by rewriting it, so what was taken out can be shown struck beside
 * what stays: nothing is guessed silently.
 */

import { isOneCase, titleCase } from './tagText';

/**
 * Folder names that hold music but name nothing about it: "D:\Music\Album"
 * must not make "Music" the artist. Compared after `nameKey`.
 */
const GENERIC_NAMES = new Set([
  'music',
  'musica',
  'musik',
  'musique',
  'muziek',
  'musiche',
  'my music',
  'mi musica',
  'mis canciones',
  'mp3',
  'mp3s',
  'flac',
  'audio',
  'songs',
  'canciones',
  'albums',
  'albumes',
  'downloads',
  'download',
  'descargas',
  'desktop',
  'escritorio',
  'documents',
  'documentos',
  'itunes',
  'itunes media',
  'media',
  'library',
  'biblioteca',
  'new folder',
  'nueva carpeta',
  'onedrive',
  'users',
  'usuarios',
]);

/** "Various Artists" is a fine album artist and nobody's song artist. */
const VARIOUS_NAMES = new Set([
  'various artists',
  'various',
  'va',
  'v.a.',
  'varios artistas',
  'varios',
  'artistes divers',
  'verschiedene interpreten',
  'artisti vari',
  'varios interpretes',
]);

/** Genres a ripper puts in brackets after the year: "(2020)(POP)". */
const GENRE_WORDS = new Set([
  'pop',
  'rock',
  'pop rock',
  'jazz',
  'blues',
  'soul',
  'funk',
  'latin',
  'latino',
  'salsa',
  'bachata',
  'merengue',
  'cumbia',
  'reggaeton',
  'reggae',
  'ska',
  'punk',
  'metal',
  'heavy metal',
  'country',
  'folk',
  'trova',
  'bolero',
  'boleros',
  'balada',
  'baladas',
  'dance',
  'disco',
  'house',
  'techno',
  'trance',
  'electronic',
  'electronica',
  'rap',
  'hip hop',
  'hip-hop',
  'r&b',
  'rnb',
  'gospel',
  'classical',
  'clasica',
  'clasico',
  'instrumental',
  'indie',
  'alternative',
  'alternativo',
  'oldies',
  'soundtrack',
  'ost',
  'christmas',
  'navidad',
]);

export const nameKey = (name: string): string =>
  name.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase().trim();

const DISC_WORD = '(?:cd|disc|disk|disco|disque)';
const DISC_NUMBER = '(?:0*\\d{1,2}|[ivx]{1,4})';

/** A disc folder inside an album: "CD1", "Disc 2", "Disco 1", "Cd Ii". */
const DISC_FOLDER = new RegExp(`^${DISC_WORD}\\s*(${DISC_NUMBER})$`, 'i');

/** A whole name in brackets is a shelf label: "[Rock]", "(Jazz)". */
export const LABEL_FOLDER = /^\s*[[(]([^\])]+)[\])]\s*$/;

const ROMAN: Readonly<Record<string, number>> = {
  i: 1,
  ii: 2,
  iii: 3,
  iv: 4,
  v: 5,
  vi: 6,
  vii: 7,
  viii: 8,
  ix: 9,
  x: 10,
};

const discNumber = (raw: string): string | undefined => {
  const lower = raw.toLowerCase();
  const number = /^\d+$/.test(lower) ? Number(lower) : ROMAN[lower];
  return number === undefined || number === 0 ? undefined : String(number);
};

/** The disc a name stands for, whole ("CD2" is 2), or `undefined`. */
export const discOfFolderName = (name: string): string | undefined => {
  const match = DISC_FOLDER.exec(name.trim());
  return match ? discNumber(match[1]) : undefined;
};

/** True for an artist name that stands for many: an album artist only. */
export const isVariousArtists = (name: string): boolean =>
  VARIOUS_NAMES.has(nameKey(name));

/** A folder name that can name an album or an artist at all. */
export const isUsableFolderName = (name: string): boolean => {
  const key = nameKey(name);
  return (
    key !== '' &&
    !GENERIC_NAMES.has(key) &&
    // A drive ("C:"), or a name of digits alone, says nothing.
    !/^[a-z]:$/i.test(key) &&
    !/^\d+$/.test(key) &&
    !LABEL_FOLDER.test(name)
  );
};

/** Which folder names the album: the songs' own, or the one above it. */
export type TAlbumFolderLevel = 'folder' | 'parent';

export interface IAlbumFolder {
  /** The folder's own name. */
  name: string;
  /** The name of the folder above it, where there is one. */
  above?: string;
}

/**
 * The folder an album is named after, from the folder its songs sit in.
 * A disc folder ("CD1") names no album, so it is passed over first and its
 * album folder is the one above it.
 */
export const albumFolderOf = (
  folder: string,
  level: TAlbumFolderLevel,
): IAlbumFolder | undefined => {
  const parts = folder.split(/[\\/]+/).filter((part) => part !== '');
  let index = parts.length - 1;
  if (index > 0 && discOfFolderName(parts[index] ?? '') !== undefined) {
    index -= 1;
  }
  if (level === 'parent') {
    index -= 1;
  }
  const name = parts[index];
  if (name === undefined || index < 0) {
    return undefined;
  }
  const above = index > 0 ? parts[index - 1] : undefined;
  return above === undefined ? { name } : { name, above };
};

/** A piece of a folder's name: kept in the album, or taken out. */
export interface INamePiece {
  text: string;
  isKept: boolean;
}

export interface IFolderAlbumName {
  album: string;
  /** The artist the name began with, where it named one. */
  artist?: string;
  year?: string;
  disc?: string;
  /** The folder's whole name, in what the album keeps and what it drops. */
  pieces: INamePiece[];
  /**
   * Something went that may have been part of the name ("(Placa)" after the
   * year), or the artist was told apart only by a double space: worth a look.
   */
  isDoubtful: boolean;
}

export interface IFolderNameContext {
  /** Names the songs credit (artist, album artist): one may begin it. */
  artists: readonly string[];
  /** The folder above, the artist's in "Artist\Album". */
  above?: string;
}

/** Which of the name's characters the album keeps. */
interface IMask {
  name: string;
  kept: boolean[];
}

/** What is kept, as one string, and where each of its characters was. */
interface IView {
  text: string;
  at: number[];
}

const viewOf = (mask: IMask): IView => {
  let text = '';
  const at: number[] = [];
  mask.kept.forEach((isKept, index) => {
    if (isKept) {
      text += mask.name[index];
      at.push(index);
    }
  });
  return { text, at };
};

/** Takes out the first match of `pattern` in what is kept; the match. */
const cutMatch = (
  mask: IMask,
  pattern: RegExp,
): RegExpExecArray | undefined => {
  const view = viewOf(mask);
  const match = pattern.exec(view.text);
  if (match === null || match[0] === '') {
    return undefined;
  }
  for (let index = 0; index < match[0].length; index += 1) {
    const original = view.at[match.index + index];
    if (original !== undefined) {
      // eslint-disable-next-line no-param-reassign -- the mask is this reading's own scratch
      mask.kept[original] = false;
    }
  }
  return match;
};

/** Every match of `pattern`, taken out one after another. */
const cutAll = (
  mask: IMask,
  pattern: RegExp,
  onCut: (match: RegExpExecArray) => void,
): void => {
  let match = cutMatch(mask, pattern);
  while (match !== undefined) {
    onCut(match);
    match = cutMatch(mask, pattern);
  }
};

/** A site a download left: "- eimusics.com", "(www.Some.com)". */
const SITE =
  /\s*[-–—]?\s*[([]?\s*(?:www\.)?[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|info|biz|ru|es|mx|ws|to|cc|me)\b\s*[)\]]?/i;

/** A year, or a date, in brackets: "(1974)", "[2007.04.04]", "(16.02.2019)". */
const DATE_BRACKET =
  /\s*[([]\s*(?:((?:19|20)\d\d)(?:[./-]\d{1,2}(?!\d)){0,2}|\d{1,2}[./-]\d{1,2}[./-]((?:19|20)\d\d))\s*[)\]]/;

/** A year last, after a separator, not the end of a range ("1966-1972"). */
const TRAILING_YEAR =
  /(?<!(?:19|20)\d\d\s?[-–]?\s?)[\s._'\-–—]+((?:19|20)\d\d)\s*$/;

/** A year first, before a dash or a dot: "2018 - A Humdrum Star". */
const LEADING_YEAR = /^\s*((?:19|20)\d\d)\s*[-–—.]\s*(?=\S)/;

/** The same after an artist, where a space alone parts them. */
const LEADING_YEAR_LOOSE = /^\s*((?:19|20)\d\d)(?:\s*[-–—.]\s*|\s+)(?=\S)/;

/** A disc last: " CD1", " cd 2", "(cd1)", " Cd I". */
const TRAILING_DISC = new RegExp(
  `(?:[\\s._\\-–—]+|(?=[([]))[([]?\\s*${DISC_WORD}\\s*(${DISC_NUMBER})\\s*[)\\]]?\\s*$`,
  'i',
);

/** A word last that describes the files: " Hq", " Mp3". */
const TRAILING_JUNK = /[\s._\-–—]+(?:hq|hd|mp3|flac|kbps|web|rip)\s*$/i;

/** A bracket last: "(POP)", "(Deluxe Edition)". */
const TRAILING_BRACKET = /\s*[([]([^()[\]]*)[)\]]\s*$/;

/** Inside a bracket, words about the files. */
const FORMAT_WORDS =
  /\b(?:flac|mp3|aac|ogg|opus|m4a|alac|wav|ape|wv|kbps|kbit|vbr|cbr|v0|v2|\d+\s*-?\s*bits?|\d+(?:[.,]\d+)?\s*khz|lossless|web|vinyl|rip|320|256|192|hq|hd|\d+\s*-?\s*k(?:bps|bits?))\b/i;

/** Inside a bracket, words that only label the folder. */
const LABEL_WORDS =
  /^(?:album|álbum|ep|single|lp|compilation|compilacion|compilación|recopilatorio|full album)$/i;

/** Inside a bracket, words that belong to the album's own name. */
const EDITION_WORDS =
  /\b(?:deluxe|edition|edici[oó]n|remaster(?:ed)?|live|en vivo|vivo|vol(?:ume)?|expanded|anniversary|aniversario|bonus|special|especial|acoustic|ac[uú]stico|unplugged|version|versi[oó]n|mix|remix(?:es)?|part|parte|greatest|hits|grandes|exitos|éxitos)\b/i;

/** "'06" is 2006 and "'88" is 1988. */
const fullYear = (twoDigits: string): string =>
  Number(twoDigits) <= 30 ? `20${twoDigits}` : `19${twoDigits}`;

interface IReading {
  mask: IMask;
  year?: string;
  disc?: string;
  isDoubtful: boolean;
}

/**
 * True when the bracket opening at `index` of the name comes straight after
 * a bracket already taken out: "(1976)(Placa)", "(2015) (selection)". A
 * bracket there is one more label of the folder's; anywhere else an unknown
 * one is part of the album's name ("Lo tengo to pensao" in its brackets).
 */
const followsCutBracket = (mask: IMask, index: number): boolean => {
  let before = index - 1;
  while (before >= 0 && /\s/.test(mask.name[before] ?? '')) {
    before -= 1;
  }
  return (
    before >= 0 &&
    mask.kept[before] === false &&
    /[)\]]/.test(mask.name[before] ?? '')
  );
};

/** One bracket at the end: taken out when it labels the folder. */
const cutTrailingBracket = (reading: IReading): boolean => {
  const view = viewOf(reading.mask);
  const match = TRAILING_BRACKET.exec(view.text);
  // A bracket around the whole name is the album, unwrapped later.
  if (match === null || view.text.slice(0, match.index).trim() === '') {
    return false;
  }
  const inner = match[1].trim();
  const disc = DISC_FOLDER.exec(inner);
  const isSure =
    FORMAT_WORDS.test(inner) ||
    LABEL_WORDS.test(inner) ||
    GENRE_WORDS.has(nameKey(inner)) ||
    disc !== null;
  const isUnknown = !isSure && !EDITION_WORDS.test(inner) && inner !== '';
  const opening = view.at[match.index + match[0].search(/[([]/)] ?? 0;
  if (!isSure && !(isUnknown && followsCutBracket(reading.mask, opening))) {
    return false;
  }
  cutMatch(reading.mask, TRAILING_BRACKET);
  if (disc) {
    reading.disc ??= discNumber(disc[1]);
  }
  if (!isSure) {
    // eslint-disable-next-line no-param-reassign -- the reading under way
    reading.isDoubtful = true;
  }
  return true;
};

/** What the end of a name says about the files, taken off it. */
const cutTrailing = (reading: IReading): void => {
  let didCut = true;
  while (didCut) {
    didCut = false;
    if (cutMatch(reading.mask, TRAILING_JUNK)) {
      didCut = true;
    }
    const disc = cutMatch(reading.mask, TRAILING_DISC);
    if (disc) {
      reading.disc ??= discNumber(disc[1]);
      didCut = true;
    }
    const year = cutMatch(reading.mask, TRAILING_YEAR);
    if (year) {
      reading.year ??= year[1];
      didCut = true;
    }
    if (cutTrailingBracket(reading)) {
      didCut = true;
    }
  }
};

/** After an artist: a dash, a dot, a bracket opening, or spaces. */
const ARTIST_SEPARATOR =
  /^(?:\s*'(\d\d)\b)?(\s+[-–—]\s*|\s*[-–—]\s+|[-–—]|\s*[([]\s*|\s{2,}|\s*[.,:]\s*|\s+)/;

const escapeRegExp = (text: string): string =>
  text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * A name the songs credit, at the start: "William Vivanco ( Lo tengo to
 * pensao )" drops its artist and the bracket that wraps the album.
 */
const cutKnownArtist = (
  reading: IReading,
  artists: readonly string[],
): string | undefined => {
  const { text } = viewOf(reading.mask);
  const lead = text.length - text.trimStart().length;
  const known = [...artists]
    .map((artist) => artist.trim())
    .filter((artist) => artist !== '' && !isVariousArtists(artist))
    .sort((a, b) => b.length - a.length);
  const artist = known.find(
    (candidate) =>
      nameKey(text.slice(lead, lead + candidate.length)) === nameKey(candidate),
  );
  if (artist === undefined) {
    return undefined;
  }
  const rest = text.slice(lead + artist.length);
  const separator = ARTIST_SEPARATOR.exec(rest);
  if (separator === null || rest.slice(separator[0].length).trim() === '') {
    return undefined;
  }
  const said = text.slice(lead, lead + artist.length);
  cutMatch(
    reading.mask,
    new RegExp(`^\\s*${escapeRegExp(said)}${escapeRegExp(separator[0])}`, 'u'),
  );
  if (separator[1] !== undefined) {
    reading.year ??= fullYear(separator[1]);
  }
  if (/[([]/.test(separator[2])) {
    cutMatch(reading.mask, /\s*[)\]]\s*$/);
  }
  return said;
};

/** An artist the songs do not name, told by how the name is written. */
const cutUnknownArtist = (
  reading: IReading,
  above: string | undefined,
): string | undefined => {
  const various = cutMatch(
    reading.mask,
    /^\s*(various artists|various|va|v\.a\.|varios artistas|varios)\s*[-–—]\s*(?=\S)/i,
  );
  if (various) {
    return various[1];
  }
  const yy = cutMatch(reading.mask, /^\s*(\S.*?)\s*'(\d\d)\b\s*(?=\S)/);
  if (yy) {
    reading.year ??= fullYear(yy[2]);
    return yy[1];
  }
  // Under an artist's own folder a dash is part of the album's name unless
  // it parts off that same artist (`cutKnownArtist`): "Marea Alta\Grandes
  // Éxitos - Vol. 2" keeps its dash.
  if (above === undefined) {
    const dash = cutMatch(reading.mask, /^\s*(\S.*?)\s+[-–—]\s+(?=\S)/);
    if (dash) {
      return dash[1];
    }
  }
  const spaces = cutMatch(reading.mask, /^\s*(\S.*?\S)\s{2,}(?=\S)/);
  if (spaces) {
    // eslint-disable-next-line no-param-reassign -- the reading under way
    reading.isDoubtful = true;
    return spaces[1];
  }
  return undefined;
};

const piecesOf = (mask: IMask): INamePiece[] => {
  const pieces: INamePiece[] = [];
  mask.kept.forEach((isKept, index) => {
    const last = pieces[pieces.length - 1];
    if (last !== undefined && last.isKept === isKept) {
      last.text += mask.name[index];
    } else {
      pieces.push({ text: mask.name[index], isKept });
    }
  });
  return pieces;
};

/**
 * The album a folder's name names, cleaned: a leading artist, years and
 * dates, disc numbers, a download site and brackets that label the files
 * ("[FLAC]", "(POP)") taken out. `undefined` when nothing is left that can
 * name an album: a generic folder ("Music"), a disc alone ("CD2"), or a
 * folder named after its artist and nothing more.
 */
export const readAlbumFolderName = (
  name: string,
  context: IFolderNameContext,
): IFolderAlbumName | undefined => {
  if (!isUsableFolderName(name) || discOfFolderName(name) !== undefined) {
    return undefined;
  }
  const reading: IReading = {
    mask: { name, kept: Array.from({ length: name.length }, () => true) },
    isDoubtful: false,
  };
  const { mask } = reading;
  cutAll(mask, SITE, () => undefined);
  cutAll(mask, DATE_BRACKET, (match) => {
    reading.year ??= match[1] ?? match[2];
  });
  cutTrailing(reading);
  const leadingYear = cutMatch(mask, LEADING_YEAR);
  if (leadingYear) {
    reading.year ??= leadingYear[1];
  }
  const above =
    context.above !== undefined && isUsableFolderName(context.above)
      ? context.above
      : undefined;
  const artist =
    cutKnownArtist(reading, [
      ...context.artists,
      ...(above === undefined ? [] : [above]),
    ]) ?? cutUnknownArtist(reading, above);
  if (artist !== undefined) {
    const year = cutMatch(mask, LEADING_YEAR_LOOSE);
    if (year) {
      reading.year ??= year[1];
    }
    cutTrailing(reading);
  }
  // The album in brackets of its own: "(Corazón)".
  const wrapped = /^\s*[([]\s*([^()[\]]+?)\s*[)\]]\s*$/.exec(viewOf(mask).text);
  if (wrapped) {
    cutMatch(mask, /^\s*[([]\s*/);
    cutMatch(mask, /\s*[)\]]\s*$/);
  }
  cutMatch(mask, /^[\s\-–—_.,!·:;]+/);
  cutMatch(mask, /[\s\-–—_.,·:;]+$/);

  const kept = viewOf(mask).text.replace(/_/g, ' ').replace(/\s+/g, ' ');
  const album = isOneCase(kept) ? titleCase(kept.trim()) : kept.trim();
  // A folder named after its artist alone names no album; "Claudia -
  // Claudia" is an album of the artist's name, told by the artist cut off.
  const isArtistAlone =
    artist === undefined &&
    [...context.artists, ...(above === undefined ? [] : [above])].some(
      (credited) => nameKey(credited) === nameKey(album),
    );
  if (
    album === '' ||
    !isUsableFolderName(album) ||
    discOfFolderName(album) !== undefined ||
    isArtistAlone
  ) {
    return undefined;
  }
  return {
    album,
    ...(artist === undefined ? {} : { artist: artist.trim() }),
    ...(reading.year === undefined ? {} : { year: reading.year }),
    ...(reading.disc === undefined ? {} : { disc: reading.disc }),
    pieces: piecesOf(mask),
    isDoubtful: reading.isDoubtful,
  };
};
