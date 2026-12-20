/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The reference lyrics as they leave for a translator, and the numbers they
 * come back with.
 *
 * The Maker translates nothing itself (Ivan, 2026-11-29: "we are not about
 * integrating a model inside karaoke to translate, perhaps we can facilitate
 * the user to do it externally"). The reference column copies the song's
 * lines numbered as it shows them, so a translator or an AI keeps one line
 * per line and a pasted line can be checked against its number; the paste
 * then reads past those numbers, so a translation handed back numbered lines
 * up exactly as one handed back plain.
 */
import { isKaraokeSectionText } from '../sections';

/**
 * A line's number in front of its words: "12. ", the way the copy writes it,
 * or as a translation brings it back — full-width digits from a Chinese or
 * Japanese translator, a bracket, a colon or an ideographic comma instead of
 * the dot, or only a space.
 */
const LYRIC_LINE_NUMBER =
  /^\s*([0-9０-９]{1,4})(?:\s*[.．)）:：、]\s*|\s+)(?=\S)/u;

const FULL_WIDTH_ZERO = 0xff10;

/** The digits' value, full-width ones read as their ASCII twins. */
const numberValue = (digits: string): number =>
  Number(
    [...digits]
      .map((digit) => {
        const code = digit.codePointAt(0) ?? 0;
        return code >= FULL_WIDTH_ZERO
          ? String.fromCodePoint(code - FULL_WIDTH_ZERO + 48)
          : digit;
      })
      .join(''),
  );

/** The number a line starts with, or undefined for a line that has none. */
export const lyricLineNumberOf = (line: string): number | undefined => {
  const found = LYRIC_LINE_NUMBER.exec(line);
  return found ? numberValue(found[1]) : undefined;
};

/** How long the line's number runs, marker and gap included (0 for none). */
export const lyricLineNumberLength = (line: string): number =>
  LYRIC_LINE_NUMBER.exec(line)?.[0].length ?? 0;

export interface INumberedLyricRow {
  text: string;
  /** Undefined for a section heading, which is copied as it is. */
  number?: number;
}

/** The rows as the copy writes them: "12. words", a heading on its own. */
export const numberedLyricsText = (
  rows: readonly INumberedLyricRow[],
): string =>
  rows
    .map((row) =>
      row.number === undefined ? row.text : `${row.number}. ${row.text}`,
    )
    .join('\n');

const isLyricLine = (line: string): boolean =>
  line.trim() !== '' && !isKaraokeSectionText(line);

/**
 * The pasted text with each line's number taken off, when the paste is a
 * numbered one; otherwise the text exactly as it came.
 *
 * Numbered means every lyric line starts with a number, or the lines that do
 * count upwards (two at least): a translation that lost one line's number
 * still reads as numbered, while a song with one line beginning "99" is left
 * alone. A numbered section heading comes out of it a heading again.
 */
export const withoutLyricLineNumbers = (text: string): string => {
  const lines = text.split(/\r?\n/u);
  const lyricLines = lines.filter(isLyricLine);
  const numbers = lyricLines
    .map(lyricLineNumberOf)
    .filter((value): value is number => value !== undefined);
  const everyLine =
    lyricLines.length > 0 && numbers.length === lyricLines.length;
  const countsUp =
    numbers.length >= 2 &&
    numbers.every((value, index) => index === 0 || value > numbers[index - 1]);
  if (!everyLine && !countsUp) {
    return text;
  }
  return lines
    .map((line) =>
      isLyricLine(line) ? line.slice(lyricLineNumberLength(line)) : line,
    )
    .join('\n');
};
