/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { ReactNode, useCallback, useMemo } from 'react';
import { readTextInk } from '../utils/theme';
import {
  IKaraokeLine,
  IKaraokeSong,
  IKaraokeToken,
} from '../../common/karaoke/types';
import { KARAOKE_ORIGINAL_LANGUAGE } from '../../common/karaoke/makerProject';
import { karaokeSongKeyOfId } from '../../common/karaoke/songTranslations';
import karaokeLanguageName from './karaokeLanguageName';
import { useSongLanguageChoice } from './songLanguageChoice';
import {
  clamp,
  groupKaraokeTokensIntoWords,
  karaokeVisualWordDisplayText,
  LYRIC_FONT_FAMILY,
} from './karaokeLyricText';

/**
 * The player's language: which one the words are sung in on screen, and the
 * quiet second row that carries the original under them.
 *
 * `useKaraokeLyricsTranslationSelection` and `karaokeLyricsTranslationOptions`
 * are the pure-derivation half — which sheet is selected, whether its row is
 * empty, the picker's own option list — pulled out of `KaraokeLyrics.tsx` so
 * that render component holds only the JSX and the draw loop, not the state
 * arithmetic behind them.
 *
 * A chosen language is the main text: its lines take the original's place on
 * the stage, big and lit word by word on the times the Maker seeded them with
 * over the original's own window (`seedKaraokeTranslation`), and the
 * original goes under each one, small (Ivan, 2026-11-29: "it needs to be the
 * main text and the original smaller below"). It used to be the other way
 * round, a small translation under the English, which put the language the
 * singer asked for in the type nobody can read while singing.
 *
 * `karaokeLyricsTranslationBudget` and `paintKaraokeLyricsTranslationLine`
 * below are the paint half of that second row: one quiet, line-level label,
 * never lit word by word — it is the reference, and what is being sung is
 * the row above it.
 *
 * The other half of that task's lesson is what this module exists to keep out
 * of `KaraokeLyrics.tsx`'s own draw loop: a second row of text is a budgeted
 * addition to the lane it sits under, never whatever height that lane
 * happened to have left over. `karaokeLyricsTranslationBudget` is the budget;
 * the caller adds its `rowHeight` to `rowSpacing` once per frame, before any
 * line is measured or placed, so every visible line's slot grows by the same
 * fixed amount regardless of which one is actually focused that frame.
 */

export interface IKaraokeLyricsTranslationSelection {
  /** `song.meta.language`, or the sentinel for a project that never declared
   * one. Never compared against directly elsewhere -- see the field's own
   * use below. */
  originalLanguage: string;
  translations: readonly { language: string; lines: IKaraokeLine[] }[];
  /** The song as the stage draws it: its own, or with the chosen language's
   * lines in the original's place (`karaokeSongInLanguage`). */
  shownSong: IKaraokeSong;
  /** The language the words are shown in -- `originalLanguage` means the
   * song as recorded, with no second row. Either the song's kept choice (`songLanguageChoice.ts`),
   * or, when `externalLanguage` was supplied, exactly that value. */
  translationLanguage: string;
  /** Keeps the song's choice, for every surface that shows its words.
   * Harmless when an `externalLanguage` is in effect -- this instance then
   * paints that one whatever is kept. */
  setTranslationLanguage: (language: string) => void;
  /** The selected sheet exists but has nothing paintable in it — no lines, or
   * only section markers and blanks: the row must say so rather than paint
   * nothing. */
  isSelectedTranslationEmpty: boolean;
  /** The original's words under each line shown in another language, by the
   * line's id. Undefined means no row this frame, and an empty sheet counts as none —
   * the caller reserves this row's height on the field being defined. Rebuilt
   * only when the selected sheet itself changes, not every frame: sixty times
   * a second across up to seven visible lines is a lot of token-joining for
   * text that only changes when the picker does. */
  translationTextById?: Map<string, string>;
}

/**
 * Which translation is showing, and everything derived from that choice.
 *
 * `externalLanguage`, when supplied, overrides the song's kept choice
 * entirely -- see `KaraokeLyrics.tsx`'s `translationLanguage` prop for
 * why an embedded preview needs this: its own picker is hidden, but the row
 * still has to paint whatever an *external* picker (the Maker's toolbar)
 * selected.
 */
