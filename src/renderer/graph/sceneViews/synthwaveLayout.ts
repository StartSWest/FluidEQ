/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IAnalysisBand, IAnalysisPlot } from '../analysis/analysisFrame';
import {
  clampUnit,
  hash01,
  levelAtX,
  type ISceneMusic,
  type ISceneReading,
} from './sceneFrame';
import { createPeakHold, holdPeaks, type IPeakHold } from './scenePieces';

/**
 * SYNTHWAVE's layout: where every part of the picture stands and how the
 * music moves it, shared by the page's drawing (`synthwave.ts`) and the
 * engine's (`engineLooks/synthwaveLook.ts`) so the two paint one picture.
 *
 * Back to front: a dusk sky glowing toward the horizon, stars, a striped sun
 * whose cuts slide down through it, a far range of mountains standing in
 * front of the sun's foot, the floor's glow and the sun's broken reflection
 * on it, the rolling neon grid, the spectrum as a near range mirrored from
 * the middle, and the horizon line. Ivan, 2026-11-29: "put back the standard
 * viz that was on the old blue, that moon and thing was so nice but lets
 * make it nicer". The 2.0 picture had the grid, the sun and one range; the
 * sky, the far range, the reflection and the sliding cuts are what made it
 * nicer, each moved by a different part of the music:
 *
 *  - the bass rolls the floor faster and swells the sun;
 *  - the beat flashes the grid and opens the sun's glow and the horizon;
 *  - the mids lift the far range a little;
 *  - the treble makes the stars twinkle;
 *  - the loudness lights the sky and the reflection;
 *  - the spectrum is the near range, bass at both sides and treble in the
 *    saddle under the sun, so the sun stands in a gap between two ranges
 *    as it does in every picture of this; with the bass in the middle (2.0)
 *    the loudest band covered the sun's foot and every one of its cuts.
 */

/** Where the horizon sits, as a share of the band from its top. */
const HORIZON = 0.58;
/** The sun's radius against the band's depth and the plot's width. */
const SUN_DEPTH = 0.31;
const SUN_WIDTH = 0.15;
/** How far the sun's middle stands above the horizon, in radii. */
const SUN_RISE = 0.72;
/** Rails across the floor, and rungs between the horizon and the viewer. */
export const RAILS = 26;
export const RUNGS = 14;
/** Stars in the sky, and points along each half of the near range. */
const STARS = 110;
export const RANGE_POINTS = 48;
/** Points across the window of the far range. */
export const FAR_POINTS = 96;
/** Most cuts across the sun's lower half, which the shader loops over. */
export const SUN_CUTS = 9;
/** The near range's height against the band, and the far one's. */
const NEAR_TALL = 0.24;
const FAR_LOW = 0.035;
const FAR_TALL = 0.2;
/** The rocks: the window's floor darkened this much, the near range most. */
export const NEAR_ROCK_DARKER = 0.35;
export const FAR_ROCK_DARKER = 0.04;
/** The dusk on the far range's slopes, top and foot, and its ridge line. */
export const FAR_LIT_TOP = 0.16;
export const FAR_LIT_FOOT = 0.34;
export const FAR_EDGE_ALPHA = 0.75;
/** Where a rail meets the horizon and the viewer's edge, `at` -0.5..0.5. */
export const RAIL_FAR = 0.04;
export const RAIL_NEAR = 2.2;

export interface ISynthwaveState {
  /** How far the floor has rolled, in rungs. */
  roll: number;
  /** How far the sun's cuts have slid down, in cuts. */
  slide: number;
  /** The near range's height out from the middle, and its ridge held. */
  ridge: Float64Array;
  peaks: IPeakHold;
  /** The spectrum read across the range before it is smoothed. */
  raw: Float64Array;
  /** The far range's height, 0..1 of its own reach, across the window. */
  far: Float64Array;
}

export const createSynthwaveState = (): ISynthwaveState => ({
  roll: 0,
  slide: 0,
  ridge: new Float64Array(RANGE_POINTS + 1),
  peaks: createPeakHold(),
  raw: new Float64Array(RANGE_POINTS + 1),
  far: new Float64Array(FAR_POINTS + 1),
});

