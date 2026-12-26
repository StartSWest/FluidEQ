/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  capText,
  saysAWord,
  type IKeyWriter,
  type TKeyboardLayout,
  type TKeyId,
} from './keyWriting';

/**
 * The keyboard the list of keys draws: every place of a compact one, with
 * what this layout types there on it.
 */

/** What a US keyboard types on the places that are not a letter or a digit. */
const US_CHARS: Record<TKeyId, string> = {
  Backquote: '`',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
};

/**
 * A key: its place and its width, in quarters of a letter's. The last column
 * is a quarter wider than letters are: its keys say words (RePág, Début).
 */
type TKey = readonly [id: TKeyId, quarters: number];
/** A line of keys; a bare number is that many quarters of nothing. */
type TLine = readonly (TKey | number)[];

const keys = (ids: string): TKey[] => ids.split(' ').map((id): TKey => [id, 4]);
const letters = (typed: string): TKey[] =>
  typed.split('').map((letter): TKey => [`Key${letter}`, 4]);

const TOP: readonly TLine[] = [
  [
    ['Escape', 4],
    3,
    ...keys('F1 F2 F3 F4'),
    2,
    ...keys('F5 F6 F7 F8'),
    3,
    ...keys('F9 F10 F11 F12'),
    1,
    ['Delete', 5],
  ],
  [
    ['Backquote', 4],
    ...'1234567890'.split('').map((digit): TKey => [`Digit${digit}`, 4]),
    ...keys('Minus Equal'),
    ['Backspace', 8],
    1,
    ['Home', 5],
  ],
  [
    ['Tab', 6],
    ...letters('QWERTYUIOP'),
    ...keys('BracketLeft BracketRight'),
    ['Backslash', 6],
    1,
    ['End', 5],
  ],
  [
    ['CapsLock', 7],
    ...letters('ASDFGHJKL'),
    ...keys('Semicolon Quote'),
    ['Enter', 9],
    1,
    ['PageUp', 5],
  ],
  [
    ['Shift', 9],
    ...letters('ZXCVBNM'),
    ...keys('Comma Period Slash'),
    ['Shift', 7],
    ['ArrowUp', 4],
    1,
    ['PageDown', 5],
  ],
];

const ARROWS: TLine = [
  ['ArrowLeft', 4],
  ['ArrowDown', 4],
  1,
  ['ArrowRight', 5],
];

const PC_FOOT: TLine = [
  ['Control', 5],
  ['Meta', 5],
  ['Alt', 5],
  ['Space', 25],
  ['AltGr', 6],
  ['Control', 6],
  ...ARROWS,
];
const MAC_FOOT: TLine = [
  ['Control', 5],
  ['Alt', 5],
  ['Meta', 6],
  ['Space', 25],
  ['Meta', 6],
  ['Alt', 5],
  ...ARROWS,
];

/** A key as it is drawn: where it stands in the grid and what it says. */
export interface IBoardKey {
  /** Its own name: two of a kind stand on one keyboard. */
  key: string;
  id: TKeyId;
  text: string;
  row: number;
  column: number;
  span: number;
}

const LATIN = /^[a-z]$/i;

const typedAt = (id: TKeyId, layout: TKeyboardLayout): string => {
  const letter = /^Key([A-Z])$/.exec(id)?.[1];
  const typed = layout?.get(id);
  // A keyboard of another alphabet has the Latin letters printed beside its
  // own, and they are what the list says: Ctrl W, not Ctrl Ц.
  if (letter !== undefined) {
    return typed !== undefined && LATIN.test(typed)
      ? typed.toUpperCase()
      : letter;
  }
  const digit = /^Digit(\d)$/.exec(id)?.[1];
  if (digit !== undefined) {
    return digit;
  }
  return typed?.toUpperCase() ?? US_CHARS[id] ?? id;
};

export const boardKeys = (
  writer: Pick<IKeyWriter, 't' | 'isMac' | 'layout'>,
): IBoardKey[] => {
  const { isMac, layout } = writer;
  const textOf = (id: TKeyId) =>
    saysAWord(id) || /^F\d+$/.test(id)
      ? capText(id, writer)
      : typedAt(id, layout);
  return [...TOP, isMac ? MAC_FOOT : PC_FOOT].flatMap((line, at) => {
    let column = 1;
    return line.flatMap((each): IBoardKey[] => {
      if (typeof each === 'number') {
        column += each;
        return [];
      }
      const [id, span] = each;
      const key = {
        key: `${id}-${column}`,
        id,
        text: textOf(id),
        row: at + 1,
        column,
        span,
      };
      column += span;
      return [key];
    });
  });
};
