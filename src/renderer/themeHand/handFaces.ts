/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { THandFace } from '../../common/lookPackHand';
import jostCyrillic from './faces/jost/jost-cyrillic.woff2';
import jostLatin from './faces/jost/jost-latin.woff2';
import manuscript from './faces/manuscript/manuscript.ttf';
import vt323Latin from './faces/vt323/vt323-latin.woff2';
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
 * - `tight`: the same where they stand elbow to elbow, and the side bar's
 *   reading in its narrow column: as wide as the window's own figures there,
 *   so the name beside it stays where it was.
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
 * Pixelify Sans (a 1 like a 7), Forum and Cinzel (a Q through the next word).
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
    size: { caption: 160, tight: 96, dial: 121, title: 129, heading: 100 },
  },
  jost: {
    figures: jostLatin,
    latin: jostLatin,
    cyrillic: jostCyrillic,
    size: { caption: 152, tight: 100, dial: 117, title: 125, heading: 100 },
  },
  // Caudex Bold, whose author keeps that name for his own file.
  manuscript: {
    figures: manuscript,
    latin: manuscript,
    size: { caption: 147, tight: 102, dial: 113, title: 125, heading: 100 },
  },
};
