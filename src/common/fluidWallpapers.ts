/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Desktop wallpapers live in FluidWallpapers, not in FluidEQ (Ivan,
 * 2026-12-04: "never the wallpapers ... point somehow users to get
 * fluidwallpapers app if they want wallpapers"). Every place that sends a
 * listener there goes through these: one ask for whether the app is on this
 * computer, which picks the button's words, and one press that main turns
 * into the app or its download page.
 */

/** FluidWallpapers' download, on its own site. */
export const FLUIDWALLPAPERS_DOWNLOAD = 'https://fluidwallpapers.com/#download';

/**
 * FluidWallpapers' own link, registered by its installer: it opens the app on
 * its gallery. A fixed link, never one the window composes.
 *
 * It was `//desktop`, which is the app's Settings, on how every wallpaper
 * plays (Ivan, 2026-12-11: "the links are opening the app in settings instead
 * of in the gallery"). A FluidWallpapers from before it knew this one brings
 * its window forward and no more, as it does for any link it does not know.
 */
export const FLUIDWALLPAPERS_GALLERY_LINK = 'fluidwallpapers://gallery';

export const FLUIDWALLPAPERS_CHANNELS = {
  installed: 'fluidwallpapers-installed',
  open: 'fluidwallpapers-open',
  /** Whether a desktop background was playing here before they moved. */
  movedDue: 'fluidwallpapers-moved-due',
  /** That notice was answered, whichever way. */
  movedAnswered: 'fluidwallpapers-moved-answered',
} as const;
