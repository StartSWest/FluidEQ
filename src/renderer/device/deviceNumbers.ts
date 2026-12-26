/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** The numbers and transforms written in a theme's device's drawing. */

const NUMBERS = /[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi;
const MOVES = /(translate|rotate|scale|skewX|skewY|matrix)\s*\(([^)]*)\)/g;
const DEGREE = Math.PI / 180;

export const numberOr = (
  written: string | undefined,
  other: number,
): number => {
  const value = Number.parseFloat(written ?? '');
  return Number.isFinite(value) ? value : other;
};
export const numbersIn = (written: string | undefined): number[] =>
  (written?.match(NUMBERS) ?? []).map(Number);
/** A share written "40%" or "0.4". */
export const shareOr = (written: string | undefined, other: number): number =>
  written?.trim().endsWith('%')
    ? numberOr(written, other * 100) / 100
    : numberOr(written, other);

export type TMatrix = [number, number, number, number, number, number];
/** One transform after another, as `[a, b, c, d, e, f]`. */
export const times = (m: TMatrix, n: TMatrix): TMatrix => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
const STILL: TMatrix = [1, 0, 0, 1, 0, 0];
/** How much larger a unit is once moved. */
export const scaleOf = ([a, b, c, d]: TMatrix): number =>
  Math.sqrt(Math.abs(a * d - b * c));

const moveOf = (kind: string, [a = 0, b, c, d, e, f]: number[]): TMatrix => {
  if (kind === 'translate') {
    return [1, 0, 0, 1, a, b ?? 0];
  }
  if (kind === 'scale') {
    return [a, 0, 0, b ?? a, 0, 0];
  }
  if (kind === 'skewX') {
    return [1, 0, Math.tan(a * DEGREE), 1, 0, 0];
  }
  if (kind === 'skewY') {
    return [1, Math.tan(a * DEGREE), 0, 1, 0, 0];
  }
  if (kind === 'matrix') {
    return [a, b ?? 0, c ?? 0, d ?? 1, e ?? 0, f ?? 0];
  }
  const [cos, sin] = [Math.cos(a * DEGREE), Math.sin(a * DEGREE)];
  const turn: TMatrix = [cos, sin, -sin, cos, 0, 0];
  return b === undefined
    ? turn
    : times(times([1, 0, 0, 1, b, c ?? 0], turn), [1, 0, 0, 1, -b, -(c ?? 0)]);
};

export const transformOf = (written: string | undefined): TMatrix =>
  written
    ? [...written.matchAll(MOVES)].reduce<TMatrix>(
        (sum, [, kind, numbers]) =>
          times(sum, moveOf(kind, numbersIn(numbers))),
        STILL,
      )
    : STILL;
