/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  albumFolderOf,
  readAlbumFolderName,
} from '../../../common/library/folderNames';
import { isPlaceholderName } from '../../../common/library/tagFix';
import { readFolderTags } from '../../../common/library/tagFolder';

/** The kept and the taken-out pieces, as "[cut]kept[cut]". */
const marked = (name: string, artists: string[]) => {
  const read = readAlbumFolderName(name, { artists });
  return read?.pieces
    .map((piece) => (piece.isKept ? piece.text : `[${piece.text}]`))
    .join('');
};

// Folder names from Ivan's own Library (2026-12-15).
describe('readAlbumFolderName', () => {
  it.each<[string, string[], string | undefined, string]>([
    [
      'William Vivanco ( Lo tengo to pensao ) 2002',
      ['William Vivanco'],
      'Buena trova',
      'Lo tengo to pensao',
    ],
    ['Lacuna Coil - Comalies (2002)', ['Lacuna Coil'], undefined, 'Comalies'],
    ['Massiel - Deslizes (1990)', [], undefined, 'Deslizes'],
    ["Pasteles Verdes '00  (Corazón)", [], undefined, 'Corazón'],
    ["Palito Ortega '06 (Hoy)", [], 'Palito Ortega', 'Hoy'],
    ['Jose Jose - 1982 - 20 Triunfadoras', [], undefined, '20 Triunfadoras'],
    [
      'VA - 100 Hits Car Songs CD1(2017)(POP)',
      [],
      undefined,
      '100 Hits Car Songs',
    ],
    ['MARC FLEWELLING - REMEMBRANCE(2020)(POP)', [], undefined, 'Remembrance'],
    ['Jose Feliciano - Señor Bachata -2007', [], undefined, 'Señor Bachata'],
    [
      'Air Supply - The Christmas Album (1987)',
      [],
      undefined,
      'The Christmas Album',
    ],
    [
      'Barbra Streisand - A Love Like Ours (1999) Hq',
      [],
      undefined,
      'A Love Like Ours',
    ],
    [
      '2018 - A Humdrum Star (Deluxe Edition)',
      [],
      undefined,
      'A Humdrum Star (Deluxe Edition)',
    ],
    [
      "[2007.04.04] CAN'T BUY MY LOVE [Album] - eimusics.com",
      [],
      undefined,
      "Can't Buy My Love",
    ],
    [
      'Billboard Hot 100 Singles Chart (16.02.2019) Mp3 (320Kbps)',
      [],
      undefined,
      'Billboard Hot 100 Singles Chart',
    ],
    ['Jose Jose - 1973 - Jose Jose', ['Jose Jose'], undefined, 'Jose Jose'],
    [
      'Roberto Carlos-1984 El Amor Y La Moda',
      ['Roberto Carlos'],
      undefined,
      'El Amor Y La Moda',
    ],
    [
      'Los Pasos - Todas sus Grabaciones para Discos Hispavox y Ariola 1966-1972 (cd1)',
      [],
      undefined,
      'Todas sus Grabaciones para Discos Hispavox y Ariola 1966-1972',
    ],
    ['Grandes Éxitos - Vol. 2', [], 'Marea Alta', 'Grandes Éxitos - Vol. 2'],
    ['Shawn Mendes - Illuminate', [], undefined, 'Illuminate'],
  ])('%s', (name, artists, above, album) => {
    expect(readAlbumFolderName(name, { artists, above })?.album).toBe(album);
  });

  it('shows what it took out beside what it kept', () => {
    expect(
      marked('William Vivanco ( Lo tengo to pensao ) 2002', [
        'William Vivanco',
      ]),
    ).toBe('[William Vivanco ( ]Lo tengo to pensao[ ) 2002]');
    expect(marked('Lacuna Coil - Comalies (2002)', ['Lacuna Coil'])).toBe(
      '[Lacuna Coil - ]Comalies[ (2002)]',
    );
  });

  it('reads the year, the disc and the artist it takes out', () => {
    const read = readAlbumFolderName('VA - 100 Hits Car Songs CD1(2017)(POP)', {
      artists: [],
    });
    expect(read).toMatchObject({ year: '2017', disc: '1', artist: 'VA' });
    expect(read?.isDoubtful).toBe(false);
  });

  it('marks a bracket it is not sure of, and a double-space artist', () => {
    const placa = readAlbumFolderName('Claudia - Claudia(1976)(Placa)', {
      artists: [],
    });
    expect(placa).toMatchObject({ album: 'Claudia', isDoubtful: true });
    expect(
      readAlbumFolderName('Barbra Streisand  Butterfly (1974)', {
        artists: [],
      }),
    ).toMatchObject({ album: 'Butterfly', isDoubtful: true });
  });

  it('names nothing from a generic folder, a disc, or the artist alone', () => {
    expect(readAlbumFolderName('Music', { artists: [] })).toBeUndefined();
    expect(readAlbumFolderName('Cd Ii', { artists: [] })).toBeUndefined();
    expect(
      readAlbumFolderName('Charles Aznavour - [Cd Ii] (2008)', {
        artists: ['Charles Aznavour'],
      }),
    ).toBeUndefined();
    expect(
      readAlbumFolderName('Los Jakis', { artists: ['Los Jakis'] }),
    ).toBeUndefined();
    // Positive control: the same name is an album when nobody is credited.
    expect(readAlbumFolderName('Los Jakis', { artists: [] })?.album).toBe(
      'Los Jakis',
    );
  });
});