export const useKaraokeLyricsTranslationSelection = (
  song: IKaraokeSong,
  externalLanguage?: string,
): IKaraokeLyricsTranslationSelection => {
  // Never compared against directly to detect the original: a project that
  // declares a language (every UltraStar import does) uses that real tag
  // instead, and this sentinel is only the fallback for one that never did.
  // Mirrors `KaraokeMakerToolbar.tsx`'s own `originalLanguage`.
  const originalLanguage = song.meta.language ?? KARAOKE_ORIGINAL_LANGUAGE;
  const translations = song.translations ?? [];
  // One choice per song, kept, and the same one wherever the song's words
  // are shown (`songLanguageChoice.ts`): keyed by the song, so a new song
  // reads its own choice in the same render that brings it, never one frame
  // of the previous song's language.
  const [chosenLanguage, chooseLanguage] = useSongLanguageChoice(
    karaokeSongKeyOfId(song.id),
  );
  // A kept language the song no longer carries shows the song as recorded.
  const pickedLanguage =
    chosenLanguage !== undefined &&
    translations.some((entry) => entry.language === chosenLanguage)
      ? chosenLanguage
      : originalLanguage;
  const setPickedLanguage = useCallback(
    (language: string) =>
      chooseLanguage(language === originalLanguage ? undefined : language),
    [chooseLanguage, originalLanguage],
  );
  const translationLanguage = externalLanguage ?? pickedLanguage;
  const activeTranslationSheet =
    translationLanguage === originalLanguage
      ? undefined
      : translations.find((entry) => entry.language === translationLanguage);
  const shownSong = useMemo(
    () =>
      activeTranslationSheet
        ? karaokeSongInLanguage(song, activeTranslationSheet)
        : song,
    [activeTranslationSheet, song],
  );
  const translationTextById = useMemo(() => {
    if (!activeTranslationSheet) {
      return undefined;
    }
    // Under the lines that are shown in the other language only: a line the
    // sheet has no partner for stays in the original, and a copy of it under
    // itself would be noise.
    const shownInLanguage = new Set(
      activeTranslationSheet.lines.map((line) => line.id),
    );
    const textById = karaokeLyricsTranslationTextById(
      song.lines.filter((line) => shownInLanguage.has(line.id)),
    );
    // Undefined rather than an empty Map. `KaraokeLyrics.tsx` budgets this
    // row's height on the map being *defined*, so a sheet whose lines are all
    // section markers, or all blank, grew every visible line's slot by a full
    // row with nothing painted in it — an emptier stage for no reason a reader
    // could name.
    return textById.size ? textById : undefined;
  }, [activeTranslationSheet, song.lines]);
  // A sheet with no lines at all and a sheet with nothing paintable in them
  // are the same thing to a reader: both need the row to say so rather than
  // silently show nothing.
  const isSelectedTranslationEmpty =
    activeTranslationSheet !== undefined && translationTextById === undefined;

  return {
    originalLanguage,
    translations,
    shownSong,
    translationLanguage,
    setTranslationLanguage: setPickedLanguage,
    isSelectedTranslationEmpty,
    translationTextById,
  };
};

/** From the first timed word's start to the last one's end. */
const timedSpan = (
  tokens: readonly IKaraokeToken[],
): { startMs: number; endMs: number } | undefined => {
  const starts = tokens.flatMap((token) =>
    token.startMs === undefined ? [] : [token.startMs],
  );
  const ends = tokens.flatMap((token) =>
    token.endMs === undefined ? [] : [token.endMs],
  );
  return starts.length && ends.length
    ? { startMs: Math.min(...starts), endMs: Math.max(...ends) }
    : undefined;
};

/**
 * A translated line's words, moved and scaled from the span they were
 * seeded over (the original's words, as the Maker had them) into the span
 * the original's words have on this stage. The two are the same whenever the
 * song's timing and the Maker's agree; when the player's timing won over a
 * shifted draft, the words would otherwise light before or after the line
 * they belong to is sung.
 */
