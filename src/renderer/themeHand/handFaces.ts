/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { THandFace } from '../../common/lookPackHand';
import bubble from './faces/bubble/bubble.ttf';
import cockpitFigures from './faces/chakra-petch/cockpit-figures.ttf';
import chakraPetchLatin from './faces/chakra-petch/chakra-petch-latin.woff2';
import recitalFigures from './faces/dm-serif/recital-figures.ttf';
import dmSerifLatin from './faces/dm-serif/dm-serif-latin.woff2';
import jostCyrillic from './faces/jost/jost-cyrillic.woff2';
import jostLatin from './faces/jost/jost-latin.woff2';
import jukebox from './faces/jukebox/jukebox.ttf';
import libreCaslonLatin from './faces/libre-caslon/libre-caslon-latin.woff2';
import manuscript from './faces/manuscript/manuscript.ttf';
import marquee from './faces/marquee/marquee.ttf';
import consoleFigures from './faces/oswald/console-figures.ttf';
import oswaldCyrillic from './faces/oswald/oswald-cyrillic.woff2';
import oswaldLatin from './faces/oswald/oswald-latin.woff2';
import oxaniumLatin from './faces/oxanium/oxanium-latin.woff2';
import patrickHandLatin from './faces/patrick-hand/patrick-hand-latin.woff2';
import pencilFigures from './faces/patrick-hand/pencil-figures.ttf';
import chiselFigures from './faces/philosopher/chisel-figures.ttf';
import philosopherCyrillic from './faces/philosopher/philosopher-cyrillic.woff2';
import philosopherLatin from './faces/philosopher/philosopher-latin.woff2';
import varsity from './faces/varsity/varsity.ttf';
import vt323Latin from './faces/vt323/vt323-latin.woff2';
import wireless from './faces/wireless/wireless.ttf';
import brushFigures from './faces/zen-antique/brush-figures.ttf';
import zenAntiqueCyrillic from './faces/zen-antique/zen-antique-cyrillic.woff2';
import zenAntiqueLatin from './faces/zen-antique/zen-antique-latin.woff2';

/**
 * WHERE A THEME'S FACE IS WRITTEN, and how large in each place. The text round
 * it keeps the window's size: a face is made larger or smaller by its own
 * `size-adjust`, so a row stays as tall as it was and a unit beside a number
 * stays the word it was (`themeHandCss.ts`).
 *
 * - `caption`: a band's level and frequency, and the peak over the top wave.
 * - `tight`: that peak on a narrow bar, and the side bar's reading in its
 *   narrow column: as wide as the window's own figures there, so what stands
 *   beside them stays where it was.
 * - `dial`: the reading under a knob, in larger text to begin with.
 * - `title`: a pane's title. `heading`: an empty page's, already large.
 */
export const HAND_ROLES = [
  'caption',
  'tight',
  'dial',
  'title',
  'heading',
] as const;
export type THandRole = (typeof HAND_ROLES)[number];

export interface IHandFace {
  /**
   * A face the computer itself brings, worn where it is there in place of
   * the files below: the one a theme's pages are already lettered in
   * (Windows' Bahnschrift, a drawing office's DIN), which may not be shipped.
   * Everywhere else the files are worn, so nothing is ever left unwritten.
   */
  system?: string;
  /** The digits and their signs, every digit as wide as the next. */
  figures: string;
  /** The titles' letters; a script it does not have keeps the window's face. */
  latin: string;
  cyrillic?: string;
  /** Its size against the window's own text in each place, percent. */
  size: Record<THandRole, number>;
}

/**
 * Each face as its author publishes it (Google Fonts' own woff2 subsets), or
 * cut from the author's file where its digits differ in width
 * (`scripts/theme-faces/cut-face.mjs`). Each licence is beside its files
 * (`faces/<id>/OFL.txt`) and in `assets/licenses/THIRD-PARTY-NOTICES.txt`.
 *
 * Refused for reading badly at 10px, side by side: Handjet (a 0 like an 8),
 * Pixelify Sans (a 1 like a 7), Forum and Cinzel (a Q through the next word),
 * Architects Daughter (a 1 like an l), Marcellus (hairlines), and Playfair
 * Display, Zilla Slab and Berkshire Swash (digits that hang below the line).
 * Refused for its licence: Fredoka, whose author's repository has none.
 *
 * A new one's sizes are worked out from its own measures, so that it is as
 * tall and as wide as the first four in the same place: a caption's digit 1.06
 * em tall, unless "+12.5" is then wider than 4.18 em; "-8.4" 1.85 em wide in a
 * narrow column; a title's capitals 0.88 em tall, unless "Second output" is
 * then wider than 8 em.
 */
