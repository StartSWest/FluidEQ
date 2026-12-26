/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

// A LIST LAID IN COLUMNS, WALKED AS IT IS SEEN. In order alone, Down in a list
// of two columns goes to the row beside, and nobody's eye does.

/**
 * The place straight under this one (over it, going up): of the nearest line
 * in that direction, the one that begins closest to where this one does.
 *
 * In a list of one column it is the next in order, and so it is where nothing
 * has been laid out (jsdom), every box being the same there.
 */
export const placeAcross = (
  stops: readonly Element[],
  at: number,
  down: boolean,
): number | undefined => {
  const here = stops[at].getBoundingClientRect();
  const beyond = stops
    .map((stop, place) => ({ place, box: stop.getBoundingClientRect() }))
    .filter(({ place, box }) =>
      down
        ? place > at && box.top >= here.bottom - 1
        : place < at && box.bottom <= here.top + 1,
    );
  if (beyond.length === 0) {
    return undefined;
  }
  // Nearest in order first, so boxes that say nothing leave the order to say.
  const ahead = down ? beyond : beyond.reverse();
  const tops = ahead.map(({ box }) => box.top);
  const line = down ? Math.min(...tops) : Math.max(...tops);
  const offset = (left: number) => Math.abs(left - here.left);
  return ahead
    .filter(({ box }) => Math.abs(box.top - line) <= 1)
    .reduce((best, one) =>
      offset(one.box.left) < offset(best.box.left) ? one : best,
    ).place;
};

/** The place beside this one on its own line, or none at the line's end. */
export const placeBeside = (
  stops: readonly Element[],
  at: number,
  right: boolean,
): number | undefined => {
  const next = at + (right ? 1 : -1);
  if (stops[next] === undefined) {
    return undefined;
  }
  const here = stops[at].getBoundingClientRect();
  const there = stops[next].getBoundingClientRect();
  const isBeside = right ? there.left > here.left : there.left < here.left;
  return isBeside && Math.abs(there.top - here.top) <= 1 ? next : undefined;
};
