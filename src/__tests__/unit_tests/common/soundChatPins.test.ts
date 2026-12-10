/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * References pinned to a message of the sound chat: when an `@` in the box
 * is one being typed, what it may mean, and the line the pins travel as.
 */
import {
  SOUND_PINS_MAX,
  mentionAtEnd,
  pinKindsFor,
  pinsLine,
  withPin,
  withPins,
  withoutMention,
  isPinnedSong,
  albumPinId,
  albumKeyOfPinId,
} from 'common/soundChat/soundPins';

describe('an @ in the box', () => {
  it('is one being typed only at the end, after a space or at the start', () => {
    expect(mentionAtEnd('@')).toBe('');
    expect(mentionAtEnd('warmer, like @lib')).toBe('lib');
    expect(mentionAtEnd('@library-sound')).toBe('library-sound');
    // An address, or an @ already left behind, is the member's own words.
    expect(mentionAtEnd('mail me at me@home')).toBeUndefined();
    expect(mentionAtEnd('@library and then')).toBeUndefined();
    expect(mentionAtEnd('no at sign')).toBeUndefined();
  });

  it('comes off the words when a pin is made of it', () => {
    expect(withoutMention('warmer, like @lib')).toBe('warmer, like ');
    expect(withoutMention('@preset')).toBe('');
    expect(withoutMention('nothing to take')).toBe('nothing to take');
  });

  it('means the kinds its letters begin, and every kind with none', () => {
    expect(pinKindsFor('')).toHaveLength(8);
    expect(pinKindsFor('output')).toEqual(['output']);
    expect(pinKindsFor('album')).toEqual(['album']);
    expect(pinKindsFor('current')).toEqual(['playing']);
    expect(pinKindsFor('library-sound')).toEqual(['library']);
    expect(pinKindsFor('presets')).toEqual(['preset']);
    expect(pinKindsFor('s')).toEqual(['library', 'genre', 'sound']);
    expect(pinKindsFor('zzz')).toEqual([]);
  });
});

describe('the pins of a message', () => {
  it('go as its first line, each as the member wrote it', () => {
    expect(
      withPins(
        [
          { kind: 'library', name: 'Peg — Steely Dan' },
          { kind: 'preset', name: 'Classic Rock' },
        ],
        'warmer than this',
      ),
    ).toBe(
      '@song "Peg — Steely Dan"  @preset "Classic Rock"\n\nwarmer than this',
    );
    expect(withPins([], 'just words')).toBe('just words');
  });

  it('cannot end their own quotes or run over a line', () => {
    expect(pinsLine([{ kind: 'sound', name: 'the "big"\nroom' }])).toBe(
      '@sound "the \'big\' room"',
    );
  });

  it('are never the same one twice, an empty one, or more than a few', () => {
    const one = withPin([], { kind: 'artist', name: 'Steely Dan' });
    expect(withPin(one, { kind: 'artist', name: 'steely dan' })).toEqual(one);
    expect(withPin(one, { kind: 'artist', name: '   ' })).toEqual(one);
    // The same name as another kind of thing is another reference.
    expect(withPin(one, { kind: 'sound', name: 'Steely Dan' })).toHaveLength(2);
    const many = Array.from({ length: 9 }, (_, index) => index).reduce(
      (pins, index) => withPin(pins, { kind: 'sound', name: `s${index}` }),
      one,
    );
    expect(many).toHaveLength(SOUND_PINS_MAX);
  });
});

describe('a reference stays the thing that was pinned', () => {
  it('names a Library song by its own id, and the output by no name', () => {
    expect(
      pinsLine([
        { kind: 'library', name: 'Peg — Steely Dan', id: 'a1b2-c3' },
        { kind: 'output', name: 'The output, as it sounds now' },
      ]),
    ).toBe('@song "Peg — Steely Dan" id:a1b2-c3  @output');
    // An id is one word of the line, whatever it was given as.
    expect(pinsLine([{ kind: 'library', name: 'Peg', id: 'a b"c' }])).toBe(
      '@song "Peg" id:abc',
    );
    expect(withPin([], { kind: 'library', name: 'Peg', id: 'x1' })).toEqual([
      { kind: 'library', name: 'Peg', id: 'x1' },
    ]);
  });

  it('knows the pinned song from the one that started after it', () => {
    const pinned = 'Storm the Sorrow — Epica';
    expect(
      isPinnedSong(pinned, { title: 'Storm the Sorrow', artist: 'Epica' }),
    ).toBe(true);
    // Written another way by the player, it is the same song.
    expect(
      isPinnedSong(pinned, { title: 'storm the sorrow', artist: 'EPICA' }),
    ).toBe(true);
    expect(isPinnedSong(pinned, { title: 'Storm the Sorrow' })).toBe(true);
    // The next song of the same artist is not it, nor the same title by another.
    expect(isPinnedSong(pinned, { title: 'Unleashed', artist: 'Epica' })).toBe(
      false,
    );
    expect(
      isPinnedSong(pinned, { title: 'Storm the Sorrow', artist: 'Nightwish' }),
    ).toBe(false);
    expect(isPinnedSong('Peg', { title: 'Peg', artist: 'Steely Dan' })).toBe(
      true,
    );
    expect(isPinnedSong('', { title: 'Peg' })).toBe(false);
  });
});

describe('an album pinned by its id', () => {
  it('travels whole, whatever its name is made of', () => {
    // The Library's key: the album and its artist with a separator between.
    const key = `the very best of earth, wind & fire (remastered)${String.fromCharCode(31)}earth, wind & fire`;
    const word = albumPinId(key);
    expect(word).toMatch(/^x[0-9a-f]+$/);
    expect(pinsLine([{ kind: 'album', name: 'The Very Best', id: word }])).toBe(
      `@album "The Very Best" id:${word}`,
    );
    expect(albumKeyOfPinId(word)).toBe(key);
    expect(albumKeyOfPinId(albumPinId('ひまわり 2020'))).toBe('ひまわり 2020');
    // The control: written into the line as it is, the key lost its
    // spaces, its punctuation and its separator, and named no album.
    expect(pinsLine([{ kind: 'album', name: 'A', id: key }])).not.toContain(
      'earth, wind',
    );
    // Anything that is not such a word is taken as it came.
    expect(albumKeyOfPinId('plain-id')).toBe('plain-id');
  });
});
