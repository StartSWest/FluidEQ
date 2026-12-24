/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { IFiltersMap, MAX_QUALITY, MIN_QUALITY } from 'common/constants';

/** The keys that turn a slider, by the notches each is worth. */
const KEY_NOTCHES: Partial<Record<string, number>> = {
  ArrowUp: 1,
  ArrowRight: 1,
  ArrowDown: -1,
  ArrowLeft: -1,
  PageUp: 5,
  PageDown: -5,
};

/** One notch: 0.05 under Q 1, 0.1 under 10, 1 above. */
const notchAt = (quality: number): number => {
  if (quality < 1) {
    return 0.05;
  }
  return quality < 10 ? 0.1 : 1;
};

/** To the two decimals a Q is kept in, inside its range. */
export const heldQuality = (
  quality: number,
  min: number = MIN_QUALITY,
  max: number = MAX_QUALITY,
): number => Math.round(Math.max(min, Math.min(max, quality)) * 100) / 100;

/**
 * What a key makes of a band's Q on the two grips at its node's sides: a
 * notch of the wheel, a tenth of one with Shift; none for any other key.
 */
export const qualityKeyed = (
  quality: number,
  { key, shiftKey }: Pick<KeyboardEvent, 'key' | 'shiftKey'>,
): number | undefined => {
  const notches = KEY_NOTCHES[key];
  if (notches === undefined) {
    return undefined;
  }
  const notch = notchAt(quality);
  return quality + notches * (shiftKey ? Math.max(0.01, notch / 10) : notch);
};

/** A notch of the wheel up, 1, or down, -1, for one band by itself. */
export const qualityWheeled = (quality: number, direction: number): number =>
  quality + direction * notchAt(quality);

/**
 * WHAT ONE NOTCH OF CTRL+SCROLL DOES TO Q, on a graph handle and on a band's
 * slider alike (Ivan, 2026-11-17: "we can tune Q pressing Control and scroll
 * directly, same as in the graph"): one place, so the two cannot drift.
 *
 * The step is the wheeled band's own: 0.05 under Q 1, 0.1 under 10, 1 above,
 * so a wide band is tuned as finely as a narrow one by ear. It moves every
 * selected band by that step when the wheeled one is among them, as a drag
 * moves the selection, and the wheeled band alone otherwise. Each lands
 * inside the EQ's Q range, to two decimal places.
 */
const qualityWheelEdits = (
  filters: IFiltersMap,
  selectedIds: readonly string[],
  filterId: string,
  /** 1 a notch up (sharper), -1 a notch down (wider). */
  direction: number,
): Array<{ id: string; quality: number }> => {
  const filter = filters[filterId];
  if (!filter) {
    return [];
  }
  const step = notchAt(filter.quality);
  const ids = selectedIds.includes(filterId) ? selectedIds : [filterId];
  return ids.flatMap((id) => {
    const band = filters[id];
    if (!band) {
      return [];
    }
    return [{ id, quality: heldQuality(band.quality + direction * step) }];
  });
};

export default qualityWheelEdits;
