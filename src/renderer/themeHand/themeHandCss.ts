/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  HAND_ICON_PLACES,
  type IHandPen,
  type IThemeHand,
  type THandFace,
  type THandIcons,
} from '../../common/lookPackHand';
import { lookColourCss } from '../../common/lookPackColour';
import { url } from '../store/surfaceLayerCss';
import { HAND_FACE_FILES, type THandRole } from './handFaces';

/**
 * A worn theme's hand as the sheet `ThemeHand.scss` reads: the faces it writes
 * with, and the pen or the strip its places are drawn by.
 *
 * NOTHING MOVES WHEN A THEME BRINGS A FACE. Each `@font-face` covers only the
 * characters it is for and never the space, so the window's own font stays
 * the one the line is laid out by (the first in the list that has a space):
 * a row keeps its height and its baseline whatever the face's own are, and a
 * number's unit is still written in the window's letter.
 */

/**
 * The digits, the signs, the point, the comma, and the k of a frequency, which
 * a slider's panel may print as a capital.
 */
const FIGURES = 'U+2B-2E, U+30-39, U+4B, U+6B, U+2212';
const LATIN =
  'U+21-7E, U+A1-FF, U+131, U+152-153, U+2013-2014, U+2018-201A, U+201C-201E, U+2026, U+2039-203A, U+20AC';
const CYRILLIC = 'U+401, U+410-44F, U+451';

/** The window's languages each script writes. */
const LATIN_LANGUAGES = ['en', 'es', 'de', 'fr', 'it', 'pt'];
const CYRILLIC_LANGUAGES = ['ru'];

/** What each place is called in the sheet, as the face's name and its variable. */
const nameOf = (role: THandRole) => `FluidEQ hand ${role}`;
const variableOf = (role: THandRole) =>
  `--hand-${role}: '${nameOf(role)}', var(--font-ui);`;

const faceCss = (
  role: THandRole,
  file: string,
  characters: string,
  size: number,
  system?: string,
): string =>
  // Any weight asked for is the one there is, never a bold made up from it.
  // Shown in the window's face until it is read, never as a gap. Its own
  // height counts for less than the window's font has: on a line as tall as
  // its text (`line-height: normal`) the tallest of the two decides.
  `@font-face { font-family: '${nameOf(role)}'; src: ${system === undefined ? '' : `local('${system}'), `}${url(file)}; font-weight: 1 1000; font-display: swap; size-adjust: ${size}%; ascent-override: 40%; descent-override: 8%; line-gap-override: 0%; unicode-range: ${characters}; }`;

const FIGURE_ROLES = ['caption', 'tight', 'dial'] as const;
const TITLE_ROLES = ['title', 'heading'] as const;

const numbersCss = (face: THandFace): string[] => {
  const { figures, size, system } = HAND_FACE_FILES[face];
  return [
    ...FIGURE_ROLES.map((role) =>
      faceCss(role, figures, FIGURES, size[role], system),
    ),
    `:root { ${FIGURE_ROLES.map(variableOf).join(' ')} }`,
  ];
};

/**
 * Titles only in a language the face can write whole: the Latin letters inside
 * a Japanese title came out half as large again as the words round them.
 */
const titlesCss = (face: THandFace): string[] => {
  const { latin, cyrillic, size, system } = HAND_FACE_FILES[face];
  const languages = [
    ...LATIN_LANGUAGES,
    ...(cyrillic === undefined ? [] : CYRILLIC_LANGUAGES),
  ];
  return [
    ...TITLE_ROLES.flatMap((role) => [
      faceCss(role, latin, LATIN, size[role], system),
      ...(cyrillic === undefined
        ? []
        : [faceCss(role, cyrillic, CYRILLIC, size[role], system)]),
    ]),
    // One by one: Chromium drops a whole rule over `:lang(en, es)`.
    `:root:is(${languages.map((language) => `:lang(${language})`).join(', ')}) { ${TITLE_ROLES.map(variableOf).join(' ')} }`,
  ];
};

const penCss = ({ width, nib, echo }: IHandPen): string[] => [
  ...(width === undefined ? [] : [`--hand-pen: ${width};`]),
  ...(nib === 'cut'
    ? ['--hand-pen-end: butt;', '--hand-pen-corner: miter;']
    : []),
  ...(echo === undefined
    ? []
    : [
        `--hand-pen-echo: drop-shadow(${echo.at[0]}px ${echo.at[1]}px 0 ${echo.colour === undefined ? 'currentColor' : lookColourCss(echo.colour)});`,
      ]),
];

const iconsCss = (
  icons: THandIcons,
  pictures: Record<string, string>,
): string[] => [
  ...(icons.size === undefined ? [] : [`--hand-icon-size: ${icons.size};`]),
  ...('pen' in icons
    ? penCss(icons.pen)
    : [
        `--hand-strip: ${url(pictures[icons.strip])};`,
        `--hand-strip-width: ${HAND_ICON_PLACES.length * 100}%;`,
      ]),
];

/** Which cell of the strip each place is drawn from. */
const cellsCss = (): string[] =>
  HAND_ICON_PLACES.map(
    (place, index) =>
      `.place-icon--${place} { --hand-cell: ${(index * 100) / (HAND_ICON_PLACES.length - 1)}%; }`,
  );

/** The sheet for a worn theme's hand. */
const themeHandCss = (
  { numbers, titles, icons }: IThemeHand,
  pictures: Record<string, string>,
): string =>
  [
    ...(numbers === undefined ? [] : numbersCss(numbers)),
    ...(titles === undefined ? [] : titlesCss(titles)),
    ...(icons === undefined
      ? []
      : [
          `:root { ${iconsCss(icons, pictures).join(' ')} }`,
          ...('strip' in icons ? cellsCss() : []),
        ]),
  ].join('\n');

export default themeHandCss;
