/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

export type TWalkPoint = 1 | 2 | 3;

/**
 * One moment of a walk: what the camera looks at, the part it lights and
 * whether that part is pressed before the next moment begins. The picture
 * itself is the drawing's, which is handed the moment it is at.
 */
export interface IWalkShot {
  /** The slide's point this moment tells. */
  readonly point: TWalkPoint;
  readonly seconds: number;
  /**
   * What the camera frames, by selector inside the drawing: every match
   * together. The whole window where there is none.
   */
  readonly focus?: string;
  /** The part lit, with its point's number on it. */
  readonly spot?: string;
  /** The pointer goes to the lit part and presses it as the moment ends. */
  readonly press?: 'left' | 'right';
}

/**
 * How much longer than its written seconds a moment stands on stage (Ivan,
 * 2026-12-11: "can videos be slower"): the moments were timed to what moves
 * in them, and the words under them take longer to read.
 */
export const WALK_PACE = 1.7;

/** When each moment starts, in seconds, and how long the whole walk takes. */
export const walkClock = (shots: readonly IWalkShot[]) => {
  let total = 0;
  const starts = shots.map(({ seconds }) => {
    const start = total;
    total += seconds;
    return start;
  });
  return { starts, total };
};

/** How long a point's moments take together. */
export const pointSeconds = (
  shots: readonly IWalkShot[],
  point: TWalkPoint,
): number =>
  shots
    .filter((shot) => shot.point === point)
    .reduce((sum, { seconds }) => sum + seconds, 0);

/** The first and the last moment of a point. */
export const pointRange = (
  shots: readonly IWalkShot[],
  point: TWalkPoint,
): readonly [number, number] => [
  shots.map((shot) => shot.point).indexOf(point),
  shots.map((shot) => shot.point).lastIndexOf(point),
];
