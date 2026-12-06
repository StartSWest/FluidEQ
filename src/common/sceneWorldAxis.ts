/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { WORLD_LIMITS } from './sceneWorld';
import { isWorldRecord } from './sceneWorldValues';

/**
 * Where a graph world draws its frequencies: the point it puts 20 Hz at
 * (`from`) and the point it puts 20 kHz at (`to`), in the world's own units,
 * frequencies spread between them on the log scale every scene uses
 * (`u = log(f / 20) / log(1000)`, the `u` of `spec(u)`).
 *
 * A flat scene lands on the grid by drawing inside its band; a world cannot,
 * because what its camera does to a point depends on where the camera is.
 * So FluidEQ fits the world's lens to the band every frame
 * (`worldGraphFit.ts`): a magnification and a shift of the whole picture,
 * never a stretch, that puts `from` under the 20 Hz line and `to` under the
 * 20 kHz line wherever the camera's formulas have taken it. Exact for every
 * frequency between while the line runs across the picture, square to the
 * camera; turned away from it, the ends still land and the middle drifts by
 * the perspective, which the Studio's grid check measures.
 *
 * Plain numbers, never formulas: the line is the graph's, and a graph's
 * frequencies do not move.
 */
export interface IWorldAxis {
  from: readonly [number, number, number];
  to: readonly [number, number, number];
}

/** Closer than this, the two ends are one point and name no direction. */
const SHORTEST_AXIS = 1e-6;

const readPoint = (
  value: unknown,
): readonly [number, number, number] | undefined => {
  if (
    !Array.isArray(value) ||
    value.length !== 3 ||
    !value.every(
      (entry): entry is number =>
        typeof entry === 'number' && Number.isFinite(entry),
    )
  ) {
    return undefined;
  }
  const [x, y, z] = value.map((entry) =>
    Math.min(WORLD_LIMITS.extent, Math.max(-WORLD_LIMITS.extent, entry)),
  );
  return [x, y, z];
};

/**
 * The axis a pack's `world.axis` names, or none. Dropped rather than guessed: an end
 * that cannot be read leaves the world drawn as its camera frames it, which is
 * what every FluidEQ before the axis does with the same pack.
 */
export const readWorldAxis = (value: unknown): IWorldAxis | undefined => {
  if (!isWorldRecord(value)) {
    return undefined;
  }
  const from = readPoint(value.from);
  const to = readPoint(value.to);
  if (!from || !to) {
    return undefined;
  }
  const length = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  return length > SHORTEST_AXIS ? { from, to } : undefined;
};
