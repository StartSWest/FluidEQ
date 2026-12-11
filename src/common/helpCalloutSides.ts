/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { HELP_CALLOUT_BADGE, HELP_CALLOUT_PITCH } from './helpCalloutGeometry';

/**
 * Which margin of a figure each numbered circle goes in (`helpCallouts.ts`
 * lays the rest out from this).
 */

export type THelpSide = 'top' | 'right' | 'bottom' | 'left';

const PITCH = HELP_CALLOUT_PITCH;

/** Ties go to the first: left before right, then the header, the footer. */
export const SIDES: readonly THelpSide[] = ['left', 'right', 'top', 'bottom'];

/** How many circles a side holds at the pitch, from end to end of its run. */
const capacityOf = (run: number) =>
  Math.max(1, Math.floor(Math.max(0, run - HELP_CALLOUT_BADGE) / PITCH) + 1);

/**
 * What a line to this side would cost: the run from the control's own edge to
 * the capture's edge, and far more for every other control it would cross.
 *
 * Measured from the control's EDGE, not its centre. From the centre, a row of a
 * menu — as wide as the menu — was nearer the top than either side, so the
 * first rows' circles went above the menu and their lines ran straight down
 * through every row above theirs; measured from the edge, a full-width row is
 * no distance at all from either side. The crossing charge is a guard behind
 * that: a line through a control it is not about points at the wrong thing,
 * and no saving in length is worth it.
 */
const CROSSING = 10_000;

export interface ISpan {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

const reachOf = (
  box: ISpan,
  side: THelpSide,
  width: number,
  height: number,
) => {
  if (side === 'left') {
    return box.left;
  }
  if (side === 'right') {
    return width - box.right;
  }
  if (side === 'top') {
    return box.top;
  }
  return height - box.bottom;
};

const crossingsOf = (boxes: readonly ISpan[], at: number, side: THelpSide) => {
  const own = boxes[at];
  const x = (own.left + own.right) / 2;
  const y = (own.top + own.bottom) / 2;
  return boxes.filter((other, index) => {
    if (index === at) {
      return false;
    }
    // A control inside a larger one leaves through that one's border whichever
    // way it goes, so the panel it sits in is not a crossing.
    if (
      x > other.left &&
      x < other.right &&
      y > other.top &&
      y < other.bottom
    ) {
      return false;
    }
    if (side === 'left' || side === 'right') {
      const level = other.top < y && y < other.bottom;
      return (
        level &&
        (side === 'left' ? other.left < own.left : other.right > own.right)
      );
    }
    const plumb = other.left < x && x < other.right;
    return (
      plumb &&
      (side === 'top' ? other.top < own.top : other.bottom > own.bottom)
    );
  }).length;
};

/**
 * Which margin each control's circle goes in: the one its line reaches most
 * cheaply (`reachOf`, `crossingsOf`), unless that margin is a full header or
 * footer, in which case the next cheapest.
 *
 * The sides are never full. A side column that needs more height than the
 * capture gets it — the frame grows above and below (`layOut`) — because the
 * alternative is worse: at the width of a narrow window the rack's eleven rows
 * overflowed the left margin, and the overflow went to the RIGHT margin, with
 * lines drawn across the entire capture to reach the left edge.
 *
 * The header and footer run only the capture's own width, so the side columns
 * own the corners and a corner never holds two circles. Controls hard against
 * an edge choose first — a row of the rack's list has a better claim to the
 * left margin than a panel in the middle does.
 */
export const assignSides = (
  boxes: readonly ISpan[],
  width: number,
  height: number,
  banned: readonly ReadonlySet<THelpSide>[],
): THelpSide[] => {
  const capacity: Record<THelpSide, number> = {
    left: Number.POSITIVE_INFINITY,
    right: Number.POSITIVE_INFINITY,
    top: capacityOf(width),
    bottom: capacityOf(width),
  };
  const cost = (at: number, side: THelpSide) =>
    banned[at].has(side)
      ? Number.POSITIVE_INFINITY
      : reachOf(boxes[at], side, width, height) +
        CROSSING * crossingsOf(boxes, at, side);
  const cheapest = (at: number) =>
    Math.min(...SIDES.map((side) => cost(at, side)));
  const used: Record<THelpSide, number> = {
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  };
  const sides = new Array<THelpSide>(boxes.length);
  boxes
    .map((_, index) => index)
    .sort((left, right) => cheapest(left) - cheapest(right))
    .forEach((index) => {
      const ranked = [...SIDES].sort(
        (left, right) => cost(index, left) - cost(index, right),
      );
      const side = ranked.find((each) => used[each] < capacity[each]);
      sides[index] = side ?? ranked[0];
      used[sides[index]] += 1;
    });
  return sides;
};