/** Smooth value noise along one axis, 0..1, from `hash01`. */
const noise = (x: number): number => {
  const cell = Math.floor(x);
  const t = x - cell;
  const ease = t * t * (3 - 2 * t);
  return hash01(cell) * (1 - ease) + hash01(cell + 1) * ease;
};

/**
 * The far range's outline at `u` across the window, 0..1: three octaves of
 * noise, so it reads as a real ridge line rather than a wave.
 */
const farOutline = (u: number): number =>
  0.58 * noise(u * 4.3 + 1.7) +
  0.29 * noise(u * 10.1 + 9.2) +
  0.13 * noise(u * 23.7 + 4.4);

/** How far the floor's rails fan out, against the window's width. */
export const railSpread = (windowWidth: number): number => windowWidth * 1.6;
/** How bright the grid flashes on the beat. */
export const gridFlash = (pulse: number): number => pulse * 0.45;
/** The horizon line's light, brighter on the beat. */
export const horizonAlpha = (pulse: number): number => 0.65 + pulse * 0.35;
/** The near ridge's wide glow line: brighter on the beat and with the Glow. */
export const ridgeGlowAlpha = (pulse: number, glow: number): number =>
  0.28 + pulse * 0.2 + glow * 0.25;
/** The sun's glow: how far it reaches against the sun, and its light. */
export const sunGlowReach = (pulse: number): number => 1.55 + pulse * 0.35;
export const sunGlowAlpha = (pulse: number, glow: number): number =>
  0.24 + pulse * 0.18 + glow * 0.2;
/** The stars' light, brighter with the treble. */
export const starAlpha = (treble: number): number => 0.35 + treble * 0.55;

/**
 * The sky's glow at the horizon and the floor's under it: lit by the
 * loudness, and on a light window (`dark` 0) a tint rather than a dusk.
 */
export const skyGlowAlpha = (energy: number, dark: number): number =>
  (0.28 + 0.32 * dark) * (0.6 + 0.4 * clampUnit(energy));
/** The sun's reflection on the floor, lit by the loudness. */
export const reflectionAlpha = (energy: number, dark: number): number =>
  (0.42 + 0.38 * dark) * (0.55 + 0.45 * clampUnit(energy));

/** How tall the near range may stand in a copy's band. */
export const rangeHeight = (band: IAnalysisBand): number =>
  (band.bottom - band.top) * NEAR_TALL;

/** The far range's reach: its lowest and its tallest, in a copy's band. */
export const farReach = (
  band: IAnalysisBand,
  mid: number,
): { low: number; tall: number } => {
  const depth = band.bottom - band.top;
  return {
    low: depth * FAR_LOW,
    tall: depth * FAR_TALL * (1 + 0.18 * clampUnit(mid)),
  };
};

/**
 * One frame's reading, once for every copy: the floor rolled on at the
 * music's pace, the cuts slid down, the near range read bass at the sides
 * and treble in the middle with its ridge held, and the far range laid out
 * across the window. Answers whether a held ridge is still falling.
 */
export const readSynthwave = (
  reading: Pick<
    ISceneReading,
    'plot' | 'music' | 'xs' | 'levels' | 'deltaMs' | 'window'
  >,
  state: ISynthwaveState,
): boolean => {
  const { plot, music, xs, levels } = reading;
  state.roll = (state.roll + music.step * (1.2 + music.bass * 2.6)) % 1000;
  state.slide = (state.slide + music.step * (0.35 + music.energy * 0.5)) % 1000;
  const width = plot.right - plot.left;
  const { raw } = state;
  for (let out = 0; out <= RANGE_POINTS; out += 1) {
    raw[out] = clampUnit(
      levelAtX(xs, levels, plot.left + (out / RANGE_POINTS) * width),
    );
  }
  // Each point with two neighbours a side, so the range reads as rock and
  // not as the spectrum's every wobble; the middle (the treble) mirrors onto
  // itself. Raised to a power, a quiet band sinks and a loud one stands as a
  // peak; tapered toward the middle, the saddle under the sun stays open
  // however loud the treble is.
  const reflect = (index: number) =>
    raw[index > RANGE_POINTS ? 2 * RANGE_POINTS - index : Math.max(0, index)];
  for (let out = 0; out <= RANGE_POINTS; out += 1) {
    const smooth =
      reflect(out - 2) * 0.1 +
      reflect(out - 1) * 0.2 +
      reflect(out) * 0.4 +
      reflect(out + 1) * 0.2 +
      reflect(out + 2) * 0.1;
    const taper = 0.4 + 0.6 * (1 - out / RANGE_POINTS) ** 0.8;
    state.ridge[out] = smooth ** 1.15 * taper;
  }
  // The far range's rock is the window's, spread across it whatever its
  // width; its outline dips where the sun stands, so the sun sits in a
  // saddle between two shoulders as it does in every picture of this.
  const centre = (plot.left + plot.right) / 2;
  const windowWidth = Math.max(1, reading.window.width);
  for (let at = 0; at <= FAR_POINTS; at += 1) {
    const x = (at / FAR_POINTS) * windowWidth;
    const away = Math.min(1, Math.abs(x - centre) / (width * 0.2));
    state.far[at] = farOutline(x / windowWidth) * (0.25 + 0.75 * away * away);
  }
  return holdPeaks(state.peaks, state.ridge, RANGE_POINTS + 1, reading.deltaMs);
};

