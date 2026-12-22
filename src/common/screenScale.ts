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
 * A screen with more than a 2K one's 2560x1440 is drawn larger, by as much as
 * brings the window back to the room it has there: a 4K screen at Windows'
 * 100% showed every control at two thirds of its size in a sea of empty floor
 * ("prepared for 4K so it looks like 100%", Ivan, 2026-12-22). By the smaller
 * of its two sides, so an ultrawide, which is only wider, is left alone. At
 * Windows' 150% a 4K screen is a 2K one already, and nothing is asked.
 *
 * WORDS ARE NOT SHRUNK WITH IT ("we want proper font size, so it's standard,
 * not too tiny users cannot read"): the page's type is in rem, and the page
 * gives the rem back what the scale takes (`App.scss`), with a floor under
 * the smallest sizes (`_themeTokens.scss`).
 *
 * The size is the display's own, in the system's pixels - what `screen.width`
 * says in the page at any zoom, and `Display.bounds` in main - so both sides
 * reach the same answer without asking each other. The page only asks about a
 * smaller screen, by the width: what a larger one gets is all the zoom's.
 */

/** A screen this wide has the room the app was laid out for. */
export const ROOMY_SCREEN_WIDTH = 1700;
/** However small the screen, never drawn smaller than this. */
export const SMALLEST_SCREEN_SCALE = 0.8;
/** The 2K screen the app was laid out on: past both sides, it is drawn larger. */
export const LAID_OUT_SCREEN = { width: 2560, height: 1440 };
/** However large the screen, never drawn larger than this: a 5K one's. */
export const LARGEST_SCREEN_SCALE = 2;

export const screenScaleFor = (
  displayWidth: number,
  displayHeight = 0,
): number => {
  if (!Number.isFinite(displayWidth) || displayWidth <= 0) {
    return 1;
  }
  if (displayWidth < ROOMY_SCREEN_WIDTH) {
    return Math.max(SMALLEST_SCREEN_SCALE, displayWidth / ROOMY_SCREEN_WIDTH);
  }
  const larger = Math.min(
    displayWidth / LAID_OUT_SCREEN.width,
    displayHeight / LAID_OUT_SCREEN.height,
  );
  return larger > 1 ? Math.min(LARGEST_SCREEN_SCALE, larger) : 1;
};

/** A scale as one of Chromium's zoom levels, each a factor of 1.2. */
export const zoomLevelOf = (scale: number): number =>
  Math.log(scale) / Math.log(1.2);
