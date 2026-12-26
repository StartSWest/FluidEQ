/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';
import type { ILookPack } from '../../common/lookPack';
import type { IThemeHand } from '../../common/lookPackHand';
import { takePackPictures } from '../store/packPictureUrls';
import { createFlagSetting } from '../utils/graphStorage';
import themeHandCss from './themeHandCss';

/**
 * The worn theme's hand on the document (`ThemeHand.scss`): there while the
 * account has the theme, the theme brings one and the listener has not asked
 * for the window's own letter, and gone the moment one of them is not so.
 */

const SHEET_ID = 'look-pack-theme-hand';

/** The theme's letter, or FluidEQ's own with the theme still on. */
const setting = createFlagSetting('fluideq.themeHand', true);

export const setThemeHandWorn = setting.set;
export const watchThemeHand = setting.subscribe;
export const useThemeHandWorn = (): boolean =>
  useSyncExternalStore(setting.subscribe, setting.get);

/** What the root says of a hand: each part it brings, for the parts that read it. */
const markOf = ({ numbers, titles, icons }: IThemeHand): string =>
  [
    ...(numbers === undefined ? [] : ['numbers']),
    ...(titles === undefined ? [] : ['titles']),
    ...(icons === undefined ? [] : ['pen' in icons ? 'pen' : 'strip']),
  ].join(' ');

let drawn: string | undefined;
let release: (() => void) | undefined;

export default function drawThemeHand(pack: ILookPack | undefined) {
  if (typeof document === 'undefined') {
    return;
  }
  const hand = setting.get() ? pack?.theme?.hand : undefined;
  const next = pack && hand ? `${pack.id}@${pack.version}` : undefined;
  if (next === drawn) {
    return;
  }
  drawn = next;
  const root = document.documentElement;
  const releaseLast = release;
  release = undefined;
  let sheet = document.getElementById(SHEET_ID);
  if (!pack || !hand) {
    delete root.dataset.themeHand;
    sheet?.remove();
    releaseLast?.();
    return;
  }
  if (!sheet) {
    sheet = document.createElement('style');
    sheet.id = SHEET_ID;
    document.head.append(sheet);
  }
  // Before the root names it, so no part is seen half dressed.
  const pictures = takePackPictures(pack);
  release = pictures.release;
  sheet.textContent = themeHandCss(hand, pictures.urls);
  releaseLast?.();
  root.dataset.themeHand = markOf(hand);
}
