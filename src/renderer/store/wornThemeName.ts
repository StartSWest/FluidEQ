/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { INameSkin } from '../../common/lookPackFrame';
import { ownedLookPack, useLookStore } from './lookStoreState';
import { heldPackPictures } from './packPictureUrls';
import { useWornLooks } from './wornLooks';

/** The worn theme's name in the title bar, for each window ink it dresses. */
export interface IWornThemeName {
  /** The direction its colours run, in degrees as CSS reads them (90 runs left to right). */
  angle: number;
  dark?: INameSkin;
  light?: INameSkin;
  /** The pack's pictures by name, as the frame's sheet holds them (`packPictureUrls.ts`). */
  pictures: Record<string, string>;
}

/** The name's colours ran left to right before a theme could turn them. */
const ALONG_THE_WORD = 90;

/**
 * What the worn theme makes of the name (`IThemeFrame.name`), or nothing:
 * with no theme, a theme with no frame, or one that says nothing of the
 * name's colours or picture, the name is the window's own. Read again when
 * the theme changes and when the Store's packs do, so a pack that arrives
 * after the window opens dresses the name at once.
 */
export const useWornThemeName = (): IWornThemeName | undefined => {
  const { theme } = useWornLooks();
  // Subscribed for its changes: the pack is read from the store's state.
  useLookStore();
  const pack = ownedLookPack(theme);
  const frame = pack?.theme?.frame;
  const dark = frame?.dark?.name;
  const light = frame?.light?.name;
  const drawn = (skin?: INameSkin) =>
    skin?.stops !== undefined || skin?.texture !== undefined;
  if (!pack || !frame || (!drawn(dark) && !drawn(light))) {
    return undefined;
  }
  return {
    angle: frame.name?.angle ?? ALONG_THE_WORD,
    ...(drawn(dark) ? { dark } : {}),
    ...(drawn(light) ? { light } : {}),
    // The frame's sheet, drawn before the window hears of the theme
    // (`wornFrame.ts`), holds them; none held yet is a name with no picture.
    pictures: heldPackPictures(pack) ?? {},
  };
};
