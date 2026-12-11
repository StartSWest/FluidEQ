/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { MAX_GAIN, MIN_GAIN } from 'common/constants';
import type { IChartPointData } from '../../graph/ChartController';

/**
 * The sound an idea's picture is drawn from, as the small texture its shader
 * reads (`ideaShaders.ts`): 64 levels across by 8 rows - now, the peaks, and
 * the last six moments.
 */

export const IDEA_LEVELS = 64;
export const IDEA_ROWS = 8;
/** Seconds between one remembered moment and the next. */
const MOMENT = 0.11;
/** How fast a peak comes down, of its whole height a second. */
const PEAK_FALL = 0.45;

const hash = (n: number) => {
  const s = Math.sin(n * 12.9898) * 43758.5453;
  return s - Math.floor(s);
};
const noise = (x: number) => {
  const i = Math.floor(x);
  const f = x - i;
  const k = f * f * (3 - 2 * f);
  return hash(i) * (1 - k) + hash(i + 1) * k;
};
const hump = (x: number, at: number, wide: number) =>
  Math.exp(-(((x - at) / wide) ** 2));

/** A song that is not playing: a spectrum at `seconds`, 0 to 1 at `x`. */
export const pretendLevel = (x: number, seconds: number) => {
  const beat = Math.exp(-(seconds * 1.05 - Math.floor(seconds * 1.05)) * 4.5);
  const body =
    0.78 * hump(x, 0.13, 0.1) +
    0.46 * hump(x, 0.33, 0.1) +
    0.56 * hump(x, 0.55, 0.1) +
    0.4 * hump(x, 0.75, 0.09) +
    0.24 * hump(x, 0.92, 0.07);
  const level =
    (body + 0.06) * (0.6 + 0.6 * noise(x * 17 + seconds * 0.8)) +
    0.1 * noise(x * 46 - seconds * 2) * (1 - x * 0.6) +
    0.2 * beat * hump(x, 0.11, 0.1);
  return Math.min(1, Math.max(0, level));
};

const byte = (level: number) => Math.round(255 * level);
const across = (at: number) => at / (IDEA_LEVELS - 1);

/** One moment of the song that is not playing, for a picture at rest. */
export const stillSound = (seconds: number): Uint8Array => {
  const data = new Uint8Array(IDEA_LEVELS * IDEA_ROWS);
  for (let at = 0; at < IDEA_LEVELS; at += 1) {
    const x = across(at);
    data[at] = byte(pretendLevel(x, seconds));
    let peak = 0;
    for (let back = 0; back <= 0.6; back += 0.1) {
      peak = Math.max(
        peak,
        pretendLevel(x, seconds - back) - PEAK_FALL * back * 0.6,
      );
    }
    data[IDEA_LEVELS + at] = byte(Math.max(0, peak));
    for (let row = 2; row < IDEA_ROWS; row += 1) {
      data[row * IDEA_LEVELS + at] = byte(
        pretendLevel(x, seconds - (row - 1) * MOMENT),
      );
    }
  }
  return data;
};

/** The graph's points as 64 levels, 0 at the foot of its scale to 1 at the top. */
export const levelsOf = (points: readonly IChartPointData[]): Float32Array => {
  const levels = new Float32Array(IDEA_LEVELS);
  points.forEach(({ y }, index) => {
    const at = Math.min(
      IDEA_LEVELS - 1,
      Math.floor((index / points.length) * IDEA_LEVELS),
    );
    const level = (y - MIN_GAIN) / (MAX_GAIN - MIN_GAIN);
    levels[at] = Math.max(levels[at], Math.min(1, Math.max(0, level)));
  });
  return levels;
};

/** The texture of a picture that is moving, from one frame to the next. */
export const createMovingSound = () => {
  const data = new Uint8Array(IDEA_LEVELS * IDEA_ROWS);
  const now = new Float32Array(IDEA_LEVELS);
  const peaks = new Float32Array(IDEA_LEVELS);
  let last: number | undefined;
  let kept = 0;
  return (
    /** The music as it is; the song that is not playing without it. */
    music: Float32Array | undefined,
    seconds: number,
  ): Uint8Array => {
    const passed = last === undefined ? 0 : Math.max(0, seconds - last);
    const first = last === undefined;
    last = seconds;
    for (let at = 0; at < IDEA_LEVELS; at += 1) {
      const level = music ? music[at] : pretendLevel(across(at), seconds);
      // Up at once and down over a moment, as every meter here moves.
      now[at] = Math.max(level, now[at] - passed * 1.8);
      peaks[at] = Math.max(now[at], peaks[at] - passed * PEAK_FALL);
    }
    const line = now.map((level) => level);
    if (first) {
      for (let row = 2; row < IDEA_ROWS; row += 1) {
        data.set(line.map(byte), row * IDEA_LEVELS);
      }
    }
    kept += passed;
    if (kept >= MOMENT) {
      kept = 0;
      data.copyWithin(
        3 * IDEA_LEVELS,
        2 * IDEA_LEVELS,
        (IDEA_ROWS - 1) * IDEA_LEVELS,
      );
      data.set(line.map(byte), 2 * IDEA_LEVELS);
    }
    data.set(line.map(byte), 0);
    data.set(peaks.map(byte), IDEA_LEVELS);
    return data;
  };
};
