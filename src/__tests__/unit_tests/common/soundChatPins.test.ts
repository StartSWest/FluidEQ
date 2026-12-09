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
    expect(pinKindsFor('')).toHaveLength(6);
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

  it('follow @new when what is asked for is a new preset', () => {
    expect(withPins([], 'a warm seventies sound', true)).toBe(
      '@new\n\na warm seventies sound',
    );
    expect(
      withPins([{ kind: 'genre', name: 'Dub' }], 'for my speakers', true),
    ).toBe('@new  @genre "Dub"\n\nfor my speakers');
    // Unasked, a message is the member's words and nothing else.
    expect(withPins([], 'less bass', false)).toBe('less bass');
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