const fitTokens = (
  tokens: readonly IKaraokeToken[],
  original: readonly IKaraokeToken[],
): IKaraokeToken[] => {
  const seeded = timedSpan(tokens);
  const target = timedSpan(original);
  if (!seeded || !target || target.endMs <= target.startMs) {
    return [...tokens];
  }
  const { startMs, endMs } = target;
  const from = seeded.startMs;
  const span = seeded.endMs - from;
  if (span <= 0 || (from === startMs && span === endMs - startMs)) {
    return [...tokens];
  }
  const scale = (endMs - startMs) / span;
  const place = (ms: number | undefined) =>
    ms === undefined ? undefined : startMs + (ms - from) * scale;
  return tokens.map((token) => ({
    ...token,
    startMs: place(token.startMs),
    endMs: place(token.endMs),
  }));
};

/**
 * The song with a language's lines in the original's place, each keeping the
 * original line's id and window — so which line is being sung, a press on a
 * line, the capture guide's line and the follow all go on exactly as they do
 * in the original — and its own words timed inside it (`fitTokens`). A line
 * the sheet has no words for stays as recorded, and section markers stay as
 * they are.
 */
export const karaokeSongInLanguage = (
  song: IKaraokeSong,
  sheet: { language: string; lines: readonly IKaraokeLine[] },
): IKaraokeSong => {
  const byId = new Map(sheet.lines.map((line) => [line.id, line]));
  return {
    ...song,
    lines: song.lines.map((line) => {
      const partner = line.kind === 'section' ? undefined : byId.get(line.id);
      return partner?.tokens.length
        ? {
            ...line,
            tokens: fitTokens(partner.tokens, line.tokens),
          }
        : line;
    }),
    meta: { ...song.meta, language: sheet.language },
  };
};

export interface IKaraokeLyricsTranslationOption {
  value: string;
  label: string;
  display: ReactNode;
}

/**
 * The picker's own option list: the original first, named by `originalLabel`
 * (the caller's own translated "As recorded" string, since this module has
 * no `t()` of its own), then every translation named by its endonym.
 */
export const karaokeLyricsTranslationOptions = (
  originalLanguage: string,
  translations: readonly { language: string }[],
  originalLabel: string,
): IKaraokeLyricsTranslationOption[] => [
  {
    value: originalLanguage,
    label: originalLabel,
    display: originalLabel,
  },
  ...translations.map((entry) => ({
    value: entry.language,
    label: karaokeLanguageName(entry.language),
    // `lang` so Chromium picks the right face per script: the Han characters
    // are not the same shapes drawn Chinese or Japanese.
    display: (
      <span lang={entry.language}>{karaokeLanguageName(entry.language)}</span>
    ),
  })),
];

/**
 * Mirrors `$weight-regular` (400) in `_theme.scss`. A canvas `font` string
 * takes a plain number, not a Sass variable, so this is the same scale
 * spelled for a context that cannot import it — and never past
 * `$weight-bold`, the ceiling this project measured at UI sizes before 800
 * and 900 turned into `Segoe UI Black`. The original row already reaches for
 * 720-900; staying at the scale's lightest weight is what makes this one read
 * as quieter rather than merely smaller.
 */
const TRANSLATION_FONT_WEIGHT = 400;

export interface IKaraokeLyricsTranslationBudget {
  /** This row's own font size, fixed for the frame — see the module doc. */
  fontSize: number;
  /** Clearance between the original line's own bottom edge and this row. */
  gap: number;
  /**
   * How much this frame's `rowSpacing` must grow by. Added once, outside the
   * per-line loop, so it is the same for every visible line regardless of
   * which one is focused — see the module doc comment.
   */
  rowHeight: number;
}

/**
 * Budgeted off the same `width`/`rowSpacing` the original lyric geometry
 * already scales by, never a literal painted for one particular pitch: a
 * resized window, or the reader's own text-size slider, changes this exactly
 * as it changes everything else in `KaraokeLyrics.tsx`.
 */
