/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ILookPack } from '../../common/lookPack';
import type { ISheetSkin, IThemeSheet } from '../../common/lookPackSheet';
import { takePackPictures } from './packPictureUrls';

/**
 * The worn theme's sheet on the document (`ThemeSheet.scss`, read through
 * `--sheet-*` and the root's `data-sheet-*`): the colours are the pack's
 * checked ones and the picture's address is the app's own, so nothing of the
 * pack reaches the sheet as text.
 */

const SHEET_ID = 'look-pack-theme-sheet';

const skinLines = (
  { ground, words, tile, line, mark, well, float, corner }: ISheetSkin,
  pictures: Readonly<Record<string, string>>,
): string =>
  [
    ['ground', ground],
    ['text', words.text],
    ['text-muted', words.muted],
    ['text-faint', words.faint],
    [
      'tile',
      tile
        ? `url("${pictures[tile.picture]}") 0 0 / ${tile.width}px ${tile.height}px`
        : 'none',
    ],
    ['line', line],
    ['mark', mark],
    ['well', well],
    ['float', float],
    ['corner', corner ?? 'transparent'],
  ]
    .map(([name, value]) => `--sheet-${name}: ${value};`)
    .join(' ');

/** The sheet's sides: a window whose ink it has no skin for wears none. */
export const themeSheetCss = (
  { dark, light }: IThemeSheet,
  pictures: Readonly<Record<string, string>>,
): string =>
  [
    dark &&
      `:root[data-theme-sheet]:not([data-window-ink='dark']) { ${skinLines(dark, pictures)} }`,
    light &&
      `:root[data-theme-sheet][data-window-ink='dark'] { ${skinLines(light, pictures)} }`,
  ]
    .filter(Boolean)
    .join('\n');

let drawn: string | undefined;
let release: (() => void) | undefined;

export default function drawThemeSheet(pack: ILookPack | undefined) {
  if (typeof document === 'undefined') {
    return;
  }
  const recipe = pack?.theme?.sheet;
  const next = pack && recipe ? `${pack.id}@${pack.version}` : undefined;
  if (next === drawn) {
    return;
  }
  drawn = next;
  const root = document.documentElement;
  delete root.dataset.themeSheet;
  delete root.dataset.sheetSet;
  delete root.dataset.sheetSides;
  let sheet = document.getElementById(SHEET_ID);
  if (!pack || !recipe) {
    sheet?.remove();
    release?.();
    release = undefined;
    return;
  }
  if (!sheet) {
    sheet = document.createElement('style');
    sheet.id = SHEET_ID;
    document.head.append(sheet);
  }
  // The variables before the root says there is a sheet, so that no control
  // is seen drawn in a line that is not there yet.
  const pictures = takePackPictures(pack);
  sheet.textContent = themeSheetCss(recipe, pictures.urls);
  release?.();
  release = pictures.release;
  if (recipe.set) {
    root.dataset.sheetSet = recipe.set;
  }
  root.dataset.sheetSides = [recipe.dark && 'dark', recipe.light && 'light']
    .filter(Boolean)
    .join(' ');
  root.dataset.themeSheet = pack.id;
}
