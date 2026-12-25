/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { getEaseFactor } from 'common/smoothing';
import { LEVEL_FLOOR_DB, type IOutputLevel } from '../outputLevel';
import { averageAmplitudeOf, RMS_OF_FULL_SINE_DB } from '../outputRms';

/**
 * WHERE THE OUTPUT SOUNDS BETWEEN LEFT AND RIGHT, AND HOW LOUD THERE: the
 * reading of the meter at the foot of the sound panel (Ivan, 2026-12-24: "show
 * the second meter in the right below the output"). The left column says how
 * much; this says where, on the same decibels.
 *
 * Every pair of samples stands somewhere between the two speakers by how much
 * of it is in each. Two that pull against each other are heard out at the
 * sides and never in the middle, so each is counted at its own.
 */

/** From hard left to hard right, three degrees of the half circle apart. */
export const FIELD_DIRECTIONS = 61;
const LAST = FIELD_DIRECTIONS - 1;

/** The middle of the half circle is this quiet, and its rim is full scale. */
export const FIELD_FLOOR_DB = -48;

/**
 * How far to either side a direction hears: a gaussian of six degrees. A
 * sound at one point is then a leaf twenty degrees to a side at the floor, and
 * its tip reads the RMS the column prints (`outputRms.ts`).
 */
const SPREAD = 2;
const REACH = 8;
const KERNEL = Float32Array.from({ length: REACH + 1 }, (_, away) =>
  Math.exp(-(away * away) / (2 * SPREAD * SPREAD)),
);

/** The direction of a quieter side at each share of the louder, from the edge. */
const SHARES = 256;
const FROM_THE_EDGE = Uint8Array.from({ length: SHARES + 1 }, (_, share) =>
  Math.round((Math.atan(share / SHARES) / (Math.PI / 2)) * LAST),
);

/** What is as good as silence, as a mean square. */
const NOTHING = 10 ** (LEVEL_FLOOR_DB / 10) / 1000;

const placed = (left: number, right: number): number => {
  const isRight = right > left;
  const louder = isRight ? right : left;
  const away =
    FROM_THE_EDGE[Math.round(((isRight ? left : right) / louder) * SHARES)];
  return isRight ? LAST - away : away;
};

/**
 * One pair in two is read. A block is forty milliseconds and the next one
 * overlaps it, so half of it weighs each direction as the whole does.
 */
const STRIDE = 2;

/** Each direction's own mean square, written into `power`. */
export const readFieldPower = (
  left: Float32Array,
  right: Float32Array,
  power: Float32Array,
): void => {
  power.fill(0);
  const count = Math.min(left.length, right.length);
  for (let index = 0; index < count; index += STRIDE) {
    const l = Math.abs(left[index]);
    const r = Math.abs(right[index]);
    if (left[index] * right[index] < 0) {
      power[0] += l * l;
      power[LAST] += r * r;
    } else if (l > 0 || r > 0) {
      const louder = Math.max(l, r);
      power[placed(l, r)] += louder * louder;
    }
  }
  for (let at = 0; at <= LAST; at += 1) {
    power[at] /= Math.max(1, Math.ceil(count / STRIDE));
  }
};

/**
 * With no samples to read (this window is shown another computer's sound, or
 * the drawing has none yet) the two channels' own levels still say which side
 * is louder: one point, there.
 */
export const levelFieldPower = (
  levels: readonly IOutputLevel[],
  power: Float32Array,
): void => {
  power.fill(0);
  if (levels.length === 0) {
    return;
  }
  const left = averageAmplitudeOf(levels[0]);
  const right = averageAmplitudeOf(levels[1] ?? levels[0]);
  const louder = Math.max(left, right);
  if (louder > 0) {
    power[placed(left, right)] = louder * louder;
  }
};

/** What is heard around a direction, 0 at the floor and 1 at full scale. */
const heardAt = (power: Float32Array, at: number): number => {
  let sum = 0;
  for (
    let from = Math.max(0, at - REACH);
    from <= Math.min(LAST, at + REACH);
    from += 1
  ) {
    sum += power[from] * KERNEL[Math.abs(from - at)];
  }
  return sum <= NOTHING
    ? 0
    : Math.min(
        1,
        Math.max(
          0,
          1 - (10 * Math.log10(sum) + RMS_OF_FULL_SINE_DB) / FIELD_FLOOR_DB,
        ),
      );
};

/** Up with the sound, short of a flicker, and down as the column's bars. */
const RISE_MS = 18;
const FALL_MS = 120;
/** The mark on the rim follows the weight of the sound, not every beat. */
const AIM_MS = 220;
/** The held line stands this long, then comes down at this share a second. */
const HOLD_MS = 900;
const HELD_FALL_PER_S = 0.3;
/** Under this of the way a direction has arrived. */
const SETTLED = 0.002;

export interface IStereoField {
  /** Each direction's reading, 0 to 1. */
  heard: Float32Array;
  /** The furthest it reached a moment ago. */
  held: Float32Array;
  /** Where its weight is, 0 hard left to 1 hard right; none in silence. */
  aim: () => number | undefined;
  /** Whether anything is still to be drawn after `elapsedMs` more of `power`. */
  advance: (power: Float32Array, elapsedMs: number) => boolean;
}

export const createStereoField = (): IStereoField => {
  const heard = new Float32Array(FIELD_DIRECTIONS);
  const held = new Float32Array(FIELD_DIRECTIONS);
  const waits = new Float32Array(FIELD_DIRECTIONS);
  let aim: number | undefined;
  return {
    heard,
    held,
    aim: () => aim,
    advance: (power, elapsedMs) => {
      const rise = getEaseFactor(elapsedMs, RISE_MS);
      const fall = getEaseFactor(elapsedMs, FALL_MS);
      let isMoving = false;
      let weight = 0;
      let lean = 0;
      for (let at = 0; at <= LAST; at += 1) {
        const target = heardAt(power, at);
        const gap = target - heard[at];
        heard[at] =
          Math.abs(gap) <= SETTLED
            ? target
            : heard[at] + gap * (gap > 0 ? rise : fall);
        if (heard[at] >= held[at]) {
          held[at] = heard[at];
          waits[at] = HOLD_MS;
        } else if (waits[at] > 0) {
          waits[at] -= elapsedMs;
        } else {
          held[at] = Math.max(
            heard[at],
            held[at] - (HELD_FALL_PER_S * elapsedMs) / 1000,
          );
        }
        isMoving ||= held[at] > 0;
        weight += power[at];
        lean += power[at] * (at / LAST);
      }
      if (weight > NOTHING) {
        const target = lean / weight;
        aim =
          aim === undefined
            ? target
            : aim + (target - aim) * getEaseFactor(elapsedMs, AIM_MS);
      } else if (!isMoving) {
        aim = undefined;
      }
      return isMoving;
    },
  };
};
