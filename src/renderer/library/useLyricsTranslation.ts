/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, useMemo } from 'react';
import type { ILyricsLine, ILyricsWord } from '../../common/library/lyrics';
import type { ILibraryTrack } from '../../common/library/types';
import { KARAOKE_ORIGINAL_LANGUAGE } from '../../common/karaoke/makerProject';
import { alignKaraokeTranslation } from '../../common/karaoke/songTranslations';
import {
  groupKaraokeTokensIntoWords,
  karaokeVisualWordDisplayText,
} from '../karaoke/karaokeLyricText';
import { useSongLanguageChoice } from '../karaoke/songLanguageChoice';
import { useKaraokeSongTranslations } from '../karaoke/songTranslationsStore';
import { karaokeSongKeyOfTrack } from './libraryToKaraoke';

export interface ILyricsTranslation {
  /** The value that means the song as recorded. */
  originalLanguage: string;
  /** Every language with at least one line under these lines. */
  languages: { language: string }[];
  /** The language on show: `originalLanguage` for the song as recorded. */
  language: string;
  choose: (language: string) => void;
  /** Each line in the language on show, by the line itself; undefined while
   * the song is shown as recorded. */
  shownOf?: ReadonlyMap<ILyricsLine, ILyricsShownLine>;
}

/** A line in another language: its words, lit as they are sung where every
 * one is timed, and the whole line as text. */
export interface ILyricsShownLine {
  text: string;
  words?: ILyricsWord[];
}

/**
 * The Lyrics tab's language - the chosen one shown as the line itself, lit
 * as it is sung, with the original small under it, as on the stage: the
 * languages the Karaoke Maker keeps
 * for this song (`songTranslationsStore.ts`), each laid under the tab's own
 * lines by when they start — a Library file carries no line ids — and the
 * song's kept choice of which one shows (`songLanguageChoice.ts`), the same
 * choice the Karaoke stage reads, so the two show the song alike.
 */
export const useLyricsTranslation = (
  track: ILibraryTrack,
  lines: readonly ILyricsLine[],
): ILyricsTranslation => {
  const songKey = karaokeSongKeyOfTrack(track);
  const translations = useKaraokeSongTranslations(songKey);
  const [chosen, chooseKept] = useSongLanguageChoice(songKey);
  const originalLanguage =
    translations?.originalLanguage ?? KARAOKE_ORIGINAL_LANGUAGE;

  const aligned = useMemo(() => {
    if (translations === undefined) {
      return [];
    }
    const targets = lines.flatMap((line, index) =>
      line.text === '' ? [] : [{ key: String(index), startMs: line.timeMs }],
    );
    return translations.sheets.flatMap((sheet) => {
      const partners = alignKaraokeTranslation(
        targets,
        sheet,
        translations.startsById,
      );
      return partners.size ? [{ language: sheet.language, partners }] : [];
    });
  }, [lines, translations]);

  const shown = aligned.find((entry) => entry.language === chosen);
  const language = shown?.language ?? originalLanguage;

  const shownOf = useMemo(() => {
    if (shown === undefined) {
      return undefined;
    }
    const byLine = new Map<ILyricsLine, ILyricsShownLine>();
    shown.partners.forEach((partner, key) => {
      const line = lines[Number(key)];
      if (line === undefined || partner.kind === 'section') {
        return;
      }
      // The words joined as the stage paints them, each lit at the time the
      // Maker seeded it with inside the line.
      const visual = groupKaraokeTokensIntoWords(partner.tokens);
      const words = visual.map((word, index) => ({
        timeMs: word.tokens[0]?.startMs ?? line.timeMs,
        text: karaokeVisualWordDisplayText(word, index, visual[index - 1]),
      }));
      const text = words.map((word) => word.text).join('');
      if (text.trim() === '') {
        return;
      }
      byLine.set(line, {
        text,
        words: partner.tokens.every((token) => token.startMs !== undefined)
          ? words
          : undefined,
      });
    });
    return byLine;
  }, [lines, shown]);

  const choose = useCallback(
    (next: string) => chooseKept(next === originalLanguage ? undefined : next),
    [chooseKept, originalLanguage],
  );

  return {
    originalLanguage,
    languages: aligned,
    language,
    choose,
    shownOf,
  };
};
