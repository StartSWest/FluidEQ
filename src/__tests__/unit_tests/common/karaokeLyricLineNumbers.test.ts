/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The reference lyrics copied numbered, translated elsewhere, and pasted back
 * with their numbers (Ivan, 2026-11-29): the numbers are read past, never
 * laid over the timing as words.
 */
import {
  IKaraokeMakerLine,
  numberedLyricsText,
  seedKaraokeTranslation,
  withoutLyricLineNumbers,
} from '../../../common/karaoke/makerProject';

const lyricLine = (
  id: string,
  text: string,
  startMs: number,
): IKaraokeMakerLine => ({
  id,
  kind: 'lyrics',
  startMs,
  endMs: startMs + 2_000,
  tokens: text.split(' ').map((word, index) => ({
    id: `${id}-w${index}`,
    text: word,
    startsWord: true,
    source: 'manual' as const,
  })),
});

const sectionLine = (id: string, text: string): IKaraokeMakerLine => ({
  id,
  kind: 'section',
  tokens: [{ id: `${id}-w0`, text, startsWord: true, source: 'manual' }],
});

const ORIGINAL: IKaraokeMakerLine[] = [
  sectionLine('s1', '[Verse]'),
  lyricLine('l1', 'I get up early', 0),
  lyricLine('l2', 'I check my messages', 2_000),
  sectionLine('s2', '[Chorus]'),
  lyricLine('l3', 'I feel fantastic', 4_000),
];

const wordsOf = (text: string) =>
  seedKaraokeTranslation(ORIGINAL, text, 'es').sheet?.lines.map((line) =>
    line.tokens.map((token) => token.text).join(' '),
  );

describe('the reference lyrics copied numbered and pasted back', () => {
  it('copies each sung line under the number the column shows, headings as they are', () => {
    expect(
      numberedLyricsText([
        { text: '[Verse]' },
        { text: 'I get up early', number: 1 },
        { text: 'I check my messages', number: 2 },
      ]),
    ).toBe('[Verse]\n1. I get up early\n2. I check my messages');
  });

  // POSITIVE CONTROL: a plain translation lines up as it always did.
  it('lays a plain translation over the lines', () => {
    expect(
      wordsOf('Me levanto temprano\nReviso mis mensajes\nMe siento fantástico'),
    ).toEqual([
      '[Verse]',
      'Me levanto temprano',
      'Reviso mis mensajes',
      '[Chorus]',
      'Me siento fantástico',
    ]);
  });

  it('reads past the numbers a translation comes back with', () => {
    expect(
      wordsOf(
        '[Verso]\n1. Me levanto temprano\n2. Reviso mis mensajes\n[Coro]\n3. Me siento fantástico',
      ),
    ).toEqual([
      '[Verse]',
      'Me levanto temprano',
      'Reviso mis mensajes',
      '[Chorus]',
      'Me siento fantástico',
    ]);
  });

  it('reads the numbers however a translator writes them', () => {
    expect(withoutLyricLineNumbers('１．早起き\n２、メッセージ\n3) 最高')).toBe(
      '早起き\nメッセージ\n最高',
    );
    expect(withoutLyricLineNumbers('1 uno\n2: dos\n3.dos y tres')).toBe(
      'uno\ndos\ndos y tres',
    );
  });

  it('still reads it as numbered when one line lost its number', () => {
    expect(withoutLyricLineNumbers('1. uno\ndos\n3. tres')).toBe(
      'uno\ndos\ntres',
    );
  });

  it('leaves a song alone whose one line starts with a number', () => {
    const song = '99 problemas\npero ninguno es este';
    expect(withoutLyricLineNumbers(song)).toBe(song);
    // Numbers that do not count upwards are words, not line numbers.
    const counting = '3 2 1 despegue\nya nos vamos\n1 2 3 otra vez';
    expect(withoutLyricLineNumbers(counting)).toBe(counting);
  });
});
