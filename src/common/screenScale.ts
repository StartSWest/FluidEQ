/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * How large FluidEQ is drawn on the screen it stands on.
 *
 * A laptop's screen, a Mac's, gives a window 1440 pixels across where the
 * 2K monitor this was laid out on gives 1707, and every knob, switch and
 * margin took the same pixels on both: "on Mac all looks too big and no room
 * for the UI" (Ivan, 2026-12-10). So a screen smaller than that is drawn
 * smaller, by as much as it takes for the window to have the room it has
 * there, and never under four fifths. A 2K screen and anything wider is
 * drawn as it always was: "don't touch the 2K version, just the 1K".
 *
 * WORDS ARE NOT SHRUNK WITH IT ("we want proper font size, so it's standard,
 * not too tiny users cannot read"): the page's type is in rem, and the page
 * gives the rem back what the scale takes (`App.scss`), with a floor under
 * the smallest sizes (`_themeTokens.scss`).
 *
 * The width is the display's own, in the system's pixels - what `screen.width`
 * says in the page at any zoom, and `Display.bounds` in main - so both sides
 * reach the same answer without asking each other.
 */

/** A screen this wide has the room the app was laid out for. */
export const ROOMY_SCREEN_WIDTH = 1700;
/** However small the screen, never drawn smaller than this. */
export const SMALLEST_SCREEN_SCALE = 0.8;

export const screenScaleFor = (displayWidth: number): number =>
  !Number.isFinite(displayWidth) ||
  displayWidth <= 0 ||
  displayWidth >= ROOMY_SCREEN_WIDTH
    ? 1
    : Math.max(SMALLEST_SCREEN_SCALE, displayWidth / ROOMY_SCREEN_WIDTH);

/** A scale as one of Chromium's zoom levels, each a factor of 1.2. */
export const zoomLevelOf = (scale: number): number =>
  Math.log(scale) / Math.log(1.2);
