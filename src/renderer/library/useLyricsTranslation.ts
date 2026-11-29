/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, useMemo } from 'react';
import type { ILyricsLine } from '../../common/library/lyrics';
import type { ILibraryTrack } from '../../common/library/types';
import { KARAOKE_ORIGINAL_LANGUAGE } from '../../common/karaoke/makerProject';
import { alignKaraokeTranslation } from '../../common/karaoke/songTranslations';
import { karaokeLyricsTranslationTextById } from '../karaoke/karaokeLyricsTranslation';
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
  /** Each line's translation in the language on show, by the line itself;
   * undefined while the song is shown as recorded. */
  textOf?: ReadonlyMap<ILyricsLine, string>;
}

/**
 * The Lyrics tab's second language: the languages the Karaoke Maker keeps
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

  const textOf = useMemo(() => {
    if (shown === undefined) {
      return undefined;
    }
    // Restamped by the line's place, so the Karaoke's own text rule (words
    // joined as the stage paints them, section markers left out) reads them.
    const byIndex = karaokeLyricsTranslationTextById(
      [...shown.partners].map(([key, line]) => ({ ...line, id: key })),
    );
    const byLine = new Map<ILyricsLine, string>();
    byIndex.forEach((text, key) => {
      const line = lines[Number(key)];
      if (line !== undefined) {
        byLine.set(line, text);
      }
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
    textOf,
  };
};
