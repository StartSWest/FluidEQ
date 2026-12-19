/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { parseMemberLookId } from './memberScenes';
import { PACK_ID } from './scenePackFields';
import { isPremiumLookId, packIdOfLook } from './scenePacks';

/**
 * The link that opens one scene in FluidWallpapers (Ivan, 2026-12-06: the
 * graph menu's "Want a scene on your desktop?" should open that scene there,
 * or the gallery). Main's alone: the window only names the look it is
 * playing, and this turns it into a link of exactly one of two forms, or
 * nothing — a string the window composed never reaches the system.
 *
 * The path word is FluidWallpapers' own — its items are wallpapers, and
 * "scene" is this app's word (agreed with its side, 2026-12-06), matched
 * there strictly, lowercase author id, one trailing slash at most:
 *
 * - an official scene: `fluidwallpapers://wallpaper/<pack>`
 * - a member's scene: `fluidwallpapers://wallpaper/<author>/<pack>`
 *
 * FluidWallpapers opens the scene's page, or its gallery for a scene it does
 * not list; a FluidWallpapers from before it knew this link opens its gallery
 * for any link it does not know, which is the same answer.
 */
export const fluidWallpapersSceneLink = (
  lookId: unknown,
): string | undefined => {
  if (typeof lookId !== 'string') {
    return undefined;
  }
  if (isPremiumLookId(lookId)) {
    const packId = packIdOfLook(lookId);
    return PACK_ID.test(packId)
      ? `fluidwallpapers://wallpaper/${packId}`
      : undefined;
  }
  const member = parseMemberLookId(lookId);
  return member
    ? `fluidwallpapers://wallpaper/${member.authorId.toLowerCase()}/${member.packId}`
    : undefined;
};

/** FluidWallpapers' gallery, for a scene it cannot be sent to. */
export const FLUIDWALLPAPERS_GALLERY_LINK = 'fluidwallpapers://open';
