/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  hasGraphFinish,
  type IGraphFinish,
  type TGraphParticles,
} from 'common/graphFinish';
import type { Projected } from 'common/graphStyles';
import { getEaseFactor } from 'common/smoothing';
import type { ISpectrumEnergy } from 'common/spectrumEnergy';

/**
 * What a look's finish remembers between frames (`graphFinish.ts`): the
 * beat's flare, where the sheen has been carried, and the particles in the
 * air. Kept per graph, beside the lit peaks: advanced ONCE a frame, never
 * per copy of the figure, or a mirrored wave would age every particle twice
 * and throw twice as many.
 *
 * Random numbers come from a seeded generator kept here, never
 * `Math.random`: the same song drawn twice throws the same sparks, which is
 * what lets a still of a look be drawn again and come out the same bytes.
 */

export interface IGraphParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Seconds since it was thrown. */
  age: number;
  /** Seconds it lives. */
  life: number;
  /** Its width or radius, in CSS pixels. */
  size: number;
  /** A phase of its own, so motes and flakes do not sway in step. */
  phase: number;
  /** A flake that has come down on the figure, melting where it lies. */
  landed: boolean;
}

export interface IFinishState {
  /** The generator's state (Park-Miller, as the Smart EQ dust's). */
  seed: number;
  live: IGraphParticle[];
  /** Spent particles, kept for the next throw: a frame allocates nothing. */
  spare: IGraphParticle[];
  /** The beat's flare, eased, 0..1. */
  flare: number;
  /** The beat as last heard, for telling a new beat from the one fading. */
  lastBeat: number;
  /** Particles owed by the steady rate, carried to the next frame. */
  owed: number;
  /** Which particles are in the air, so a change of kind clears them. */
  kind: TGraphParticles;
}

/** What the painters read of this frame (`graphFinishPaint.ts`). */
export interface IFinishFrame {
  /** How far the body flares, the setting already applied: 0..1. */
  flare: number;
  /** Where the sheen's band of light is, 0 to 1 across the plot. */
  sheen: number;
  particles: readonly IGraphParticle[];
  kind: TGraphParticles;
}

/**
 * At most this many in the air. Measured on the plot at 1920 x 1080: 240
 * sparks stroked in four strokes cost 0.3 ms a frame in software GL.
 */
export const MAX_PARTICLES = 240;
/** The flare rises over two frames rather than in one: no hard step of light. */
const FLARE_ATTACK_MS = 28;
/** A new beat is a rise of the pulse this large in one frame. */
const BEAT_STEP = 0.45;

const SEED = 48271;
const MODULUS = 2147483647;

export const createFinishState = (): IFinishState => ({
  seed: SEED,
  live: [],
  spare: [],
  flare: 0,
  lastBeat: 0,
  owed: 0,
  kind: 'none',
});

/**
 * Park-Miller's generator, the one the Smart EQ dust is seeded with
 * (`smartEqDustDraw.ts`): small, exact in doubles, the same sequence from
 * the same seed.
 */
const nextRandom = (state: IFinishState): number => {
  state.seed = (state.seed * 16807) % MODULUS;
  return state.seed / MODULUS;
};

const retire = (state: IFinishState, index: number) => {
  const [gone] = state.live.splice(index, 1);
  state.spare.push(gone);
};

const clearParticles = (state: IFinishState) => {
  state.spare.push(...state.live);
  state.live.length = 0;
  state.owed = 0;
};

/** The figure's top at `x`, by the points either side of it. */
export const figureTopAt = (
  points: readonly Projected[],
  x: number,
): number => {
  if (points.length === 0) {
    return Number.POSITIVE_INFINITY;
  }
  if (x <= points[0][0]) {
    return points[0][1];
  }
  const last = points[points.length - 1];
  if (x >= last[0]) {
    return last[1];
  }
  let low = 0;
  let high = points.length - 1;
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if (points[middle][0] <= x) {
      low = middle;
    } else {
      high = middle;
    }
  }
  const [x0, y0] = points[low];
  const [x1, y1] = points[high];
  return x1 === x0 ? y0 : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
};

interface ISpace {
  points: readonly Projected[];
  base: number;
  top: number;
  left: number;
  right: number;
}

/**
 * A place on the figure to throw from: a point picked at random, kept with
 * a chance that grows with how tall it stands, so particles leave the loud
 * bands and almost never the floor. Undefined when six tries found none,
 * which is what silence gives.
 */
const pickTop = (
  state: IFinishState,
  space: ISpace,
  power: number,
): { x: number; y: number; height: number } | undefined => {
  const depth = Math.max(1, space.base - space.top);
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const index = Math.floor(nextRandom(state) * space.points.length);
    const [x, y] = space.points[Math.min(space.points.length - 1, index)];
    const height = Math.max(0, Math.min(1, (space.base - y) / depth));
    if (height > 0.04 && nextRandom(state) < height ** power) {
      return { x, y, height };
    }
  }
  return undefined;
};

const take = (state: IFinishState): IGraphParticle =>
  state.spare.pop() ?? {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    age: 0,
    life: 1,
    size: 1,
    phase: 0,
    landed: false,
  };

