/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  isListed,
  pathAbove,
  proposalOf,
} from '../../../common/library/albumNames';
import type {
  ITrackTagSheet,
  TTagFields,
} from '../../../common/library/tagFields';
import { pendingChangesOf } from '../../../renderer/library/tags/tagChanges';
import {
  albumFromOf,
  albumProposalOf,
  groupAlbumAfter,
} from '../../../renderer/library/tags/tagFolderAlbum';
import {
  changedFields,
  initialSetState,
  requestOfSet,
  withShared,
} from '../../../renderer/library/tags/tagSetModel';

const VIVANCO =
  'D:/MUSIC/[Trova]/Buena trova/William Vivanco ( Lo tengo to pensao ) 2002';
const STAMP = 'Álbum desconocido (28/09/2010 09:14:02 p.m.)';

const sheet = (
  trackId: string,
  folder: string,
  fields: TTagFields,
): ITrackTagSheet => ({
  trackId,
  fileName: `${trackId}.mp3`,
  folder,
  format: 'mp3',
  tagsInFile: ['ID3v2.3'],
  id3v2Version: 3,
  canChooseId3v2Version: true,
  hasId3v1: false,
  fields,
  codes: {},
  extras: [],
  canAddExtras: true,
  isReadOnly: false,
});

// Ivan's folder: four songs naming the artist under a Media Player stamp,
// and songs naming nothing at all (2026-12-15).
const sheets = [
  sheet('a', VIVANCO, { artist: 'William Vivanco', album: STAMP }),
  sheet('b', VIVANCO, { artist: 'William Vivanco', album: STAMP }),
  sheet('c', VIVANCO, {}),
];

describe('album name from the folder, in the editor', () => {
  it('gives every song of the folder one album, the untagged ones too', () => {
    const state = {
      ...initialSetState(sheets.map((one) => one.trackId)),
      albumFrom: albumFromOf(sheets, 'folder'),
    };
    const changes = changedFields(state, sheets);
    expect([...changes.values()].map((fields) => fields.album)).toEqual([
      'Lo tengo to pensao',
      'Lo tengo to pensao',
      'Lo tengo to pensao',
    ]);
    // Written through the editor's one request, like any other edit.
    expect(
      requestOfSet(state, sheets).edits.map((edit) => edit.fields),
    ).toEqual([
      { album: 'Lo tengo to pensao' },
      { album: 'Lo tengo to pensao' },
      { album: 'Lo tengo to pensao' },
    ]);
    expect(albumProposalOf(state, sheets)).toMatchObject({
      proposal: 'Lo tengo to pensao',
      folderName: { album: 'Lo tengo to pensao', isDoubtful: false },
    });
    expect(pendingChangesOf(state, sheets, changes).album).toEqual([
      {
        field: 'album',
        before: [STAMP, ''],
        after: 'Lo tengo to pensao',
        songs: 3,
      },
    ]);
  });

  it('changes nothing while the tags are chosen (positive control above)', () => {
    const state = initialSetState(sheets.map((one) => one.trackId));
    expect(changedFields(state, sheets).size).toBe(0);
    expect(albumProposalOf(state, sheets)).toEqual({});
  });

  it('lets a name typed for all win over the folder', () => {
    const state = withShared(
      {
        ...initialSetState(sheets.map((one) => one.trackId)),
        albumFrom: albumFromOf(sheets, 'folder'),
      },
      'album',
      'Lo Tengo To Pensao',
    );
    expect(
      [...changedFields(state, sheets).values()].map((fields) => fields.album),
    ).toEqual([
      'Lo Tengo To Pensao',
      'Lo Tengo To Pensao',
      'Lo Tengo To Pensao',
    ]);
    expect(albumProposalOf(state, sheets)).toEqual({});
  });

  it('says the folders differ for a selection of two albums', () => {
    const two = [
      ...sheets,
      sheet('d', 'D:/MUSIC/Lacuna Coil/Lacuna Coil - Comalies (2002)', {
        artist: 'Lacuna Coil',
        album: 'Lacuna Coil',
      }),
    ];
    const state = {
      ...initialSetState(two.map((one) => one.trackId)),
      albumFrom: albumFromOf(two, 'folder'),
    };
    expect(albumProposalOf(state, two)).toEqual({ proposal: null });
    expect(groupAlbumAfter(state, two.slice(3))).toBe('Comalies');
    expect(groupAlbumAfter(state, sheets)).toBe('Lo tengo to pensao');
  });

  it('climbs to the folder above when asked', () => {
    expect(albumFromOf(sheets, 'parent').albums.get('a')).toBe('Buena trova');
  });
});

describe('album names over many folders', () => {
  it('lists a stamped folder under "no album", a wrong one under "another"', () => {
    const stamped = proposalOf(
      {
        folder: VIVANCO,
        albums: [STAMP, STAMP, '', ''],
        artists: ['William Vivanco', ''],
      },
      'folder',
    );
    expect(stamped).toMatchObject({
      scope: 'missing',
      // The placeholder is what the songs say now: shown struck, not as nothing.
      now: STAMP,
      name: { album: 'Lo tengo to pensao' },
    });
    const wrong = proposalOf(
      {
        folder: 'D:/MUSIC/Massiel/Massiel - Deslizes (1990)',
        albums: ['Abdel La Esencia 58056770'],
        artists: [''],
      },
      'folder',
    );
    expect(wrong).toMatchObject({
      scope: 'other',
      now: 'Abdel La Esencia 58056770',
      nowCount: 1,
    });
    const same = proposalOf(
      {
        folder: 'D:/MUSIC/Avril Lavigne - Goodbye Lullaby (2011)',
        albums: ['Goodbye Lullaby'],
        artists: ['Avril Lavigne'],
      },
      'folder',
    );
    expect(same?.scope).toBe('same');
    expect(isListed('same', 'all')).toBe(false);
    expect(isListed('missing', 'all')).toBe(true);
    expect(isListed('other', 'missing')).toBe(false);
  });

  it('names nothing for a folder named after its artist alone', () => {
    expect(
      proposalOf(
        { folder: 'D:/MUSIC/Los Jakis', albums: [''], artists: ['Los Jakis'] },
        'folder',
      ),
    ).toBeUndefined();
  });

  it('shows the folders above the album under its root', () => {
    expect(pathAbove(VIVANCO, 'D:/MUSIC')).toBe(
      'MUSIC › [Trova] › Buena trova',
    );
  });
});
