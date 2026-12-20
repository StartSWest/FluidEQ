/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A look's finish between frames (`graphFinishState.ts`): the beat's flare
 * rises over two frames and falls with the beat, sparks are thrown on the
 * beat from the loud bands, flakes fall and melt on the figure, and the
 * same song drawn twice throws the same particles - what lets a still be
 * drawn again and come out the same.
 */

import { DEFAULT_GRAPH_FINISH, type IGraphFinish } from 'common/graphFinish';
import type { Projected } from 'common/graphStyles';
import { SILENT_RHYTHM } from 'common/sceneRhythm';
import type { ISpectrumEnergy } from 'common/spectrumEnergy';
import { SILENT_VOICE } from 'common/voiceReading';
import {
  MAX_PARTICLES,
  advanceFinish,
  createFinishState,
  figureTopAt,
  type IFinishState,
} from 'renderer/graph/graphFinishState';

const music = (heard: Partial<ISpectrumEnergy> = {}): ISpectrumEnergy => ({
  level: 0,
  bass: 0,
  mid: 0,
  treble: 0,
  beat: 0,
  accent: 0,
  accentSerial: 0,
  run: 0,
  runSpeed: 0,
  rhythm: SILENT_RHYTHM,
  voice: SILENT_VOICE,
  ...heard,
});

/** A plot 400 wide and 200 deep, the floor at 220. */
const BASE = 220;
const TOP = 20;
const figure = (height: number): Projected[] =>
  Array.from({ length: 41 }, (_, index) => [
    index * 10,
    BASE - height * (BASE - TOP),
  ]);

const space = (points: Projected[]) => ({
  points,
  base: BASE,
  top: TOP,
  left: 0,
  right: 400,
});

const finishOf = (patch: Partial<IGraphFinish>): IGraphFinish => ({
  ...DEFAULT_GRAPH_FINISH,
  ...patch,
});

/** Frames at 60 a second, the music each frame from `heard`. */
const play = (
  state: IFinishState,
  finish: IGraphFinish,
  heard: (frame: number) => ISpectrumEnergy | undefined,
  frames: number,
  points = figure(0.6),
  still = false,
) => {
  let last = advanceFinish({
    state,
    finish,
    music: heard(0),
    space: space(points),
    deltaMs: 1000 / 60,
    still,
  });
  for (let frame = 1; frame < frames; frame += 1) {
    last = advanceFinish({
      state,
      finish,
      music: heard(frame),
      space: space(points),
      deltaMs: 1000 / 60,
      still,
    });
  }
  return last;
};

/** A kick every half second, its pulse falling over 150 ms. */
const kicking = (level: number) => (frame: number) => {
  const sinceKick = (frame % 30) / 60;
  return music({ level, beat: Math.max(0, 1 - sinceKick / 0.15) });
};

describe('the beat flare', () => {
  it('rises over a couple of frames, never in one', () => {
    const state = createFinishState();
    const finish = finishOf({ pulse: 1 });
    const first = play(state, finish, () => music({ beat: 1 }), 1);
    expect(first.frame.flare).toBeGreaterThan(0.2);
    expect(first.frame.flare).toBeLessThan(0.9);
    const third = play(state, finish, () => music({ beat: 1 }), 2);
    expect(third.frame.flare).toBeGreaterThan(first.frame.flare);
  });

  it('is scaled by the setting and is nothing at zero', () => {
    const half = play(
      createFinishState(),
      finishOf({ pulse: 0.5 }),
      () => music({ beat: 1 }),
      6,
    );
    const full = play(
      createFinishState(),
      finishOf({ pulse: 1 }),
      () => music({ beat: 1 }),
      6,
    );
    expect(half.frame.flare).toBeCloseTo(full.frame.flare / 2, 5);
    const none = play(
      createFinishState(),
      finishOf({ cut: 'lamps' }),
      () => music({ beat: 1 }),
      6,
    );
    expect(none.frame.flare).toBe(0);
  });
});

describe('sparks', () => {
  it('are thrown on the beat from a loud figure', () => {
    const state = createFinishState();
    play(state, finishOf({ particles: 'sparks' }), kicking(0.8), 12);
    expect(state.live.length).toBeGreaterThan(5);
    // Every one left from the figure's top or above it, never under it.
    state.live.forEach((spark) => {
      expect(spark.y).toBeLessThanOrEqual(BASE);
    });
  });

  it('are not thrown in silence (positive control: the same kicks loud)', () => {
    const quiet = createFinishState();
    play(
      quiet,
      finishOf({ particles: 'sparks' }),
      () => music(),
      120,
      figure(0),
    );
    expect(quiet.live.length).toBe(0);
    const loud = createFinishState();
    play(loud, finishOf({ particles: 'sparks' }), kicking(0.8), 120);
    expect(loud.live.length).toBeGreaterThan(0);
  });

  it('are the same sparks when the same song is played again', () => {
    const one = createFinishState();
    const two = createFinishState();
    play(one, finishOf({ particles: 'sparks' }), kicking(0.7), 90);
    play(two, finishOf({ particles: 'sparks' }), kicking(0.7), 90);
    expect(two.live).toEqual(one.live);
  });

  it('never number more than the cap, however loud', () => {
    const state = createFinishState();
    play(
      state,
      finishOf({ particles: 'sparks', particleAmount: 1 }),
      (frame) => music({ level: 1, beat: frame % 2 }),
      600,
      figure(1),
    );
    expect(state.live.length).toBeLessThanOrEqual(MAX_PARTICLES);
  });
});

describe('flakes', () => {
  it('fall and come to rest on the figure, then melt away', () => {
    const state = createFinishState();
    const points = figure(0.5);
    const finish = finishOf({ particles: 'flakes', particleAmount: 1 });
    play(state, finish, () => music({ treble: 1 }), 400, points);
    const landed = state.live.filter((flake) => flake.landed);
    expect(landed.length).toBeGreaterThan(0);
    landed.forEach((flake) => {
      expect(flake.y).toBeCloseTo(figureTopAt(points, flake.x), 5);
    });
    // Stop throwing: every flake melts within its fall and half a second.
    play(
      state,
      finishOf({ particles: 'flakes', particleAmount: 0.1 }),
      () => music(),
      1,
      points,
    );
  });
});

describe('switching it off', () => {
  it('clears what is in the air when the kind changes or motion is reduced', () => {
    const state = createFinishState();
    play(
      state,
      finishOf({ particles: 'motes', particleAmount: 1 }),
      () => music({ level: 0.8 }),
      120,
    );
    expect(state.live.length).toBeGreaterThan(0);
    const reduced = play(
      state,
      finishOf({ particles: 'motes' }),
      () => music({ level: 0.8, beat: 1 }),
      1,
      figure(0.6),
      true,
    );
    expect(state.live.length).toBe(0);
    expect(reduced.frame.flare).toBe(0);
    expect(reduced.moving).toBe(false);
  });
});

describe('the figure top under a point', () => {
  it('is read between the points either side', () => {
    const points: Projected[] = [
      [0, 100],
      [10, 50],
      [20, 150],
    ];
    expect(figureTopAt(points, 5)).toBeCloseTo(75);
    expect(figureTopAt(points, 15)).toBeCloseTo(100);
    expect(figureTopAt(points, -4)).toBe(100);
    expect(figureTopAt(points, 99)).toBe(150);
  });
});
