/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * HOW A STANDARD LOOK'S FIGURE IS BUILT UP AND HOW IT ANSWERS THE MUSIC,
 * on top of its form (Ivan, 2026-12-16: "the graph styles are kind of being
 * limited by the engine, let's make sure the engine can draw and have more
 * options for standard viz").
 *
 * A look was a form plus its colours, glow and texture. The twenty themes
 * of 2026-12-16 each wanted a figure of their own - a honeycomb's lit cells,
 * an arcade's lamps, a sandstone's strata, obsidian's glass, copper's sheen,
 * frost and sparks in the air - and the only way to get one was a form
 * nobody else had taken. These settings are made of the figure any form
 * already draws, so each multiplies every form instead of adding one:
 *
 * - `cut`: the body cut into LED segments, square pixels or round lamps,
 *   or ruled in strata, every `cutSize` pixels up from the floor;
 * - `finish`: the light on the body: glass (a lit rim and a shaded floor),
 *   satin (soft volume), or sheen (a band of light the music carries across);
 * - `pulse`: how much the body flares in its own colours on a beat;
 * - `particles`: sparks thrown up on the beat, motes rising with the level,
 *   or flakes falling with the treble and melting on the figure, with
 *   `particleAmount` saying how many.
 *
 * FORWARD-COMPATIBLE BY CONSTRUCTION. Each is an ordinary setting of a
 * look's tuning, so a graph pack carries them in its `tuning` like any
 * other (`graphPack.ts` keeps every number, switch and word it is given), an
 * older FluidEQ ignores names it does not know and draws the form as it
 * always did, and nothing here needs the pack format's schema raised.
 * Absent, each reads as off: every look and pack made before them draws
 * exactly as it did.
 */

export type TBodyCut = 'none' | 'segments' | 'pixels' | 'lamps' | 'strata';
export type TBodyFinish = 'flat' | 'glass' | 'satin' | 'sheen';
export type TGraphParticles = 'none' | 'sparks' | 'motes' | 'flakes';

export const BODY_CUTS: readonly TBodyCut[] = [
  'none',
  'segments',
  'pixels',
  'lamps',
  'strata',
];
export const BODY_FINISHES: readonly TBodyFinish[] = [
  'flat',
  'glass',
  'satin',
  'sheen',
];
export const GRAPH_PARTICLES: readonly TGraphParticles[] = [
  'none',
  'sparks',
  'motes',
  'flakes',
];

/**
 * A cell's pitch in CSS pixels. Under five, a cell's gap is a single pixel
 * and its light two: the body reads as a grey mesh, not as lamps. Past
 * thirty-two a figure a quarter of the plot high is three cells.
 */
export const MIN_CUT_SIZE = 5;
export const MAX_CUT_SIZE = 32;
export const DEFAULT_CUT_SIZE = 9;
export const MIN_PULSE = 0;
export const MAX_PULSE = 1;
export const MIN_PARTICLE_AMOUNT = 0.1;
export const MAX_PARTICLE_AMOUNT = 1;
export const DEFAULT_PARTICLE_AMOUNT = 0.5;

export interface IGraphFinish {
  /** How the body is cut: whole, segments, pixels, round lamps, or ruled. */
  cut: TBodyCut;
  /** A cell's pitch, in CSS pixels, counted up from the floor. */
  cutSize: number;
  /** The light on the body. */
  finish: TBodyFinish;
  /** How much the body flares on a beat, 0 not at all. */
  pulse: number;
  /** What the music throws into the air over the figure. */
  particles: TGraphParticles;
  /** How many of them, 0.1 to 1. */
  particleAmount: number;
}

/** Off, every one: how every look made before them draws. */
export const DEFAULT_GRAPH_FINISH: IGraphFinish = {
  cut: 'none',
  cutSize: DEFAULT_CUT_SIZE,
  finish: 'flat',
  pulse: 0,
  particles: 'none',
  particleAmount: DEFAULT_PARTICLE_AMOUNT,
};

const isOneOf = <T extends string>(
  list: readonly T[],
  value: unknown,
): value is T => typeof value === 'string' && list.includes(value as T);

const readRange = (
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback;

/**
 * The settings read from a stored tuning, a look file or a pack: a word this
 * app does not know, a number out of range, NaN or a missing key each land
 * on the setting's own default instead of reaching the drawing loop.
 */
export const readGraphFinish = (
  source: Record<string, unknown>,
): IGraphFinish => ({
  cut: isOneOf(BODY_CUTS, source.cut) ? source.cut : DEFAULT_GRAPH_FINISH.cut,
  cutSize: Math.round(
    readRange(
      source.cutSize,
      MIN_CUT_SIZE,
      MAX_CUT_SIZE,
      DEFAULT_GRAPH_FINISH.cutSize,
    ),
  ),
  finish: isOneOf(BODY_FINISHES, source.finish)
    ? source.finish
    : DEFAULT_GRAPH_FINISH.finish,
  pulse: readRange(
    source.pulse,
    MIN_PULSE,
    MAX_PULSE,
    DEFAULT_GRAPH_FINISH.pulse,
  ),
  particles: isOneOf(GRAPH_PARTICLES, source.particles)
    ? source.particles
    : DEFAULT_GRAPH_FINISH.particles,
  particleAmount: readRange(
    source.particleAmount,
    MIN_PARTICLE_AMOUNT,
    MAX_PARTICLE_AMOUNT,
    DEFAULT_GRAPH_FINISH.particleAmount,
  ),
});

/** Whether the body is cut or lit: work for the figure's body painter. */
export const hasBodyFinish = (finish: IGraphFinish): boolean =>
  finish.cut !== 'none' || finish.finish !== 'flat';

/** Whether any of the four is on: work for this frame at all. */
export const hasGraphFinish = (finish: IGraphFinish): boolean =>
  hasBodyFinish(finish) || finish.pulse > 0 || finish.particles !== 'none';
