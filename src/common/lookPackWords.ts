/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { refuseSilently, type TLookRefuse } from './lookPackRefuse';

/**
 * A THEME'S OWN WORDS, AND HOW MUCH OF ITS MATERIAL MAY STAND UNDER THEM
 * (Ivan, 2026-12-22: "improve the engine to remove those limitation talking
 * about the theme not just the graph but all windows").
 *
 * A theme's surfaces showed a third of their material at most
 * (`MAX_SURFACE_STRENGTH`), whatever it was: the words on them are the
 * window's, made for the window's own colour, and nothing in a pack said what
 * they would stand on. Twenty-five of the forty-one themes stood within a
 * hair of that limit. So a surface may now say it: `hardest`, the colour in
 * its material its words read worst on. Where the window's three inks, or
 * the theme's own, stand 4.5:1 on that colour, the material may show whole;
 * anywhere else the limit is what it was, and so it is in an app that
 * predates both.
 *
 * The words never turn the window round: a dark window is written in light
 * ink and a light one in dark, as every surface, menu and control in it
 * expects.
 */

/**
 * The most a theme's layers show through a surface that does not say what its
 * words stand on. The app lays the surface's own colour back over them at the
 * rest, so text keeps the contrast the window's own colours give it, whatever
 * a pack paints: a white texture on a dark window lifts it by a third at most.
 */
export const MAX_SURFACE_STRENGTH = 0.35;

/** The window's three inks, from its first words to its quietest. */
export const WORD_NAMES = ['text', 'muted', 'faint'] as const;
export type TWordName = (typeof WORD_NAMES)[number];
export type IWords = Record<TWordName, string>;

export const WORD_SIDES = ['dark', 'light'] as const;
/** The window the words are written in: a dark one or a light one. */
export type TWordSide = (typeof WORD_SIDES)[number];

export type TThemeWords = Partial<Record<TWordSide, IWords>>;

/**
 * The window's own inks where a theme brings none: a dark window's as it
 * ships them (`themeInk.ts`), a light one's at the lightness it is given there
 * (`DARK_TEXT_LIGHTNESS`, `windowLight.ts`).
 */
export const WINDOW_WORDS: Record<TWordSide, IWords> = {
  dark: { text: '#ecf5fb', muted: '#d6e9f7', faint: '#bfd3e3' },
  light: { text: '#1b1b1b', muted: '#484848', faint: '#696969' },
};

/** What every word must stand on its ground at, WCAG's AA for small text. */
export const WORD_CONTRAST = 4.5;

const HEX = /^#[0-9a-f]{6}$/i;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const parseHex = (value: unknown): string | undefined =>
  typeof value === 'string' && HEX.test(value)
    ? value.toLowerCase()
    : undefined;

