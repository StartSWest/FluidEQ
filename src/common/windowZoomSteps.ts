/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TZoomKey } from './readingZoom';

/**
 * The listener's own zoom, as four named sizes (Ivan, 2026-12-16: "add some
 * steps never continuely zoom add some cool steps zoom 75% 100% 125% 150%").
 * Ctrl and +, − and 0 move between these same sizes and the main menu's Look
 * column picks one of them: one zoom, always on a named size. It rides on top
 * of what the screen calls for (`screenScale.ts`), so 100% is the size the
 * window is drawn at on that screen.
 */
export const ZOOM_STEPS = [75, 100, 125, 150] as const;

export type TZoomStep = (typeof ZOOM_STEPS)[number];

export const DEFAULT_ZOOM_STEP: TZoomStep = 100;

export const isZoomStep = (value: unknown): value is TZoomStep =>
  ZOOM_STEPS.some((step) => step === value);

/** Chromium's zoom is a level: a factor of 1.2 per level. */
const LEVEL_FACTOR = 1.2;

/** The Chromium zoom level that draws the window at `step` percent. */
export const levelOfZoomStep = (step: TZoomStep): number =>
  Math.log(step / 100) / Math.log(LEVEL_FACTOR);

/**
 * The size a level is nearest, by how large it draws: a zoom from before the
 * sizes were named — any half level of the old ramp, or one left in
 * Chromium's keeping — lands on the closest of the four.
 */
export const nearestZoomStep = (level: number): TZoomStep => {
  if (!Number.isFinite(level)) {
    return DEFAULT_ZOOM_STEP;
  }
  const percent = 100 * LEVEL_FACTOR ** level;
  return ZOOM_STEPS.reduce((best, step) =>
    Math.abs(step - percent) < Math.abs(best - percent) ? step : best,
  );
};

/** The size a zoom key moves to: the next one up or down, or back to 100%. */
export const zoomStepAfter = (step: TZoomStep, key: TZoomKey): TZoomStep => {
  if (key === 'reset') {
    return DEFAULT_ZOOM_STEP;
  }
  const at = ZOOM_STEPS.indexOf(step);
  const next = key === 'in' ? at + 1 : at - 1;
  return ZOOM_STEPS[Math.min(ZOOM_STEPS.length - 1, Math.max(0, next))];
};

/** The window asks main for one of the sizes; main answers whether it moved. */
export const WINDOW_ZOOM_SET_CHANNEL = 'window-zoom-set';
