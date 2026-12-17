/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ReactNode } from 'react';

export interface IPainting {
  /** Its sky, from the top down. */
  sky: readonly [string, string];
  /** What stands before it, on a 48×30 canvas. */
  scene: ReactNode;
}

/** Windows lit in a skyline, or pixels: squares of one size. */
export const squares = (
  at: readonly (readonly [number, number])[],
  size: number,
) =>
  at.map(([x, y]) => (
    <rect key={`${x}-${y}`} x={x} y={y} width={size} height={size} />
  ));

/** Round points: stars, snow, sparks. */
export const dots = (at: readonly (readonly [number, number, number])[]) =>
  at.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />);