/** WCAG's relative luminance of `#rrggbb`. */
export const hexLuminance = (hex: string): number => {
  const [red, green, blue] = [1, 3, 5].map((at) => {
    const part = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

/** The contrast of two colours, 1 to 21. */
export const hexContrast = (one: string, other: string): number => {
  const [light, dark] = [hexLuminance(one), hexLuminance(other)].sort(
    (a, b) => b - a,
  );
  return (light + 0.05) / (dark + 0.05);
};

/** Light ink on a dark window, dark ink on a light one. */
const isOnSide = (words: IWords, side: TWordSide): boolean =>
  WORD_NAMES.every((name) =>
    side === 'dark'
      ? hexLuminance(words[name]) > 0.18
      : hexLuminance(words[name]) < 0.18,
  );

/** One side's three inks, all of them or none: a mix of a theme's and the window's reads as a mistake. */
export const parseSideWords = (
  value: unknown,
  side: TWordSide,
  at: string,
  refuse: TLookRefuse,
): IWords | undefined => {
  if (value === undefined) {
    return undefined;
  }
  if (!isRecord(value)) {
    refuse({ at, wrong: 'not-an-object' });
    return undefined;
  }
  WORD_NAMES.forEach((name) => {
    if (value[name] !== undefined && parseHex(value[name]) === undefined) {
      refuse({ at: `${at}.${name}`, wrong: 'not-a-colour' });
    }
  });
  const text = parseHex(value.text);
  const muted = parseHex(value.muted);
  const faint = parseHex(value.faint);
  if (text === undefined || muted === undefined || faint === undefined) {
    refuse({ at, wrong: 'incomplete' });
    return undefined;
  }
  const words = { text, muted, faint };
  if (!isOnSide(words, side)) {
    refuse({ at, wrong: 'wrong-side' });
    return undefined;
  }
  return words;
};

/** A theme's words, or none this app can write in. */
export const parseThemeWords = (
  value: unknown,
  refuse: TLookRefuse = refuseSilently,
): TThemeWords | undefined => {
  if (value === undefined) {
    return undefined;
  }
  if (!isRecord(value)) {
    refuse({ at: 'theme.words', wrong: 'not-an-object' });
    return undefined;
  }
  const words: TThemeWords = {};
  WORD_SIDES.forEach((side) => {
    const read = parseSideWords(
      value[side],
      side,
      `theme.words.${side}`,
      refuse,
    );
    if (read !== undefined) {
      words[side] = read;
    }
  });
  return Object.keys(words).length > 0 ? words : undefined;
};

/** What a surface's words are, for the material that would stand under them. */
export interface IMaterialWords {
  /** Every side of the window the theme is worn in: its own, or both. */
  sides: readonly TWordSide[];
  words?: TThemeWords;
}

/** The ink that reads worst on `hardest`, over every side it is written in. */
export const worstWordOn = (
  hardest: string,
  { sides, words }: IMaterialWords,
): { ink: TWordName; contrast: number } =>
  sides
    .flatMap((side) => {
      const inks = words?.[side] ?? WINDOW_WORDS[side];
      return WORD_NAMES.map((ink) => ({
        ink,
        contrast: hexContrast(inks[ink], hardest),
      }));
    })
    .reduce((worst, one) => (one.contrast < worst.contrast ? one : worst));

/** A surface with material of its own under the words, and what it says of it. */
export interface IWordGround {
  at: string;
  hardest?: string;
}

/**
 * Says of a theme's words which surfaces do not tell what they stand on. They
 * are written all the same, and moved to read on the worst such a surface
 * could hold (`themeWordsCss.ts`): white under light words, black under dark
 * ones. So a surface with no `hardest` costs the words their colour, which
 * their maker saw as cream come out white.
 */
export const sayUnmeasured = (
  words: TThemeWords | undefined,
  sides: readonly TWordSide[],
  grounds: readonly IWordGround[],
  refuse: TLookRefuse = refuseSilently,
) =>
  sides
    .filter((side) => words?.[side] !== undefined)
    .forEach((side) =>
      grounds
        .filter(({ hardest }) => hardest === undefined)
        .forEach(({ at }) =>
          refuse({ at: `theme.words.${side}`, wrong: 'no-hardest', on: at }),
        ),
    );

/**
 * How much of a surface's material shows: what the pack asks for where every
 * word reads on the hardest colour in it, and a third anywhere else.
 */
export const strengthWithin = (
  asked: number,
  hardest: string | undefined,
  on: IMaterialWords,
  at: string,
  refuse: TLookRefuse = refuseSilently,
): number => {
  if (asked <= MAX_SURFACE_STRENGTH) {
    return asked;
  }
  if (hardest === undefined) {
    refuse({ at, wrong: 'no-hardest', read: MAX_SURFACE_STRENGTH });
    return MAX_SURFACE_STRENGTH;
  }
  const { ink, contrast } = worstWordOn(hardest, on);
  if (contrast < WORD_CONTRAST) {
    refuse({
      at,
      wrong: 'words-unreadable',
      read: MAX_SURFACE_STRENGTH,
      contrast: Math.floor(contrast * 100) / 100,
      ink,
    });
    return MAX_SURFACE_STRENGTH;
  }
  return asked;
};
