/*
Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later

@jest-environment node
*/

/**
 * An album measured for Tune with AI says what its own tags call it, so the
 * assistant tunes for the record's style and not from its figures alone.
 */
import { albumTags } from 'main/soundChat/soundAlbumTool';

const song = (genre?: string, year?: number) => ({
  id: 'x',
  file: 'x.mp3',
  title: 'x',
  ...(genre ? { genre } : {}),
  ...(year ? { year } : {}),
});

describe("an album's own style, from its tags", () => {
  it('names its genres, the commonest first, and its years in order', () => {
    expect(
      albumTags([
        song('Other', 2008),
        song('J-MUSIC', 2008),
        song(' J-MUSIC ', 2007),
        song('Jpop'),
        song('J-MUSIC'),
      ]),
    ).toEqual({ genres: ['J-MUSIC', 'Other', 'Jpop'], years: [2007, 2008] });
  });

  it('says nothing for an album with no tags, rather than an empty list', () => {
    expect(albumTags([song(), song()])).toEqual({});
  });
});
