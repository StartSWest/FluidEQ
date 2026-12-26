/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What a letter's shortcut sends on other keyboards, for the tests of
 * everything that answers one. `key` is what the layout types and `code` the
 * place pressed, named by the letter a US keyboard has there.
 */

interface ILayout {
  name: string;
  /** What `KeyA` to `KeyZ` type, in that order. */
  typed: readonly string[];
  /** The letters a Latin layout keeps at other places. */
  elsewhere?: Readonly<Record<string, string>>;
  isLatin: boolean;
}

const LAYOUTS: readonly ILayout[] = [
  { name: 'US', typed: [...'abcdefghijklmnopqrstuvwxyz'], isLatin: true },
  {
    name: 'AZERTY',
    typed: [...'qbcdefghijkl,noparstuvzxyw'],
    elsewhere: { m: 'Semicolon' },
    isLatin: true,
  },
  { name: 'QWERTZ', typed: [...'abcdefghijklmnopqrstuvwxzy'], isLatin: true },
  {
    name: 'Dvorak',
    typed: [...'axje.uidchtnmbrl', "'", ...'poygk,qf;'],
    elsewhere: { s: 'Semicolon', v: 'Period', w: 'Comma', z: 'Slash' },
    isLatin: true,
  },
  {
    // An é, an è and an à stand where US letters do, and one key types a
    // circumflex that waits for the next.
    name: 'bépo',
    typed: [...'akxipe,cdtsrq', "'", ...'ljbouèv.éy', 'Dead', 'à'],
    elsewhere: {
      f: 'Slash',
      g: 'Comma',
      h: 'Period',
      m: 'Quote',
      n: 'Semicolon',
      w: 'BracketRight',
      z: 'BracketLeft',
    },
    isLatin: true,
  },
  {
    // The i without its dot is where the US one is.
    name: 'Turkish',
    typed: [...'abcdefghıjklmnopqrstuvwxyz'],
    elsewhere: { i: 'Quote' },
    isLatin: true,
  },
  { name: 'Russian', typed: [...'фисвуапршолдьтщзйкыегмцчня'], isLatin: false },
  { name: 'Greek', typed: [...'αβψδεφγηιξκλμνοπ;ρστθωςχυζ'], isLatin: false },
  {
    // INSCRIPT: half its letters are vowel signs, marks and not letters.
    name: 'Hindi',
    typed: [
      ...['\u094B', '\u0935', '\u092E', '\u094D', '\u093E', '\u093F'],
      ...['\u0941', '\u092A', '\u0917', '\u0930', '\u0915', '\u0924'],
      ...['\u0938', '\u0932', '\u0926', '\u091C', '\u094C', '\u0940'],
      ...['\u0947', '\u0942', '\u0939', '\u0928', '\u0948', '\u0902'],
      ...['\u092C', '\u0946'],
    ],
    isLatin: false,
  },
];

export interface ILetterPress {
  layout: string;
  key: string;
  code: string;
  /** Whether it is that letter, or only the key at its US place. */
  isIt: boolean;
}

/**
 * Every keyboard's press of `letter`, and, where a Latin one has it at
 * another place, the press of what stands in its US place: that one types
 * something else, and answering it as well would give the shortcut two keys.
 */
export const pressesOf = (letter: string): readonly ILetterPress[] => {
  const place = letter.charCodeAt(0) - 'a'.charCodeAt(0);
  const code = `Key${letter.toUpperCase()}`;
  return LAYOUTS.flatMap(({ name, typed, elsewhere, isLatin }) => {
    const inPlace = { layout: name, key: typed[place], code };
    if (!isLatin || typed[place] === letter) {
      return [{ ...inPlace, isIt: true }];
    }
    const at = typed.indexOf(letter);
    return [
      {
        layout: name,
        key: letter,
        code: elsewhere?.[letter] ?? `Key${String.fromCharCode(65 + at)}`,
        isIt: true,
      },
      { ...inPlace, isIt: false },
    ];
  });
};
