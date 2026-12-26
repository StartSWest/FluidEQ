/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import shortcutLetter from 'renderer/utils/shortcutLetter';
import { pressesOf } from '../../../utils/letterPresses';

const LETTERS = [...'abcdefghijklmnopqrstuvwxyz'];

const press = (key: string, code: string, altKey = false) =>
  shortcutLetter({ key, code, altKey });

it.each(LETTERS)('finds %s once on every keyboard', (letter) => {
  pressesOf(letter).forEach(({ layout, key, code, isIt }) => {
    // A Greek keyboard's Q types a semicolon, and no shortcut is a Q.
    const has = isIt && !(layout === 'Greek' && letter === 'q');
    expect([layout, code, press(key, code) === letter]).toEqual([
      layout,
      code,
      has,
    ]);
  });
});

// The control: the presses do include keys that must not be taken for the
// letter printed there.
it('is told of keys that type something else in the letter’s place', () => {
  expect(
    pressesOf('w')
      .filter(({ isIt }) => !isIt)
      .map(({ layout, key }) => [layout, key]),
  ).toEqual([
    ['AZERTY', 'z'],
    ['Dvorak', ','],
    ['bépo', 'é'],
  ]);
});

it('reads a capital as its letter, in either alphabet', () => {
  expect(press('W', 'KeyW')).toBe('w');
  expect(press('Ц', 'KeyW')).toBe('w');
});

it('is nothing for a key that is no letter’s', () => {
  expect(press('Escape', 'Escape')).toBeUndefined();
  expect(press('F1', 'F1')).toBeUndefined();
  expect(press(' ', 'Space')).toBeUndefined();
  expect(press('5', 'Digit5')).toBeUndefined();
  // Russian has letters off the letter keys: х and ъ on the brackets.
  expect(press('х', 'BracketLeft')).toBeUndefined();
  // A keyboard on the screen sends no place at all.
  expect(press('ц', '')).toBeUndefined();
});

it('does not take what Alt types for another alphabet', () => {
  // ⌥Z on a Mac's US keyboard is the Greek letter.
  expect(press('Ω', 'KeyZ', true)).toBeUndefined();
  expect(press('z', 'KeyZ', true)).toBe('z');
});
