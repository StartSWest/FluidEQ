/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What Publish says and draws of a graph scene that stops at 20 Hz or
 * 20 kHz, and of the place it checks with the analyser slope on (Ivan,
 * 2026-12-09: "is the agent taking into consideration all freq ranges and
 * slopes?"). Each case stands beside the one that must not change.
 */

import type { TranslateVars, TranslationKey } from '../../../common/i18n';
import {
  GRID_CHECK_TONES,
  judgeGridCase,
  spectrumU,
  type IGridCaseReading,
  type TGridRect,
} from '../../../common/sceneGridCheck';
import type { IGridEdgeReading } from '../../../common/sceneGridEdges';
import {
  BAND_DEPTH_DB,
  GRID_CHECK_LEVELS,
} from '../../../common/sceneGridHeights';
import {
  checkingRuler,
  problemOf,
  rulerOf,
  whereOf,
} from '../../../renderer/studio/publishGridWords';

const RECT: TGridRect = [0.1, 0.9, 0.1, 0.9];

/** On every line and height, over `range`, its strips as given. */
const caseOf = (
  edges: IGridEdgeReading[],
  range: readonly [number, number] = [10, 30000],
): IGridCaseReading => ({
  shape: 'graph',
  range,
  spectrumRect: RECT,
  tones: GRID_CHECK_TONES.map((hz) => ({
    hz,
    lit: { x: RECT[0] + (RECT[1] - RECT[0]) * spectrumU(hz), width: 0.004 },
  })),
  levels: GRID_CHECK_LEVELS.map((db) => ({
    db,
    reach: RECT[2] + (RECT[3] - RECT[2]) * (1 + db / BAND_DEPTH_DB),
  })),
  edges,
});

const t = (key: TranslationKey, vars?: TranslateVars) =>
  vars ? `${key} ${JSON.stringify(vars)}` : key;

describe("Publish on a scene that stops short of the plot's ends", () => {
  it('says which end it stops at', () => {
    const say = (low: number, high: number) =>
      problemOf(
        judgeGridCase(
          caseOf([
            { side: 'low', covered: low },
            { side: 'high', covered: high },
          ]),
        ),
        'en',
      ).key;
    expect(say(1, 1)).toBe('studio.publish.gridPassedLine');
    expect(say(0, 1)).toBe('studio.publish.gridStopsLow');
    expect(say(1, 0)).toBe('studio.publish.gridStopsHigh');
    expect(say(0, 0)).toBe('studio.publish.gridStopsBoth');
  });

  it('says the tones before the ends, and the ends before the heights', () => {
    const stops = caseOf([
      { side: 'low', covered: 0 },
      { side: 'high', covered: 1 },
    ]);
    const shifted: IGridCaseReading = {
      ...stops,
      tones: stops.tones.map((tone) =>
        tone.lit
          ? { ...tone, lit: { ...tone.lit, x: tone.lit.x + 0.03 } }
          : tone,
      ),
    };
    expect(problemOf(judgeGridCase(shifted), 'en').key).toBe(
      'studio.publish.gridShiftedUp',
    );
    const low: IGridCaseReading = {
      ...stops,
      levels: (stops.levels ?? []).map(({ db, reach }) => ({
        db,
        reach: (reach ?? 0) - 0.1,
      })),
    };
    expect(problemOf(judgeGridCase(low), 'en').key).toBe(
      'studio.publish.gridStopsLow',
    );
  });

  it("shades each strip on the ruler, passed or not, at the plot's ends", () => {
    const { strips } = rulerOf(
      judgeGridCase(
        caseOf([
          { side: 'low', covered: 0 },
          { side: 'high', covered: 1 },
        ]),
      ),
    );
    expect(strips.map(({ key, ok }) => [key, ok])).toEqual([
      ['low', false],
      ['high', true],
    ]);
    // The ruler spans 10 Hz to 30 kHz: the low strip starts at its left end
    // and the high one ends at the check's 24 kHz Nyquist, short of its right.
    expect(strips[0].left).toBeCloseTo(0, 9);
    expect(strips[1].right).toBeCloseTo(
      Math.log(24000 / 10) / Math.log(30000 / 10),
      9,
    );
    expect(strips[0].right).toBeCloseTo(
      Math.log(20 / 10) / Math.log(30000 / 10),
      9,
    );
    // The control: a span inside the spectrum shades nothing.
    expect(rulerOf(judgeGridCase(caseOf([], [20, 20000]))).strips).toEqual([]);
  });
});

describe('Publish on the place checked with the slope on', () => {
  it("names it by the View menu's own row", () => {
    // On the graph at its own span, as the check draws it.
    const tipped = judgeGridCase({
      ...caseOf([], [10, 20000]),
      slope: 4.5,
    });
    expect(whereOf(tipped.case, t, 'en')).toBe(
      'studio.publish.gridOnGraph · graph.analyserSlope graph.analyserSlopeValue {"value":"4.5"}',
    );
  });

  it('sweeps the ruler again once the levels are done', () => {
    const builds = GRID_CHECK_TONES.length + 1;
    const states = (done: number) =>
      checkingRuler(GRID_CHECK_TONES, GRID_CHECK_LEVELS, done).tones.map(
        ({ state }) => state,
      );
    // Every tone done while the levels are built.
    expect(new Set(states(builds + 1))).toEqual(new Set(['done']));
    const slope = states(builds + GRID_CHECK_LEVELS.length);
    expect(slope[0]).toBe('trying');
    expect(slope.slice(1).every((state) => state === 'waiting')).toBe(true);
    expect(states(builds + GRID_CHECK_LEVELS.length + 1).slice(0, 2)).toEqual([
      'done',
      'trying',
    ]);
  });
});
