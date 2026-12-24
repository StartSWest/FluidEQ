/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IMarkNode } from './deviceMarkup';
import {
  numberOr,
  numbersIn,
  scaleOf,
  times,
  transformOf,
  type TMatrix,
} from './deviceNumbers';
import type { IDeviceBox } from './devicePathBox';
import { boxOf, SHAPES } from './deviceShapes';

/**
 * How much of the canvas a group of marks can reach, so that the sheet it is
 * painted on apart (`devicePaint.ts`) is as large as the group and not as the
 * device. Never less than it reaches, and often a little more: a line counts
 * its sharpest corner, a word the widest letters there are.
 */

/** A place on the canvas, in its own whole pixels. */
export interface IDeviceReach {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** What a mark gets from the ones round it that makes it reach further. */
export interface IReachWorn {
  isStroked: boolean;
  strokeWidth: number;
  miter: number;
  size: number;
  spacing: number;
}

/** Of the size of the letters: no letter of the app's fonts is wider. */
const WIDEST_LETTER = 1.4;
/** A Gaussian reaches three times its deviation; past it nothing is drawn. */
const BLUR_REACH = 3;

/** A path of these alone lies inside the points it names. */
const PLAIN_PATH = /^[MLCQZ\d\s,.eE+-]*$/;

/** A trace is hundreds of points, and its box is asked for on every frame. */
const plainBox = (d: string): IDeviceBox | null => {
  const at = numbersIn(d);
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let point = 0; point + 1 < at.length; point += 2) {
    left = Math.min(left, at[point]);
    right = Math.max(right, at[point]);
    top = Math.min(top, at[point + 1]);
    bottom = Math.max(bottom, at[point + 1]);
  }
  return right >= left
    ? { x: left, y: top, width: right - left, height: bottom - top }
    : null;
};
const placeOf = (node: IMarkNode): IDeviceBox | null =>
  node.tag === 'path' && node.at.d && PLAIN_PATH.test(node.at.d)
    ? plainBox(node.at.d)
    : boxOf(node);

type TGrow = (left: number, top: number, right: number, bottom: number) => void;

const wornBy = ({ at }: IMarkNode, round: IReachWorn): IReachWorn => ({
  isStroked: at.stroke === undefined ? round.isStroked : at.stroke !== 'none',
  strokeWidth: numberOr(at['stroke-width'], round.strokeWidth),
  miter: numberOr(at['stroke-miterlimit'], round.miter),
  size: numberOr(at['font-size'], round.size),
  spacing: numberOr(at['letter-spacing'], round.spacing),
});

/** The words in a text, how large the largest is, and how far they are moved. */
const wordsIn = (
  node: IMarkNode,
  round: IReachWorn,
): [number, number, number] =>
  node.kids.reduce<[number, number, number]>(
    ([wide, size, moved], kid) => {
      if (kid.tag === '#') {
        const each = round.size * WIDEST_LETTER + Math.abs(round.spacing);
        return [
          wide + [...kid.words].length * each,
          Math.max(size, round.size),
          moved,
        ];
      }
      const inside = wordsIn(kid, wornBy(kid, round));
      return [wide + inside[0], Math.max(size, inside[1]), moved + inside[2]];
    },
    [Math.abs(numberOr(node.at.dx, 0)), 0, Math.abs(numberOr(node.at.dy, 0))],
  );

/** False where it cannot be told: the whole canvas, then. */
const reach = (
  node: IMarkNode,
  round: IReachWorn,
  move: TMatrix,
  spreadOf: (written: string) => number,
  grow: TGrow,
): boolean => {
  const { tag, at } = node;
  if (tag === 'svg') {
    return false;
  }
  const worn = wornBy(node, round);
  const mine = at.transform ? times(move, transformOf(at.transform)) : move;
  const soft = at.filter ? spreadOf(at.filter) * scaleOf(mine) * BLUR_REACH : 0;
  const further: TGrow =
    soft > 0
      ? (left, top, right, bottom) =>
          grow(left - soft, top - soft, right + soft, bottom + soft)
      : grow;
  if (tag === 'g') {
    return node.kids.every((kid) => reach(kid, worn, mine, spreadOf, further));
  }
  const add = (x: number, y: number, width: number, height: number) => {
    const [a, b, c, d, e, f] = mine;
    const across = [a * x, a * (x + width)];
    const askew = [c * y, c * (y + height)];
    const down = [d * y, d * (y + height)];
    const aslant = [b * x, b * (x + width)];
    further(
      Math.min(...across) + Math.min(...askew) + e,
      Math.min(...down) + Math.min(...aslant) + f,
      Math.max(...across) + Math.max(...askew) + e,
      Math.max(...down) + Math.max(...aslant) + f,
    );
  };
  if (SHAPES.has(tag)) {
    const box = placeOf(node);
    if (box) {
      const line = worn.isStroked
        ? (worn.strokeWidth / 2) * Math.max(Math.SQRT2, worn.miter)
        : 0;
      add(
        box.x - line,
        box.y - line,
        box.width + line * 2,
        box.height + line * 2,
      );
    }
  } else if (tag === 'image') {
    add(
      numberOr(at.x, 0),
      numberOr(at.y, 0),
      numberOr(at.width, 0),
      numberOr(at.height, 0),
    );
  } else if (tag === 'text') {
    const [wide, size, moved] = wordsIn(node, worn);
    // Whatever its anchor, and whichever way its other lines go.
    const lines = numberOr(at['data-lines'], 1);
    const high =
      size * 1.5 +
      moved +
      (lines - 1) * numberOr(at['data-high'], worn.size * 1.2);
    add(numberOr(at.x, 0) - wide, numberOr(at.y, 0) - high, wide * 2, high * 2);
  }
  return true;
};

/**
 * Where on a canvas of `width × height` a group lands, its own transform
 * already in `move`: nothing where it is all outside, the whole canvas where
 * it cannot be told.
 */
export const reachOf = (
  kids: readonly IMarkNode[],
  round: IReachWorn,
  move: TMatrix,
  { width, height }: { width: number; height: number },
  spreadOf: (written: string) => number,
): IDeviceReach | null => {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  const isKnown = kids.every((kid) =>
    reach(kid, round, move, spreadOf, (l, t, r, b) => {
      left = Math.min(left, l);
      top = Math.min(top, t);
      right = Math.max(right, r);
      bottom = Math.max(bottom, b);
    }),
  );
  if (!isKnown || [left, top, right, bottom].some(Number.isNaN)) {
    return { x: 0, y: 0, width, height };
  }
  // A pixel more each way for the soft edge of what ends inside one.
  const x = Math.max(0, Math.floor(left) - 1);
  const y = Math.max(0, Math.floor(top) - 1);
  const reached = {
    x,
    y,
    width: Math.min(width, Math.ceil(right) + 1) - x,
    height: Math.min(height, Math.ceil(bottom) + 1) - y,
  };
  return reached.width > 0 && reached.height > 0 ? reached : null;
};
