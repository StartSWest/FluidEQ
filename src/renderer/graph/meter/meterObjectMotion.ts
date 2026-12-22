/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IMeterObject } from '../../../common/meterObject';

/**
 * HOW AN OBJECT METER MOVES ABOUT ITS READING (Ivan, 2026-12-22: "if
 * something is liquid it moves like liquid", "and at the same time useful,
 * that marks the real dB values"). The reading itself is never eased or
 * thrown: the column's edge and the pointer stand at it on every frame. What
 * is worked out here is what the reading's jumps do to the material: a
 * surface tips and settles about its own middle, a rider swings, a loose one
 * is tossed and lands. Each is a damped spring pushed by the reading, a few
 * additions a frame, and all of them come to rest, so the frame loop sleeps
 * with the sound.
 */

interface ISpring {
  at: number;
  pace: number;
}

export interface ILaneMotion {
  /** The reading the last frame drew, in pixels up its travel. */
  level: number;
  /** Which way the next push goes: the surface is not always tipped the same. */
  way: number;
  isRising: boolean;
  tilt: ISpring;
  bulge: ISpring;
  /** The head's swing, -1 to 1 of its most. */
  swing: ISpring;
  /** How far a loose head stands over the reading, in pixels. */
  toss: ISpring;
  /** How stirred the material is, 0 to 1. */
  stir: number;
  /** Seconds of its own time, which run faster while it is stirred. */
  flow: number;
}

export interface IMeterObjectMotion {
  now: number | undefined;
  lanes: ILaneMotion[];
}

/** A surface never leaves its reading by more than this, in pixels. */
export const MOST_TILT = 3;
export const MOST_BULGE = 1.8;
const MOST_TOSS = 11;
/** Pixels a second a second: a rider falls as fast as it looks heavy. */
const GRAVITY = 620;
/** A longer gap than this is a wake from rest, not a slow frame. */
const LONGEST_FRAME = 0.05;
const STEP = 1 / 120;
const REST = 0.02;
/** How often a thin liquid in a narrow tube tips, and how often it bulges. */
const TILT_HERTZ = 2.1;
const BULGE_HERTZ = 3.4;
const TILT_PUSH = 0.9;
const BULGE_PUSH = 0.5;

const spring = (): ISpring => ({ at: 0, pace: 0 });

const laneAtRest = (index: number): ILaneMotion => ({
  level: 0,
  way: index === 0 ? 1 : -1,
  isRising: false,
  tilt: spring(),
  bulge: spring(),
  swing: spring(),
  toss: spring(),
  stir: 0,
  // The two channels run apart from the first frame, or they move as one.
  flow: index * 3.7,
});

export const motionAtRest = (): IMeterObjectMotion => ({
  now: undefined,
  lanes: [laneAtRest(0), laneAtRest(1)],
});

const swingOn = (one: ISpring, hertz: number, damping: number, dt: number) => {
  const w = 2 * Math.PI * hertz;
  one.pace += (-w * w * one.at - 2 * damping * w * one.pace) * dt;
  one.at += one.pace * dt;
};

/** Held softly: near its most a push does less, so nothing hits a wall. */
export const held = (value: number, most: number) =>
  most * Math.tanh(value / most);

const fall = (lane: ILaneMotion, moved: number, dt: number) => {
  const { toss } = lane;
  // The column drops from under it, or throws it.
  toss.at -= moved;
  if (moved > 1.5) {
    toss.pace = Math.max(toss.pace, Math.min(90, moved * 9));
  }
  toss.pace -= GRAVITY * dt;
  toss.at += toss.pace * dt;
  if (toss.at <= 0) {
    toss.at = 0;
    toss.pace = 0;
  } else if (toss.at > MOST_TOSS) {
    toss.at = MOST_TOSS;
    toss.pace = Math.min(0, toss.pace);
  }
};

/** One channel a frame on: `level` in pixels up the travel, `dt` in seconds. */
export const moveLane = (
  lane: ILaneMotion,
  level: number,
  dt: number,
  object: IMeterObject,
) => {
  const moved = level - lane.level;
  lane.level = level;
  const isRising = moved > 0.5;
  if (isRising && !lane.isRising) {
    lane.way = -lane.way;
  }
  lane.isRising = isRising;
  const push = Math.sign(moved) * Math.min(24, Math.abs(moved));
  const thick = object.column.liquid?.thick ?? 0;
  const ease = 1 - thick * 0.75;
  // A push moves a spring by its pace over its own beat, so a slower liquid
  // pushed alike went as far as water: honey slopped as much. By the beat, and
  // less the thicker it is.
  const tiltBeat = TILT_HERTZ * ease;
  const bulgeBeat = BULGE_HERTZ * ease;
  lane.tilt.pace += push * lane.way * TILT_PUSH * ease * tiltBeat;
  lane.bulge.pace += push * BULGE_PUSH * ease * bulgeBeat;
  lane.swing.pace += (push * lane.way * 0.42) / (1 + Math.abs(lane.swing.at));
  lane.stir +=
    (Math.min(1, Math.abs(moved) / 7) - lane.stir) *
    (Math.abs(moved) / 7 > lane.stir ? 0.5 : 1 - Math.exp(-dt / 0.55));
  const steps = Math.max(1, Math.ceil(dt / STEP));
  for (let step = 0; step < steps; step += 1) {
    swingOn(lane.tilt, tiltBeat, 0.12 + thick * 0.8, dt / steps);
    swingOn(lane.bulge, bulgeBeat, 0.16 + thick * 0.8, dt / steps);
    swingOn(lane.swing, 1.9, 0.13, dt / steps);
  }
  if (object.head?.isLoose) {
    fall(lane, moved, dt);
  }
  lane.flow += dt * (level > 0 ? 0.45 + lane.stir * 1.5 : 0);
};

/** Both channels a frame on, by the page's clock. */
export const moveObject = (
  motion: IMeterObjectMotion,
  levels: readonly number[],
  now: number,
  object: IMeterObject,
) => {
  const dt =
    motion.now === undefined
      ? 0
      : Math.max(0, Math.min(LONGEST_FRAME, (now - motion.now) / 1000));
  motion.now = now;
  motion.lanes.forEach((lane, index) =>
    moveLane(lane, levels[index] ?? 0, dt, object),
  );
};

const isStill = ({ at, pace }: ISpring) =>
  Math.abs(at) < REST && Math.abs(pace) < REST * 8;

/** Whether anything still moves: sound in a channel, or a spring settling. */
export const objectMoves = (motion: IMeterObjectMotion) =>
  motion.lanes.some(
    (lane) =>
      lane.level > 0.5 ||
      ![lane.tilt, lane.bulge, lane.swing, lane.toss].every(isStill),
  );
