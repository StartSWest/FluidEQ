/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { MAX_GAIN, MIN_GAIN } from './constants';
import type { TGridRect } from './sceneGridCheck';

/**
 * Whether a graph scene draws the music at the height the graph's dB scale
 * gives it: the grid check's second half (`sceneGridCheck.ts` is the first,
 * across). Ivan, 2026-12-07: "wave high needs to match ... wave height 100%
 * to reach 0 db always but if user reduces it we need to scale the graph down
 * too so it always matches the dbs on the right".
 *
 * The scale on the graph's right reads dB under the programme's own peak,
 * 0 dB on its top line and -40 on its floor, and it moves and shrinks with
 * the wave's height and position (`liveLevelScaleFor`). A scene is handed
 * the same two lines as its band's floor and ceiling (`uSpectrumRect.z` and
 * `.w`, `sceneSpectrumRectFor`), and the spectrum it reads is on the same
 * forty decibels (`fillSpectrumTexels`: 0 at -40 dB, 1 at the peak), so a
 * reading `v` belongs at `mix(r.z, r.w, v)`. The four graph scenes FluidEQ
 * shipped drew their own heights instead: Neon City's tallest towers stood at
 * -20 to -30 dB on that scale while music played.
 *
 * The window plays the scene the whole band at one level at a time and reads
 * how far up the band the picture changed (`sceneGridReading.ts`); this is
 * what that is held to, for the Studio's AI and for Publish alike.
 */

/**
 * The levels, one at a time, in dB under the peak: a quarter of the way up,
 * the middle of the scale and the top line. Three, so a scene drawn too low,
 * one squashed into part of the band and one that bends (a curve where the
 * scale is straight) each show. Upwards, so Publish's strip of the scale
 * fills from its left like the frequency ruler beside it.
 */
export const GRID_CHECK_LEVELS: readonly number[] = [-30, -15, 0];

/** The band's depth: the scale's floor is this far under its top line. */
export const BAND_DEPTH_DB = MAX_GAIN - MIN_GAIN;

/** A level's place up the band: 0 on the floor, 1 on the top line. */
export const levelFraction = (db: number) => 1 + db / BAND_DEPTH_DB;

/**
 * Where the picture changed for one level: how far up the panel its change
 * reaches, 0 at the bottom edge to 1 at the top. Absent: nothing rose.
 */
export interface IGridLevelReading {
  db: number;
  reach?: number;
}

/**
 * How far a level may be drawn from its line. Two decibels is a twentieth of
 * the scale, a few pixels on any graph, and less than the eye can tell from
 * the line; past it the miss is the scene's.
 */
export const LEVEL_TOLERANCE_DB = 2;

export interface IGridLevelVerdict {
  db: number;
  /** Where its line is, up the panel 0..1. */
  expected: number;
  reach?: number;
  /** The level the scale has where the picture's change reached. */
  drawnDb?: number;
  /** Decibels from the line, positive drawn higher. */
  errorDb?: number;
  ok: boolean;
}

/**
 * What is wrong, when something is: nothing rose for any level, the whole
 * picture drawn too low or too high, squashed into less of the band or
 * stretched past it, or neither alone.
 */
export type THeightDiagnosis =
  'pass' | 'flat' | 'low' | 'high' | 'squashed' | 'stretched' | 'uneven';

export interface IGridHeightsVerdict {
  levels: IGridLevelVerdict[];
  ok: boolean;
  diagnosis: THeightDiagnosis;
  /** The mean miss, in dB, positive drawn higher. */
  offsetDb: number;
  /** How many dB the scene moves for one of the scale's: 1 is right. */
  scale: number;
}

const levelVerdict = (
  rect: TGridRect,
  { db, reach }: IGridLevelReading,
): IGridLevelVerdict => {
  const depth = rect[3] - rect[2];
  const expected = rect[2] + depth * levelFraction(db);
  if (reach === undefined || Math.abs(depth) < 1e-6) {
    return { db, expected, ok: false };
  }
  const drawnDb = ((reach - rect[2]) / depth - 1) * BAND_DEPTH_DB;
  const errorDb = drawnDb - db;
  return {
    db,
    expected,
    reach,
    drawnDb,
    errorDb,
    ok: Math.abs(errorDb) <= LEVEL_TOLERANCE_DB,
  };
};

/**
 * The drawn levels against the played ones as a line: its height at their
 * middle is the offset, its slope how far the scene moves per dB.
 */
const fitLevels = (levels: IGridLevelVerdict[]) => {
  const drawn = levels.flatMap(({ db, drawnDb }) =>
    drawnDb === undefined ? [] : [{ db, drawnDb }],
  );
  if (drawn.length === 0) {
    return { offset: 0, scale: 1 };
  }
  const meanDb = drawn.reduce((sum, { db }) => sum + db, 0) / drawn.length;
  const offset =
    drawn.reduce((sum, { db, drawnDb }) => sum + drawnDb - db, 0) /
    drawn.length;
  const spread = drawn.reduce((sum, { db }) => sum + (db - meanDb) ** 2, 0);
  const meanDrawn = meanDb + offset;
  const scale =
    spread > 0
      ? drawn.reduce(
          (sum, { db, drawnDb }) => sum + (db - meanDb) * (drawnDb - meanDrawn),
          0,
        ) / spread
      : 1;
  return { offset, scale };
};

const diagnose = (
  levels: IGridLevelVerdict[],
  offset: number,
  scale: number,
): THeightDiagnosis => {
  if (levels.every(({ ok }) => ok)) {
    return 'pass';
  }
  if (levels.every(({ drawnDb }) => drawnDb === undefined)) {
    return 'flat';
  }
  const dbs = levels.map(({ db }) => db);
  const across = Math.max(...dbs) - Math.min(...dbs);
  // The fitted line's ends, from the levels' middle: past the tolerance
  // there, how far the scene moves per dB is what is wrong.
  if (Math.abs(scale - 1) * (across / 2) > LEVEL_TOLERANCE_DB) {
    return scale < 1 ? 'squashed' : 'stretched';
  }
  if (Math.abs(offset) > LEVEL_TOLERANCE_DB) {
    return offset < 0 ? 'low' : 'high';
  }
  return 'uneven';
};

export const judgeGridHeights = (
  rect: TGridRect,
  readings: readonly IGridLevelReading[],
): IGridHeightsVerdict => {
  const levels = readings.map((reading) => levelVerdict(rect, reading));
  const { offset, scale } = fitLevels(levels);
  const diagnosis = diagnose(levels, offset, scale);
  return {
    levels,
    ok: diagnosis === 'pass',
    diagnosis,
    offsetDb: offset,
    scale,
  };
};