describe('albumFolderOf', () => {
  it('passes over a disc folder, and climbs one level for the parent', () => {
    expect(albumFolderOf('D:/Music/Pink Floyd/The Wall/CD2', 'folder')).toEqual(
      { name: 'The Wall', above: 'Pink Floyd' },
    );
    expect(albumFolderOf('D:/Music/Pink Floyd/The Wall/CD2', 'parent')).toEqual(
      { name: 'Pink Floyd', above: 'Music' },
    );
    expect(albumFolderOf('D:/Music/Album', 'folder')).toEqual({
      name: 'Album',
      above: 'Music',
    });
  });
});

describe('readFolderTags over the shared reading', () => {
  it('keeps what Fix read before', () => {
    expect(
      readFolderTags(
        'D:/[Rock]/Avril Lavigne/Avril Lavigne - 2011 - Goodbye Lullaby',
      ),
    ).toEqual({
      album: { value: 'Goodbye Lullaby', source: 'folder' },
      artist: { value: 'Avril Lavigne', source: 'folder' },
      year: { value: '2011', source: 'folder' },
      genre: { value: 'Rock', source: 'parentFolder' },
    });
    expect(readFolderTags('D:/Music/Marea Alta/Luna de Papel')).toEqual({
      album: { value: 'Luna de Papel', source: 'folder' },
      artist: { value: 'Marea Alta', source: 'parentFolder' },
    });
    expect(readFolderTags('D:/Music/Pink Floyd/The Wall/CD2')).toEqual({
      album: { value: 'The Wall', source: 'parentFolder' },
      artist: { value: 'Pink Floyd', source: 'parentFolder' },
      discNo: { value: '2', source: 'folder' },
    });
  });

  it('now reads an artist that wraps its album in brackets', () => {
    expect(
      readFolderTags(
        'D:/MUSIC/[Trova]/William Vivanco/William Vivanco ( Lo tengo to pensao ) 2002',
      ).album,
    ).toEqual({ value: 'Lo tengo to pensao', source: 'folder' });
    // Ivan's own path: the folder above is a shelf, so the artist is told
    // by the songs that credit him.
    const ivans =
      'D:/MUSIC/[Trova]/Buena trova/William Vivanco ( Lo tengo to pensao ) 2002';
    expect(readFolderTags(ivans, ['William Vivanco']).album).toEqual({
      value: 'Lo tengo to pensao',
      source: 'folder',
    });
    // Control: without the songs' word the name cannot be split, and stays.
    expect(readFolderTags(ivans).album?.value).toBe(
      'William Vivanco ( Lo tengo to pensao )',
    );
  });
});

describe('isPlaceholderName', () => {
  it("reads Windows Media Player's stamped placeholder as empty", () => {
    expect(
      isPlaceholderName('Álbum desconocido (28/09/2010 09:14:02 p.m.)'),
    ).toBe(true);
    expect(isPlaceholderName('Unknown Album (9/28/2010 9:14:02 PM)')).toBe(
      true,
    );
    // Positive control: a real album with a date stays an album.
    expect(isPlaceholderName('Live at Wembley (13/07/1985)')).toBe(false);
    expect(isPlaceholderName('<Desconocido>')).toBe(true);
  });
});