export const karaokeLyricsTranslationBudget = (
  width: number,
  rowSpacing: number,
  textScale: number,
): IKaraokeLyricsTranslationBudget => {
  // 10-13px: close to the original row's own smallest resting size
  // (12-17px, see KaraokeLyrics.tsx), which is what "as quiet as a line
  // already at rest" looks like. Always well under the original's focused
  // range (22-38px), so the two rows never compete for attention.
  const fontSize = clamp(width * 0.0105, 10, 13) * textScale;
  // 3-8px, a fraction of the row the lines already scale by — grows and
  // shrinks with the same 38-96px range `rowSpacing` is clamped to.
  const gap = clamp(rowSpacing * 0.08, 3, 8);
  return { fontSize, gap, rowHeight: gap + fontSize * 1.2 };
};

/**
 * Every translatable line's plain text, keyed by the id of the original line
 * it was seeded from — `song.ts` restamps each translated line with its
 * source's id on the way out, so a lookup here is the join.
 *
 * Section markers are excluded. They carry the same bracketed label in every
 * sheet, so a second copy of "[Chorus]" under the first would be noise, not a
 * translation.
 */
export const karaokeLyricsTranslationTextById = (
  lines: readonly IKaraokeLine[],
): Map<string, string> => {
  const textById = new Map<string, string>();
  lines.forEach((line) => {
    if (line.kind === 'section') {
      return;
    }
    const words = groupKaraokeTokensIntoWords(line.tokens);
    let text = '';
    words.forEach((word, index) => {
      text += karaokeVisualWordDisplayText(word, index, words[index - 1]);
    });
    if (text) {
      textById.set(line.id, text);
    }
  });
  return textById;
};

export interface IKaraokeLyricsTranslationLineInput {
  context: CanvasRenderingContext2D;
  /** Canvas width in CSS pixels, for centring and the overflow fit below. */
  width: number;
  /** The original line's own vertical centre this frame. */
  y: number;
  /**
   * The original line's own rendered font size this frame, after its
   * overflow fit — where this row starts is relative to what is actually on
   * screen above it, not to the budget's worst case.
   */
  originalFontSize: number;
  budget: IKaraokeLyricsTranslationBudget;
  /**
   * The original line's own fade — distance-from-centre, entrance, both —
   * reused so the translation dims and enters with the line it belongs to.
   */
  alpha: number;
  text: string;
}

/**
 * One translated line, line-level and unhighlighted — see the module doc for
 * why. Horizontally centred on its own measured width, independent of where
 * the original text starts: a translation is routinely a different length
 * than the words above it, and anchoring it to the original's own left edge
 * would put it off-centre under its own line.
 */
export const paintKaraokeLyricsTranslationLine = ({
  context,
  width,
  y,
  originalFontSize,
  budget,
  alpha,
  text,
}: IKaraokeLyricsTranslationLineInput): void => {
  if (!text || alpha <= 0) {
    return;
  }
  context.save();
  context.globalAlpha = alpha;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = readTextInk();
  let { fontSize } = budget;
  context.font = `${TRANSLATION_FONT_WEIGHT} ${fontSize}px ${LYRIC_FONT_FAMILY}`;
  const textWidth = context.measureText(text).width;
  // Matches the original line's own overflow fit in KaraokeLyrics.tsx: shrink
  // to the available width rather than clip mid-word. The vertical placement
  // below stays keyed to `budget.fontSize`, not this shrunk value, so a long
  // translation never nudges this row's own height and drifts it against the
  // next line.
  const availableWidth = Math.max(1, width - 40);
  if (textWidth > availableWidth) {
    fontSize = Math.max(1, fontSize * (availableWidth / textWidth));
    context.font = `${TRANSLATION_FONT_WEIGHT} ${fontSize}px ${LYRIC_FONT_FAMILY}`;
  }
  // 0.68 is the original line's own half-height, the same fraction
  // KaraokeLyrics.tsx already uses to size that line's hit region
  // (`y - fontSize * 0.68` / `y + fontSize * 0.68`) -- reused here rather
  // than re-derived, so this row starts exactly where that hit region ends.
  // 0.6 is this row's own half-height, at `textBaseline: 'middle'`.
  const translationY =
    y + originalFontSize * 0.68 + budget.gap + budget.fontSize * 0.6;
  context.fillText(text, width / 2, translationY);
  context.restore();
};
