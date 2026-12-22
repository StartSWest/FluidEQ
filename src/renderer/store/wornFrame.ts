/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ILookPack } from '../../common/lookPack';
import { themeFrameAttributes, themeFrameCss } from './lookPackFrameCss';
import { takePackPictures } from './packPictureUrls';

/**
 * The worn theme's frame on the document (`ThemeRails.scss`, read through
 * `--frame-*` and the root's `data-frame-*`): drawn while the account has
 * the theme and the theme names a frame, and gone the moment it does not,
 * or another theme or the window's own frame takes its place.
 */

const SHEET_ID = 'look-pack-theme-frame';
/** Every attribute this module may put on the root, taken off together. */
const ATTRIBUTES = [
  'themeFrame',
  'frameHeader',
  'frameHeaderScreens',
  'frameBar',
  'frameBarScreen',
  'frameTabs',
  'frameLit',
  'frameName',
  'frameRim',
  'frameFitting',
  'frameDrawn',
  'frameJoined',
  'frameSides',
  'framePageBand',
] as const;

let drawn: string | undefined;
/**
 * Gives back the pictures the sheet points at, which the theme's name in the
 * title bar reads too (`wornThemeName.ts`): held for as long as the frame is drawn.
 */
let release: (() => void) | undefined;

export default function drawThemeFrame(pack: ILookPack | undefined) {
  if (typeof document === 'undefined') {
    return;
  }
  const frame = pack?.theme?.frame;
  const next = pack && frame ? `${pack.id}@${pack.version}` : undefined;
  if (next === drawn) {
    return;
  }
  drawn = next;
  const root = document.documentElement;
  ATTRIBUTES.forEach((name) => {
    delete root.dataset[name];
  });
  let sheet = document.getElementById(SHEET_ID);
  if (!pack || !frame) {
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
  // The variables before the root names any shape, so no part is seen
  // half dressed.
  const pictures = takePackPictures(pack);
  sheet.textContent = themeFrameCss(frame, pictures.urls);
  release?.();
  release = pictures.release;
  Object.entries(themeFrameAttributes(frame)).forEach(([name, value]) => {
    root.dataset[name] = value;
  });
  root.dataset.themeFrame = pack.id;
}