const throwOne = (
  state: IFinishState,
  kind: TGraphParticles,
  space: ISpace,
): void => {
  if (state.live.length >= MAX_PARTICLES) {
    return;
  }
  const random = () => nextRandom(state);
  if (kind === 'flakes') {
    const flake = take(state);
    flake.x = space.left + random() * (space.right - space.left);
    flake.y = space.top - 4;
    flake.vx = (random() - 0.5) * 10;
    flake.vy = 26 + random() * 34;
    flake.age = 0;
    flake.life = 7;
    flake.size = 1.6 + random() * 1.8;
    flake.phase = random() * Math.PI * 2;
    flake.landed = false;
    state.live.push(flake);
    return;
  }
  const from = pickTop(state, space, kind === 'sparks' ? 1.6 : 1);
  if (!from) {
    return;
  }
  const one = take(state);
  one.x = from.x;
  one.y = from.y;
  one.age = 0;
  one.phase = random() * Math.PI * 2;
  one.landed = false;
  if (kind === 'sparks') {
    one.vx = (random() - 0.5) * 80;
    one.vy = -(150 + 260 * random()) * (0.55 + 0.45 * from.height);
    one.life = 0.45 + random() * 0.55;
    one.size = 1.2 + random();
  } else {
    one.vx = (random() - 0.5) * 12;
    one.vy = -(16 + 30 * random());
    one.life = 1.8 + random() * 1.8;
    one.size = 0.9 + random() * 1.5;
  }
  state.live.push(one);
};

/** Particles a second, steadily, for this frame's music. */
const steadyRate = (
  kind: TGraphParticles,
  amount: number,
  music: ISpectrumEnergy | undefined,
): number => {
  const level = music?.level ?? 0;
  if (kind === 'sparks') {
    return amount * 14 * level;
  }
  if (kind === 'motes') {
    return amount * (3 + 30 * level);
  }
  if (kind === 'flakes') {
    return amount * (2 + 28 * (music?.treble ?? 0));
  }
  return 0;
};

const moveParticles = (
  state: IFinishState,
  kind: TGraphParticles,
  space: ISpace,
  seconds: number,
) => {
  for (let index = state.live.length - 1; index >= 0; index -= 1) {
    const one = state.live[index];
    one.age += seconds;
    if (kind === 'sparks') {
      one.vy += 380 * seconds;
      one.vx *= 1 - Math.min(1, seconds * 1.5);
    } else if (kind === 'motes') {
      one.vx += Math.sin(one.age * 1.9 + one.phase) * 14 * seconds;
    } else if (!one.landed) {
      one.vx = Math.sin(one.age * 1.3 + one.phase) * 12;
    }
    if (!one.landed) {
      one.x += one.vx * seconds;
      one.y += one.vy * seconds;
    }
    if (kind === 'flakes' && !one.landed) {
      const ground = figureTopAt(space.points, one.x);
      if (one.y >= Math.min(ground, space.base)) {
        // Come down on the figure: it lies there and melts.
        one.y = Math.min(ground, space.base);
        one.landed = true;
        one.life = Math.min(one.life, one.age + 0.4);
      }
    }
    const gone =
      one.age >= one.life ||
      one.y < space.top - 60 ||
      one.x < space.left - 20 ||
      one.x > space.right + 20;
    if (gone) {
      retire(state, index);
    }
  }
};

/**
 * One frame of the finish: the flare eased toward the beat, the particles
 * aged, moved and thrown. `still` is reduced motion: nothing is thrown and
 * nothing flares, and what is in the air is cleared, because a reduced
 * motion window shows the look standing.
 */
export const advanceFinish = ({
  state,
  finish,
  music,
  space,
  deltaMs,
  still,
}: {
  state: IFinishState;
  finish: IGraphFinish;
  music: ISpectrumEnergy | undefined;
  space: ISpace;
  deltaMs: number;
  still: boolean;
}): { frame: IFinishFrame; moving: boolean } => {
  const kind = still ? 'none' : finish.particles;
  if (kind !== state.kind) {
    clearParticles(state);
    state.kind = kind;
  }
  if (!hasGraphFinish(finish) || still) {
    state.flare = 0;
    state.lastBeat = 0;
    return {
      frame: { flare: 0, sheen: 0.5, particles: state.live, kind },
      moving: false,
    };
  }
  const beat = music?.beat ?? 0;
  const isNewBeat = beat - state.lastBeat > BEAT_STEP;
  state.lastBeat = beat;
  // Up over two frames, down with the beat's own fall.
  state.flare =
    beat > state.flare
      ? state.flare +
        (beat - state.flare) * getEaseFactor(deltaMs, FLARE_ATTACK_MS)
      : beat;
  const seconds = Math.min(0.1, Math.max(0, deltaMs / 1000));
  if (kind !== 'none') {
    moveParticles(state, kind, space, seconds);
    state.owed += steadyRate(kind, finish.particleAmount, music) * seconds;
    if (kind === 'sparks' && isNewBeat) {
      state.owed += finish.particleAmount * 16 * (0.5 + (music?.level ?? 0));
    }
    while (state.owed >= 1) {
      state.owed -= 1;
      throwOne(state, kind, space);
    }
  }
  // Carried by the music's flywheel, which coasts and never jumps; past the
  // plot's ends where the turn wraps, so the wrap is never seen.
  const sheen = -0.3 + 1.6 * (music?.run ?? 0.5);
  const flare = state.flare * finish.pulse;
  return {
    frame: { flare, sheen, particles: state.live, kind },
    moving: state.live.length > 0 || flare > 0.002,
  };
};
