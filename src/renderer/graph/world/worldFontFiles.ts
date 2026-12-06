/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TWorldFont } from 'common/sceneWorld';
import montserratItalicCyrillic from './fonts/montserrat/montserrat-italic-cyrillic.woff2';
import montserratItalicLatinExt from './fonts/montserrat/montserrat-italic-latin-ext.woff2';
import montserratItalicLatin from './fonts/montserrat/montserrat-italic-latin.woff2';
import montserratNormalCyrillic from './fonts/montserrat/montserrat-normal-cyrillic.woff2';
import montserratNormalLatinExt from './fonts/montserrat/montserrat-normal-latin-ext.woff2';
import montserratNormalLatin from './fonts/montserrat/montserrat-normal-latin.woff2';
import openSansItalicCyrillic from './fonts/open-sans/open-sans-italic-cyrillic.woff2';
import openSansItalicLatinExt from './fonts/open-sans/open-sans-italic-latin-ext.woff2';
import openSansItalicLatin from './fonts/open-sans/open-sans-italic-latin.woff2';
import openSansNormalCyrillic from './fonts/open-sans/open-sans-normal-cyrillic.woff2';
import openSansNormalLatinExt from './fonts/open-sans/open-sans-normal-latin-ext.woff2';
import openSansNormalLatin from './fonts/open-sans/open-sans-normal-latin.woff2';
import ebGaramondItalicCyrillic from './fonts/eb-garamond/eb-garamond-italic-cyrillic.woff2';
import ebGaramondItalicLatinExt from './fonts/eb-garamond/eb-garamond-italic-latin-ext.woff2';
import ebGaramondItalicLatin from './fonts/eb-garamond/eb-garamond-italic-latin.woff2';
import ebGaramondNormalCyrillic from './fonts/eb-garamond/eb-garamond-normal-cyrillic.woff2';
import ebGaramondNormalLatinExt from './fonts/eb-garamond/eb-garamond-normal-latin-ext.woff2';
import ebGaramondNormalLatin from './fonts/eb-garamond/eb-garamond-normal-latin.woff2';
import rokkittItalicLatinExt from './fonts/rokkitt/rokkitt-italic-latin-ext.woff2';
import rokkittItalicLatin from './fonts/rokkitt/rokkitt-italic-latin.woff2';
import rokkittNormalLatinExt from './fonts/rokkitt/rokkitt-normal-latin-ext.woff2';
import rokkittNormalLatin from './fonts/rokkitt/rokkitt-normal-latin.woff2';
import jetbrainsMonoItalicCyrillic from './fonts/jetbrains-mono/jetbrains-mono-italic-cyrillic.woff2';
import jetbrainsMonoItalicLatinExt from './fonts/jetbrains-mono/jetbrains-mono-italic-latin-ext.woff2';
import jetbrainsMonoItalicLatin from './fonts/jetbrains-mono/jetbrains-mono-italic-latin.woff2';
import jetbrainsMonoNormalCyrillic from './fonts/jetbrains-mono/jetbrains-mono-normal-cyrillic.woff2';
import jetbrainsMonoNormalLatinExt from './fonts/jetbrains-mono/jetbrains-mono-normal-latin-ext.woff2';
import jetbrainsMonoNormalLatin from './fonts/jetbrains-mono/jetbrains-mono-normal-latin.woff2';
import oswaldNormalCyrillic from './fonts/oswald/oswald-normal-cyrillic.woff2';
import oswaldNormalLatinExt from './fonts/oswald/oswald-normal-latin-ext.woff2';
import oswaldNormalLatin from './fonts/oswald/oswald-normal-latin.woff2';

/**
 * Every font file words in a world are drawn with (`sceneWorldWords.ts`):
 * Google Fonts' own woff2 subsets of each family, variable from 400 to 700,
 * one file a style and a script, each with the characters it covers. Each
 * family's licence is beside its files (`fonts/<id>/OFL.txt`) and in
 * `assets/licenses/THIRD-PARTY-NOTICES.txt`.
 *
 * Only the `scene-fonts` worker script imports this, and its build inlines
 * every file as a data URL (`webpack.dspWorklet.ts`), so the fonts are never
 * fetched from anywhere and the world's own script carries none of them
 * (`worldFontsEntry.ts`).
 */
export interface IWorldFontFile {
  font: TWorldFont;
  style: 'normal' | 'italic';
  /** The characters it covers, as CSS writes a unicode-range. */
  unicodeRange: string;
  url: string;
}

