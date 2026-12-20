/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What Publish says and draws of a graph scene's heights on the dB scale
 * (Ivan, 2026-12-07: "wave height 100% to reach 0 db always but if user
 * reduces it we need to scale the graph down too"). A scene on its frequency
 * lines and off its heights used to read as "Every tone lands on its line"
 * under "Off the grid"; each case stands beside the one that must not change.
 */

import type { TranslateVars, TranslationKey } from '../../../common/i18n';
import {
  GRID_CHECK_TONES,
  judgeGridCase,
  spectrumU,
  type IGridCaseReading,
  type TGridRect,
} from '../../../common/sceneGridCheck';
import {
  BAND_DEPTH_DB,
  GRID_CHECK_LEVELS,
} from '../../../common/sceneGridHeights';
import type { ISceneWave } from '../../../common/sceneWave';
import {
  DEFAULT_GRAPH_FREQUENCY_RANGE,
  GRAPH_FREQUENCY_SPANS,
} from '../../../renderer/graph/graphFrequencyRanges';
import {
  checkingHeightRuler,
  checkingStatus,
  heightRulerOf,
  problemOf,
  whereOf,
} from '../../../renderer/studio/publishGridWords';

const RECT: TGridRect = [0.05, 0.95, 0.1, 0.9];

/** A case on its frequency lines, its levels drawn where `drawn` says. */
const caseOf = (
  drawn: (db: number) => number | undefined,
  wave?: ISceneWave,
): IGridCaseReading => ({
  shape: 'graph',
  // The graph at its own span, which its name alone says.
  range: GRAPH_FREQUENCY_SPANS[DEFAULT_GRAPH_FREQUENCY_RANGE],
  ...(wave ? { wave } : {}),
  spectrumRect: RECT,
  tones: GRID_CHECK_TONES.map((hz) => ({
    hz,
    lit: { x: RECT[0] + (RECT[1] - RECT[0]) * spectrumU(hz), width: 0.004 },
  })),
  levels: GRID_CHECK_LEVELS.map((db) => {
    const at = drawn(db);
    return at === undefined
      ? { db }
      : {
          db,
          reach: RECT[2] + (RECT[3] - RECT[2]) * (1 + at / BAND_DEPTH_DB),
        };
  }),
});

/** The key and its values, as a translation would be handed them. */
const t = (key: TranslationKey, vars?: TranslateVars) =>
  vars ? `${key} ${JSON.stringify(vars)}` : key;

describe('Publish on a scene off the dB scale', () => {
  it('says the heights when every tone is on its line', () => {
    const onScale = problemOf(judgeGridCase(caseOf((db) => db)), 'en');
    const low = problemOf(judgeGridCase(caseOf((db) => db - 3.4)), 'en');
    expect(onScale.key).toBe('studio.publish.gridPassedLine');
    expect(low).toEqual({
      key: 'studio.publish.gridHeightsLow',
      values: { db: '3.4' },
    });
    expect(problemOf(judgeGridCase(caseOf((db) => db + 3.1)), 'de')).toEqual({
      key: 'studio.publish.gridHeightsHigh',
      values: { db: '3,1' },
    });
  });

  it('calls a scene that barely rises still, and one that rises some squashed', () => {
    const still = problemOf(
      judgeGridCase(caseOf((db) => -12 + db * 0.05)),
      'en',
    );
    const squashed = problemOf(
      judgeGridCase(caseOf((db) => -12 + db * 0.3)),
      'en',
    );
    expect(still.key).toBe('studio.publish.gridHeightsStill');
    expect(squashed).toEqual({
      key: 'studio.publish.gridHeightsSquashed',
      values: { percent: '30%' },
    });
    expect(problemOf(judgeGridCase(caseOf(() => undefined)), 'en').key).toBe(
      'studio.publish.gridHeightsFlat',
    );
  });

  it('says the tones first when a scene misses both', () => {
    const reading = caseOf((db) => db - 6);
    const shifted: IGridCaseReading = {
      ...reading,
      tones: reading.tones.map((tone) =>
        tone.lit
          ? { ...tone, lit: { ...tone.lit, x: tone.lit.x + 0.03 } }
          : tone,
      ),
    };
    expect(problemOf(judgeGridCase(shifted), 'en').key).toBe(
      'studio.publish.gridShiftedUp',
    );
  });

  it('names a case’s wave by the graph’s own sliders', () => {
    const graph = judgeGridCase(caseOf((db) => db)).case;
    const lowered = judgeGridCase(
      caseOf((db) => db, { height: 0.5, position: 0 }),
    );
    const lifted = judgeGridCase(
      caseOf((db) => db, { height: 0.5, position: 0.5 }),
    );
    expect(whereOf(graph, t, 'en')).toBe('studio.publish.gridOnGraph');
    expect(whereOf(lowered.case, t, 'en')).toBe(
      'studio.publish.gridOnGraph · graph.waveHeight 50%',
    );
    expect(whereOf(lifted.case, t, 'en')).toBe(
      'studio.publish.gridOnGraph · graph.waveHeight 50% · graph.wavePosition 50%',
    );
  });
});

describe('Publish’s strip of the dB scale', () => {
  const stripOf = (drawn: (db: number) => number | undefined) => {
    const { heights } = judgeGridCase(caseOf(drawn));
    if (!heights) {
      throw new Error('the case measured its levels');
    }
    return heightRulerOf(heights);
  };

  it('stands each level on its line, and a miss where it was drawn', () => {
    const right = stripOf((db) => db);
    right.tones.forEach(({ at, lit, ok }) => {
      expect(ok).toBe(true);
      expect(lit).toBeCloseTo(at, 6);
    });
    stripOf((db) => db - 3.4).tones.forEach(({ at, lit, ok }) => {
      expect(ok).toBe(false);
      expect(lit).toBeLessThan(at);
    });
    stripOf(() => undefined).tones.forEach(({ lit }) =>
      expect(lit).toBeUndefined(),
    );
    // The scale's ends sit inside the strip, so "0 dB" is not cut off.
    const names = right.tones.map(({ name }) => name);
    expect(names).toEqual(['−30 dB', '−15 dB', '0 dB']);
    expect(Math.max(...right.tones.map(({ at }) => at))).toBeLessThan(1);
  });

  it('fills from the left while the levels are built after the tones', () => {
    const builds = GRID_CHECK_TONES.length + 1;
    const states = (done: number) =>
      checkingHeightRuler(GRID_CHECK_LEVELS, GRID_CHECK_TONES, done).tones.map(
        ({ state }) => state,
      );
    expect(states(4)).toEqual(['waiting', 'waiting', 'waiting']);
    expect(states(builds)).toEqual(['trying', 'waiting', 'waiting']);
    expect(states(builds + 1)).toEqual(['done', 'trying', 'waiting']);
    expect(states(builds + 3)).toEqual(['done', 'done', 'done']);
  });

  it('counts tones, then heights, then the slope, in the status', () => {
    const builds = GRID_CHECK_TONES.length + 1;
    const say = (done: number) =>
      checkingStatus(GRID_CHECK_TONES, GRID_CHECK_LEVELS, done);
    expect(say(0)).toEqual({
      key: 'studio.publish.gridChecking',
      values: { done: '1', total: String(GRID_CHECK_TONES.length) },
    });
    expect(say(builds - 1).key).toBe('studio.publish.gridChecking');
    expect(say(builds)).toEqual({
      key: 'studio.publish.gridCheckingHeights',
      values: { done: '1', total: String(GRID_CHECK_LEVELS.length) },
    });
    expect(say(builds + GRID_CHECK_LEVELS.length - 1).values).toEqual({
      done: String(GRID_CHECK_LEVELS.length),
      total: String(GRID_CHECK_LEVELS.length),
    });
    // Then the tones again with the analyser slope on, from the first.
    expect(say(builds + GRID_CHECK_LEVELS.length)).toEqual({
      key: 'studio.publish.gridCheckingSlope',
      values: { done: '1', total: String(GRID_CHECK_TONES.length) },
    });
  });
});