/**
 * Where one copy's picture stands, drawn the right way up: its horizon, the
 * floor's near edge and the sky's far one (the window's edges when this is
 * the only copy, the band's own when the wave is mirrored), its middle, and
 * its sun's middle and radius, which the bass swells and the kick nudges.
 */
export const synthwaveCopy = (
  band: IAnalysisBand,
  copies: number,
  plot: IAnalysisPlot,
  windowHeight: number,
  music: Pick<ISceneMusic, 'bass' | 'pulse'>,
) => {
  const depth = band.bottom - band.top;
  let near = band.bottom;
  let sky = band.top;
  if (copies === 1) {
    near = band.flipped ? band.top + band.bottom : windowHeight;
    sky = band.flipped ? band.top + band.bottom - windowHeight : 0;
  }
  const rest = Math.min(
    depth * SUN_DEPTH,
    (plot.right - plot.left) * SUN_WIDTH,
  );
  const sun = rest * (1 + clampUnit(music.bass) * 0.05 + music.pulse * 0.03);
  const horizon = band.top + depth * HORIZON;
  return {
    horizon,
    near,
    sky,
    cx: (plot.left + plot.right) / 2,
    sun,
    sunY: horizon - rest * SUN_RISE,
  };
};

/**
 * The cuts across the sun's lower half, each handed over as its top and
 * height: none above the sun's middle, thin under it and thicker toward the
 * horizon, sliding down by `slide` so a new one is born at the middle as the
 * last sinks under the horizon. Only what shows above the horizon is cut.
 */
export const sunCuts = (
  sunY: number,
  radius: number,
  horizon: number,
  slide: number,
  cut: (y: number, height: number) => void,
): void => {
  const from = sunY + radius * 0.06;
  const span = Math.max(1, horizon - from);
  const phase = slide % 1;
  // A little closer together near the middle, as if seen in perspective.
  const at = (along: number) => from + span * along ** 1.25;
  for (let k = 0; k < SUN_CUTS; k += 1) {
    const along = (k + phase) / SUN_CUTS;
    const y = at(along);
    const pitch = at((k + 1 + phase) / SUN_CUTS) - y;
    // Each cut takes a share of its pitch, a hairline at the middle and
    // most of it at the horizon: the sun dissolving into its stripes.
    const height = Math.max(0.6, pitch * (0.12 + 0.58 * along));
    const top = y;
    const bottom = Math.min(horizon, top + height);
    if (bottom > top && top < horizon) {
      cut(top, bottom - top);
    }
  }
};

/** The far range's top at `x`, from the heights the reading laid out. */
export const farTopAt = (
  state: ISynthwaveState,
  x: number,
  windowWidth: number,
  horizon: number,
  reach: { low: number; tall: number },
): number => {
  const at = clampUnit(x / Math.max(1, windowWidth)) * FAR_POINTS;
  const j = Math.min(FAR_POINTS - 1, Math.floor(at));
  const t = at - j;
  const height = state.far[j] * (1 - t) + state.far[j + 1] * t;
  return horizon - reach.low - reach.tall * height;
};