export const HAND_FACE_FILES: Record<THandFace, IHandFace> = {
  vt323: {
    figures: vt323Latin,
    latin: vt323Latin,
    size: { caption: 195, tight: 120, dial: 150, title: 156, heading: 100 },
  },
  'zen-antique': {
    figures: brushFigures,
    latin: zenAntiqueLatin,
    cyrillic: zenAntiqueCyrillic,
    size: { caption: 142, tight: 96, dial: 121, title: 129, heading: 100 },
  },
  jost: {
    figures: jostLatin,
    latin: jostLatin,
    cyrillic: jostCyrillic,
    size: { caption: 148, tight: 103, dial: 117, title: 125, heading: 100 },
  },
  // Caudex Bold, whose author keeps that name for his own file.
  manuscript: {
    figures: manuscript,
    latin: manuscript,
    size: { caption: 147, tight: 102, dial: 113, title: 125, heading: 100 },
  },
  // Josefin Sans SemiBold: a wooden set of the thirties.
  wireless: {
    figures: wireless,
    latin: wireless,
    size: { caption: 136, tight: 107, dial: 112, title: 120, heading: 95 },
  },
  // Limelight: a picture house of the twenties.
  marquee: {
    figures: marquee,
    latin: marquee,
    size: { caption: 118, tight: 87, dial: 97, title: 102, heading: 85 },
  },
  // Graduate: the letters sewn on a college jacket.
  varsity: {
    figures: varsity,
    latin: varsity,
    size: { caption: 131, tight: 92, dial: 108, title: 97, heading: 81 },
  },
  // Comfortaa Bold.
  bubble: {
    figures: bubble,
    latin: bubble,
    size: { caption: 130, tight: 96, dial: 107, title: 102, heading: 86 },
  },
  // Righteous.
  jukebox: {
    figures: jukebox,
    latin: jukebox,
    size: { caption: 132, tight: 89, dial: 109, title: 117, heading: 97 },
  },
  oswald: {
    figures: consoleFigures,
    latin: oswaldLatin,
    cyrillic: oswaldCyrillic,
    size: { caption: 128, tight: 116, dial: 102, title: 108, heading: 86 },
  },
  oxanium: {
    figures: oxaniumLatin,
    latin: oxaniumLatin,
    size: { caption: 147, tight: 103, dial: 120, title: 116, heading: 97 },
  },
  'chakra-petch': {
    figures: cockpitFigures,
    latin: chakraPetchLatin,
    size: { caption: 132, tight: 96, dial: 109, title: 115, heading: 96 },
  },
  philosopher: {
    figures: chiselFigures,
    latin: philosopherLatin,
    cyrillic: philosopherCyrillic,
    size: { caption: 140, tight: 101, dial: 116, title: 124, heading: 104 },
  },
  'libre-caslon': {
    figures: libreCaslonLatin,
    latin: libreCaslonLatin,
    size: { caption: 136, tight: 95, dial: 108, title: 106, heading: 89 },
  },
  'dm-serif': {
    figures: recitalFigures,
    latin: dmSerifLatin,
    size: { caption: 158, tight: 108, dial: 129, title: 125, heading: 104 },
  },
  'patrick-hand': {
    figures: pencilFigures,
    latin: patrickHandLatin,
    size: { caption: 158, tight: 115, dial: 126, title: 131, heading: 104 },
  },
  // Bahnschrift, and Jost where there is none: two stems of one width, open
  // counters, and within a hair of each other's measures.
  draughtsman: {
    system: 'Bahnschrift',
    figures: jostLatin,
    latin: jostLatin,
    cyrillic: jostCyrillic,
    size: { caption: 148, tight: 103, dial: 117, title: 106, heading: 100 },
  },
};