export const WORLD_FONT_FILES: readonly IWorldFontFile[] = [
  {
    font: 'montserrat',
    style: 'italic',
    unicodeRange: 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116',
    url: montserratItalicCyrillic,
  },
  {
    font: 'montserrat',
    style: 'italic',
    unicodeRange:
      'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF',
    url: montserratItalicLatinExt,
  },
  {
    font: 'montserrat',
    style: 'italic',
    unicodeRange:
      'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
    url: montserratItalicLatin,
  },
  {
    font: 'montserrat',
    style: 'normal',
    unicodeRange: 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116',
    url: montserratNormalCyrillic,
  },
  {
    font: 'montserrat',
    style: 'normal',
    unicodeRange:
      'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF',
    url: montserratNormalLatinExt,
  },
  {
    font: 'montserrat',
    style: 'normal',
    unicodeRange:
      'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
    url: montserratNormalLatin,
  },
  {
    font: 'open-sans',
    style: 'italic',
    unicodeRange: 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116',
    url: openSansItalicCyrillic,
  },
  {
    font: 'open-sans',
    style: 'italic',
    unicodeRange:
      'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF',
    url: openSansItalicLatinExt,
  },
  {
    font: 'open-sans',
    style: 'italic',
    unicodeRange:
      'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
    url: openSansItalicLatin,
  },
  {
    font: 'open-sans',
    style: 'normal',
    unicodeRange: 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116',
    url: openSansNormalCyrillic,
  },
  {
    font: 'open-sans',
    style: 'normal',
    unicodeRange:
      'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF',
    url: openSansNormalLatinExt,
  },
  {
    font: 'open-sans',
    style: 'normal',
    unicodeRange:
      'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
    url: openSansNormalLatin,
  },
  {
    font: 'eb-garamond',
    style: 'italic',
    unicodeRange: 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116',
    url: ebGaramondItalicCyrillic,
  },
  {
    font: 'eb-garamond',
    style: 'italic',
    unicodeRange:
      'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF',
    url: ebGaramondItalicLatinExt,
  },
  {
    font: 'eb-garamond',
    style: 'italic',
    unicodeRange:
      'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
    url: ebGaramondItalicLatin,
  },
  {
    font: 'eb-garamond',
    style: 'normal',
    unicodeRange: 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116',
    url: ebGaramondNormalCyrillic,
  },
  {
    font: 'eb-garamond',
    style: 'normal',
    unicodeRange:
      'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF',
    url: ebGaramondNormalLatinExt,
  },
  {
    font: 'eb-garamond',
    style: 'normal',
    unicodeRange:
      'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
    url: ebGaramondNormalLatin,
  },
  {
    font: 'rokkitt',
    style: 'italic',
    unicodeRange:
      'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF',
    url: rokkittItalicLatinExt,
  },
  {
    font: 'rokkitt',
    style: 'italic',
    unicodeRange:
      'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
    url: rokkittItalicLatin,
  },
  {
    font: 'rokkitt',
    style: 'normal',
    unicodeRange:
      'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF',
    url: rokkittNormalLatinExt,
  },
  {
    font: 'rokkitt',
    style: 'normal',
    unicodeRange:
      'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
    url: rokkittNormalLatin,
  },
  {
    font: 'jetbrains-mono',
    style: 'italic',
    unicodeRange: 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116',
    url: jetbrainsMonoItalicCyrillic,
  },
  {
    font: 'jetbrains-mono',
    style: 'italic',
    unicodeRange:
      'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF',
    url: jetbrainsMonoItalicLatinExt,
  },
  {
    font: 'jetbrains-mono',
    style: 'italic',
    unicodeRange:
      'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
    url: jetbrainsMonoItalicLatin,
  },
  {
    font: 'jetbrains-mono',
    style: 'normal',
    unicodeRange: 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116',
    url: jetbrainsMonoNormalCyrillic,
  },
  {
    font: 'jetbrains-mono',
    style: 'normal',
    unicodeRange:
      'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF',
    url: jetbrainsMonoNormalLatinExt,
  },
  {
    font: 'jetbrains-mono',
    style: 'normal',
    unicodeRange:
      'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
    url: jetbrainsMonoNormalLatin,
  },
  {
    font: 'oswald',
    style: 'normal',
    unicodeRange: 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116',
    url: oswaldNormalCyrillic,
  },
  {
    font: 'oswald',
    style: 'normal',
    unicodeRange:
      'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF',
    url: oswaldNormalLatinExt,
  },
  {
    font: 'oswald',
    style: 'normal',
    unicodeRange:
      'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
    url: oswaldNormalLatin,
  },
];
