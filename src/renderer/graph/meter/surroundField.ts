/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IChannelLevel } from 'common/channelLevels';
import { getEaseFactor } from 'common/smoothing';
import { RMS_OF_FULL_SINE_DB } from '../outputRms';
import { FIELD_FLOOR_DB } from './stereoField';

/**
 * WHERE THE SPEAKERS OF 5.1 AND 7.1 STAND, AND HOW LOUD EACH IS: the stereo
 * meter's half circle closed round the listener, on the same decibels. Every
 * speaker pushes out from the middle towards where it is, as the stereo
 * meter's directions do, and the sound between two of them is the two added.
 */

/** Degrees from straight ahead, clockwise; the subwoofer stands nowhere. */
const RING: Readonly<Record<string, number>> = {
  C: 0,
  FRC: 15,
  FR: 30,
  SR: 90,
  RR: 150,
  RC: 180,
  RL: -150,
  SL: -90,
  FL: -30,
  FLC: -15,
};
/** With no rear pair the surrounds stand behind the shoulders (ITU-R BS.775). */
const SURROUND_ALONE = 110;

export const SUBWOOFER = 'LFE';

export interface ISurroundPlace {
  name: string;
  degrees: number;
}

/** Where each of these stands, the subwoofer left out. */
export const surroundPlaces = (names: readonly string[]): ISurroundPlace[] => {
  const hasRear = names.includes('RL') || names.includes('RR');
  return names
    .filter((name) => name in RING)
    .map((name) => ({
      name,
      degrees:
        !hasRear && (name === 'SL' || name === 'SR')
          ? Math.sign(RING[name]) * SURROUND_ALONE
          : RING[name],
    }));
};

/** The ring is drawn through this many directions, three degrees apart. */
export const RING_DIRECTIONS = 120;
const STEP = 360 / RING_DIRECTIONS;
/** How far to either side a speaker is heard: the stereo meter's own gaussian. */
const SPREAD_DEGREES = 6;

/** The same as the stereo meter's, so the two move alike (`stereoField.ts`). */
const RISE_MS = 18;
const FALL_MS = 120;
const HOLD_MS = 900;
const HELD_FALL_PER_S = 0.3;
const SETTLED = 0.002;

/** A channel's RMS on the ring: 0 in the middle, 1 at full scale. */
const shareOf = (rms: number): number =>
  rms > 0
    ? Math.min(
        1,
        Math.max(
          0,
          1 - (20 * Math.log10(rms) + RMS_OF_FULL_SINE_DB) / FIELD_FLOOR_DB,
        ),
      )
    : 0;

export interface ISurroundField {
  places: readonly ISurroundPlace[];
  /** Each speaker's reading, 0 to 1, as `places` are ordered. */
  heard: Float32Array;
  /** The furthest each reached a moment ago. */
  held: Float32Array;
  /** The subwoofer's reading. */
  low: () => number;
  /** Whether anything is still to be drawn, `elapsedMs` on. */
  advance: (levels: readonly IChannelLevel[], elapsedMs: number) => boolean;
}

export const createSurroundField = (
  names: readonly string[],
): ISurroundField => {
  const places = surroundPlaces(names);
  const all = [...places.map(({ name }) => name), SUBWOOFER];
  const heard = new Float32Array(all.length);
  const held = new Float32Array(all.length);
  const waits = new Float32Array(all.length);
  return {
    places,
    heard,
    held,
    low: () => heard[all.length - 1],
    advance: (levels, elapsedMs) => {
      const rise = getEaseFactor(elapsedMs, RISE_MS);
      const fall = getEaseFactor(elapsedMs, FALL_MS);
      let isMoving = false;
      for (let at = 0; at < all.length; at += 1) {
        const target = shareOf(
          levels.find(({ name }) => name === all[at])?.rms ?? 0,
        );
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
      }
      return isMoving;
    },
  };
};

const powerOf = (share: number): number =>
  share > 0 ? 10 ** (((1 - share) * FIELD_FLOOR_DB) / 10) : 0;

/**
 * The outline of these readings round the ring, 0 to 1 a direction, from
 * straight ahead and clockwise.
 */
export const surroundReach = (
  places: readonly ISurroundPlace[],
  readings: Float32Array,
  reach: Float32Array,
): void => {
  for (let at = 0; at < RING_DIRECTIONS; at += 1) {
    let power = 0;
    places.forEach(({ degrees }, speaker) => {
      const turn = Math.abs(at * STEP - degrees) % 360;
      const away = Math.min(turn, 360 - turn) / SPREAD_DEGREES;
      power += powerOf(readings[speaker]) * Math.exp(-(away * away) / 2);
    });
    reach[at] =
      power > 0
        ? Math.min(
            1,
            Math.max(0, 1 - (10 * Math.log10(power)) / FIELD_FLOOR_DB),
          )
        : 0;
  }
};