/**
 * The top of the land at `x`: the far range, or the near one where it
 * stands taller. What the stars keep above, since the engine lays them over
 * the picture and the page under the mountains, and both must agree.
 */
export const landTopAt = (
  state: ISynthwaveState,
  x: number,
  plot: IAnalysisPlot,
  windowWidth: number,
  horizon: number,
  reach: { low: number; tall: number },
  tall: number,
): number => {
  const farTop = farTopAt(state, x, windowWidth, horizon, reach);
  const half = (plot.right - plot.left) / 2;
  const centre = plot.left + half;
  const out =
    RANGE_POINTS -
    Math.round((Math.abs(x - centre) / Math.max(1, half)) * RANGE_POINTS);
  if (out < 0) {
    return farTop;
  }
  const { held } = state.peaks;
  const level = Math.max(state.ridge[out], out < held.length ? held[out] : 0);
  return Math.min(farTop, horizon - level * tall);
};

/**
 * Every star of a sky from `top` down to the land: where and how big.
 * None on the sun or its glow, and none behind the mountains.
 */
export const placeStars = (
  music: Pick<ISceneMusic, 'clock' | 'treble'>,
  windowWidth: number,
  top: number,
  horizon: number,
  avoid: { x: number; y: number; radius: number },
  below: (x: number) => number,
  star: (x: number, y: number, size: number) => void,
): void => {
  for (let index = 0; index < STARS; index += 1) {
    const x = hash01(index * 3.7) * windowWidth;
    // Thicker toward the top of the sky, as a dusk thins them at its foot.
    const down = hash01(index * 9.1);
    const y = top + down * down * (horizon - top) * 0.92;
    const isHidden =
      Math.hypot(x - avoid.x, y - avoid.y) < avoid.radius || y > below(x) - 2;
    if (!isHidden) {
      const twinkle =
        0.4 +
        0.6 *
          Math.abs(Math.sin(music.clock * (1.5 + hash01(index) * 3) + index));
      const size =
        0.6 + twinkle * (0.6 + music.treble * 1.3) * hash01(index * 1.9);
      star(x, y, size);
    }
  }
};

/**
 * The near range's ridge, right to left through the middle: each point's x
 * and y, and where its ridge of a moment ago is held when Lit peaks shows it.
 */
export const traceRange = (
  state: ISynthwaveState,
  accents: boolean,
  plot: IAnalysisPlot,
  cx: number,
  horizon: number,
  tall: number,
  point: (x: number, y: number, heldY: number | undefined) => void,
): void => {
  const width = plot.right - plot.left;
  for (let at = RANGE_POINTS; at >= -RANGE_POINTS; at -= 1) {
    const out = RANGE_POINTS - Math.abs(at);
    // A little roughness of its own, so the range reads as rock.
    const rough = 0.88 + 0.12 * hash01(Math.round(at * 1.3) + 11);
    const x = cx + (at / RANGE_POINTS) * (width / 2);
    const isHeld = accents && state.peaks.held[out] - state.ridge[out] > 0.03;
    point(
      x,
      horizon - state.ridge[out] * tall * rough,
      isHeld ? horizon - state.peaks.held[out] * tall * rough : undefined,
    );
  }
};

/** How far down the floor the sun's reflection reaches, of its depth. */
export const REFLECTION_REACH = 0.55;

/**
 * The sun's reflection at `y` on the floor: its light, 0..1 of the whole,
 * and its half width against the sun's radius. A column of light that
 * narrows and fades toward the viewer and ripples in bands that roll with
 * the rungs. Drawn as fine rows it was lost among the rungs, which crowd
 * just as thickly at the horizon.
 */
export const reflectionAt = (
  y: number,
  horizon: number,
  near: number,
  roll: number,
): { light: number; half: number } => {
  const depth = Math.max(1, near - horizon);
  const deep = clampUnit((y - horizon) / (depth * REFLECTION_REACH));
  const f = clampUnit((y - horizon) / depth);
  const ripple =
    0.6 + 0.4 * Math.sin(2 * Math.PI * (Math.sqrt(f) * RUNGS * 2 - roll * 2));
  return {
    light: (1 - deep) ** 1.5 * ripple,
    half: 0.95 * (1 - deep * 0.45),
  };
};
