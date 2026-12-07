/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TGridRect } from '../../../common/sceneGridCheck';
import {
  GRID_CHECK_LEVELS,
  LEVEL_TOLERANCE_DB,
  judgeGridHeights,
  levelFraction,
  type IGridLevelReading,
} from '../../../common/sceneGridHeights';

/**
 * A graph scene draws each level at the height the dB scale beside the graph
 * gives it (Ivan, 2026-12-07: "wave height 100% to reach 0 db always ... so
 * it always matches the dbs on the right"). The four graph scenes FluidEQ
 * shipped drew their own heights - Neon City's towers topped out at -20 to
 * -30 dB on the scale while music played - and the grid check passed them,
 * because it only looked across. These hold what the check now says about
 * heights, each wrong scene beside the right one it is told from.
 */
describe('a graph scene’s heights against the dB scale', () => {
  // Ridgeline's band: the scale from 0.6 to 0.92 of the panel.
  const RECT: TGridRect = [0.1, 0.99, 0.6, 0.92];

  /** How far up the panel `db` reaches when drawn as `drawn(db)`. */
  const readings = (
    drawn: (db: number) => number | undefined,
    rect: TGridRect = RECT,
  ): IGridLevelReading[] =>
    GRID_CHECK_LEVELS.map((db) => {
      const at = drawn(db);
      return at === undefined
        ? { db }
        : { db, reach: rect[2] + (rect[3] - rect[2]) * levelFraction(at) };
    });

  it('passes a scene that draws every level on its line', () => {
    const verdict = judgeGridHeights(
      RECT,
      readings((db) => db),
    );
    expect(verdict.ok).toBe(true);
    expect(verdict.diagnosis).toBe('pass');
    expect(verdict.offsetDb).toBeCloseTo(0, 6);
    expect(verdict.scale).toBeCloseTo(1, 6);
  });

  it('passes a miss inside the tolerance and fails one just past it', () => {
    const inside = judgeGridHeights(
      RECT,
      readings((db) => db + LEVEL_TOLERANCE_DB * 0.9),
    );
    const past = judgeGridHeights(
      RECT,
      readings((db) => db + LEVEL_TOLERANCE_DB * 1.1),
    );
    expect(inside.ok).toBe(true);
    expect(past.ok).toBe(false);
    expect(past.diagnosis).toBe('high');
  });

  it('calls a scene drawn under its lines low, and one over them high', () => {
    expect(
      judgeGridHeights(
        RECT,
        readings((db) => db - 8),
      ).diagnosis,
    ).toBe('low');
    expect(
      judgeGridHeights(
        RECT,
        readings((db) => db + 8),
      ).diagnosis,
    ).toBe('high');
  });

  it('calls a scene that ignores the wave’s height squashed', () => {
    // Neon City's old way: its own heights, so a wave lowered to half left
    // its 0 dB 13 dB under the line while -30 stayed near its own.
    const verdict = judgeGridHeights(
      RECT,
      readings((db) => db * 0.5 - 13),
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.diagnosis).toBe('squashed');
    expect(verdict.scale).toBeCloseTo(0.5, 6);
  });

  it('calls a scene that overshoots its scale stretched', () => {
    const verdict = judgeGridHeights(
      RECT,
      readings((db) => db * 1.6 + 9),
    );
    expect(verdict.diagnosis).toBe('stretched');
  });

  it('calls a scene that bends where the scale is straight uneven', () => {
    // Right at the ends of the levels, 4 dB off in the middle: a curve.
    const verdict = judgeGridHeights(
      RECT,
      readings((db) => (db === -15 ? db - 4 : db)),
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.diagnosis).toBe('uneven');
  });

  it('calls a scene that rose for no level flat', () => {
    const verdict = judgeGridHeights(
      RECT,
      readings(() => undefined),
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.diagnosis).toBe('flat');
  });

  it('fails a scene that rose for some levels and not the others', () => {
    const verdict = judgeGridHeights(
      RECT,
      readings((db) => (db === -30 ? undefined : db)),
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.levels.find(({ db }) => db === -30)?.ok).toBe(false);
  });

  it('reads a band hanging from the top, its floor over its ceiling', () => {
    const hanging: TGridRect = [0.1, 0.99, 0.92, 0.6];
    expect(
      judgeGridHeights(
        hanging,
        readings((db) => db, hanging),
      ).ok,
    ).toBe(true);
    expect(
      judgeGridHeights(
        hanging,
        readings((db) => db - 8, hanging),
      ).diagnosis,
    ).toBe('low');
  });

  it('measures misses on the band it is handed, not the panel', () => {
    // The same reach is right on Ridgeline's band and 25 dB high on a band
    // half as tall: the wave lowered to half moves the line, not the scene.
    const reach = RECT[2] + (RECT[3] - RECT[2]) * levelFraction(-15);
    const lowered: TGridRect = [0.1, 0.99, 0.6, 0.76];
    const onFull = judgeGridHeights(RECT, [{ db: -15, reach }]);
    const onLowered = judgeGridHeights(lowered, [{ db: -15, reach }]);
    expect(onFull.levels[0].errorDb).toBeCloseTo(0, 6);
    expect(onLowered.levels[0].errorDb).toBeCloseTo(25, 6);
  });
});
