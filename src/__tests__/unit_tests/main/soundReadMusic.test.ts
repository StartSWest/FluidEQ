/*
Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later

@jest-environment node
*/

/**
 * read_sound says what plays now, with the ids the tools take, so "let's
 * tune the current album" needs no "which album?" (Ivan's Codex asked it,
 * 2026-12-15): the window's part names the song and its album, main's adds
 * the Library's tags.
 */
import { albumKeyOfPinId } from 'common/soundChat/soundPins';
import soundMusic from 'common/soundChat/soundMusic';
import { songOfPin } from 'common/soundChat/soundPlaying';
import { withLibraryTags } from 'main/soundChat/soundReadTool';

const LIBRARY_SONG = {
  key: 'library:42',
  title: 'Digital Love',
  artist: 'Daft Punk',
  source: 'library' as const,
  albumKey: 'daft punk|discovery',
};

describe('the music read_sound tells', () => {
  it('names a Library song by the ids measure_track and measure_album take', () => {
    const music = soundMusic(LIBRARY_SONG, true);
    expect(music).toMatchObject({
      song: 'Digital Love - Daft Punk',
      isPlaying: true,
      track: '42',
    });
    // The album's id is the one an @album pin carries, read back the same.
    expect('album' in music && albumKeyOfPinId(String(music.album))).toBe(
      'daft punk|discovery',
    );
    expect(music.note).toContain('never ask which');
  });

  it('gives a song another program plays no id, and says to listen', () => {
    const music = soundMusic(
      {
        key: 'system:spotify:digital love:daft punk',
        title: 'Digital Love',
        artist: 'Daft Punk',
        source: 'system',
      },
      true,
    );
    expect(music).not.toHaveProperty('track');
    expect(music).not.toHaveProperty('album');
    expect(music.note).toContain('listen_live');
  });

  it('gives a Karaoke song the id its pin would carry', () => {
    const music = soundMusic(
      { key: 'karaoke:7', title: 'Song', source: 'karaoke' },
      false,
    );
    const track = 'track' in music ? music.track : undefined;
    expect(track).toBeTruthy();
    expect(
      songOfPin({ kind: 'karaoke', name: 'Song', id: String(track) }),
    ).toMatchObject({ key: 'karaoke:7' });
    expect(music.note).toMatch(/^Paused/);
  });

  it('says plainly when nothing plays', () => {
    expect(soundMusic(undefined, false)).toEqual({
      note: expect.stringContaining('Nothing plays'),
    });
  });
});

describe("main's part", () => {
  const track = (id: string) =>
    id === '42'
      ? {
          id,
          file: 'x.flac',
          title: 'Digital Love',
          album: 'Discovery',
          genre: 'House',
          year: 2001,
        }
      : undefined;

  it("adds the Library's album name, genre and year beside the song", () => {
    const read = withLibraryTags(
      { rackOn: true, music: soundMusic(LIBRARY_SONG, true) },
      track,
    );
    expect(read).toMatchObject({
      rackOn: true,
      music: {
        track: '42',
        albumName: 'Discovery',
        genre: 'House',
        year: 2001,
      },
    });
  });

  it('leaves a reading with no Library song as it came', () => {
    const read = { music: { note: 'Nothing plays' } };
    expect(withLibraryTags(read, track)).toBe(read);
    // The control: an unknown id adds nothing either.
    const unknown = { music: { track: '9' } };
    expect(withLibraryTags(unknown, track)).toBe(unknown);
  });
});
