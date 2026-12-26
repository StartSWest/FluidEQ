/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { TYPICAL_CREST_DB } from '../dsp/knobEqNeedle';
import { LEVEL_FLOOR_DB, type IOutputLevel } from './outputLevel';

/**
 * HOW LOUD IT IS HEARD, beside how high it reaches (Ivan, 2026-12-24: "can we
 * add to graph and meters to show RMS also?"). The peak says how much room is
 * left before the rail; the RMS is what the ear weighs, and the gap between
 * the two is how much the music breathes.
 */

/**
 * Its 0 is a full-scale sine, as meters say it (AES-17). Taken plainly, that
 * sine's root mean square is 3 dB under its own peak, and a tone against the
 * rail would read -3.
 */
export const RMS_OF_FULL_SINE_DB = 10 * Math.log10(2);

/**
 * The stretch it is taken over. Kept as one number that leaks rather than as
 * a list of blocks, and a leak of half the stretch weighs noise as a plain
 * mean of the whole one does.
 */
export const RMS_WINDOW_MS = 300;
const LEAK_MS = RMS_WINDOW_MS / 2;

export interface IRmsFollower {
  /** Mean square, linear. */
  power: number;
}

export const createRmsFollower = (): IRmsFollower => ({ power: 0 });

/** The RMS in dB once a block whose root mean square is `amplitude` has gone by. */
export const advanceRms = (
  follower: IRmsFollower,
  amplitude: number,
  elapsedMs: number,
): number => {
  const share = 1 - Math.exp(-Math.max(0, elapsedMs) / LEAK_MS);
  follower.power += (amplitude * amplitude - follower.power) * share;
  return follower.power > 0
    ? Math.max(
        LEVEL_FLOOR_DB,
        10 * Math.log10(follower.power) + RMS_OF_FULL_SINE_DB,
      )
    : LEVEL_FLOOR_DB;
};

/**
 * A published reading's root mean square, as an amplitude. A sender's frames
 * over Share Audio carry peaks alone: theirs is the peak less a mastered
 * record's crest, as the knob EQ's needles take it.
 */
export const averageAmplitudeOf = ({
  levelDb,
  averageDb,
}: IOutputLevel): number => {
  const db = averageDb ?? levelDb - TYPICAL_CREST_DB;
  return db > LEVEL_FLOOR_DB ? 10 ** (db / 20) : 0;
};
