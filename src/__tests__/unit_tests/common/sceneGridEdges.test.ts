/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Whether a graph scene carries on past the spectrum's 20 Hz and 20 kHz to
 * the plot's ends (Ivan, 2026-12-09, over "Afterglow Wave": the octave under
 * 20 Hz left empty at the graph's usual span, and the grid check passed it).
 * Each judgement here stands beside the one that must not change.
 */

import {
  GRID_CHECK_TONES,
  judgeGrid,
  judgeGridCase,
  spectrumU,
  type IGridCaseReading,
  type TGridRect,
} from '../../../common/sceneGridCheck';
import {
  edgeStripsOf,
  judgeGridEdges,
  LEAST_EDGE_COVERED,
} from '../../../common/sceneGridEdges';

const RECT: TGridRect = [0.1, 0.9, 0.1, 0.9];

describe('the strips of a plot past the spectrum', () => {
  it('finds an octave under 20 Hz on the usual span and nothing over 20 kHz', () => {
    const strips = edgeStripsOf([10, 20000], RECT);
    expect(strips.map(({ side }) => side)).toEqual(['low']);
    const [low] = strips;
    expect(low.fromHz).toBe(10);
    expect(low.toHz).toBe(20);
    // An octave is a tenth of the band's ten octaves, left of its start.
    expect(low.right).toBeCloseTo(RECT[0], 9);
    expect(low.left).toBeCloseTo(RECT[0] - 0.8 / Math.log2(1000), 9);
  });

  it('finds both ends on the widest span, the high one up to Nyquist', () => {
    const strips = edgeStripsOf([10, 30000], RECT);
    expect(strips.map(({ side }) => side)).toEqual(['low', 'high']);
    const high = strips[1];
    expect(high.left).toBeCloseTo(RECT[1], 9);
    // The check's music is measured at 48 kHz: nothing past 24 kHz moves
    // with it, and nothing is asked of the scene there.
    expect(high.toHz).toBe(24000);
    expect(high.right).toBeCloseTo(RECT[0] + 0.8 * spectrumU(24000), 9);
    // The control: 24 kHz is short of the plot's 30 kHz end.
    expect(high.right).toBeLessThan(RECT[0] + 0.8 * spectrumU(30000));
  });

  it('finds none on a span inside the spectrum', () => {
    expect(edgeStripsOf([20, 20000], RECT)).toEqual([]);
    expect(edgeStripsOf([20, 16000], RECT)).toEqual([]);
  });
});

describe('judging the strips', () => {
  it('passes a strip carried on and fails one left empty', () => {
    const carried = judgeGridEdges([10, 30000], RECT, [
      { side: 'low', covered: 1 },
      { side: 'high', covered: 0.92 },
    ]);
    expect(carried.ok).toBe(true);
    const stops = judgeGridEdges([10, 30000], RECT, [
      { side: 'low', covered: 0.04 },
      { side: 'high', covered: 0.92 },
    ]);
    expect(stops.ok).toBe(false);
    expect(stops.strips.map(({ ok }) => ok)).toEqual([false, true]);
  });

  it('holds the line at exactly the share it names', () => {
    const at = (covered: number) =>
      judgeGridEdges([10, 20000], RECT, [{ side: 'low', covered }]).ok;
    expect(at(LEAST_EDGE_COVERED)).toBe(true);
    expect(at(LEAST_EDGE_COVERED - 0.01)).toBe(false);
  });

  it('fails a strip that could not be read, and one never reported', () => {
    expect(
      judgeGridEdges([10, 20000], RECT, [{ side: 'low' }]).strips[0].ok,
    ).toBe(false);
    expect(judgeGridEdges([10, 20000], RECT, []).ok).toBe(false);
    // The control: a span with no strip has nothing to fail.
    expect(judgeGridEdges([20, 20000], RECT, []).ok).toBe(true);
  });
});

describe('a case held to its strips', () => {
  /** On every frequency line, with the strips as given. */
  const caseOf = (
    edges: IGridCaseReading['edges'],
    range: readonly [number, number] = [10, 20000],
  ): IGridCaseReading => ({
    shape: 'graph',
    range,
    spectrumRect: RECT,
    tones: GRID_CHECK_TONES.map((hz) => ({
      hz,
      lit: { x: RECT[0] + (RECT[1] - RECT[0]) * spectrumU(hz), width: 0.004 },
    })),
    ...(edges ? { edges } : {}),
  });

  it('fails a scene on its lines that stops at 20 Hz', () => {
    const stops = judgeGridCase(caseOf([{ side: 'low', covered: 0 }]));
    expect(stops.diagnosis).toBe('pass');
    expect(stops.ok).toBe(false);
    expect(stops.edges?.ok).toBe(false);
    const carried = judgeGridCase(caseOf([{ side: 'low', covered: 1 }]));
    expect(carried.ok).toBe(true);
  });

  it('judges no strips where none were measured', () => {
    const unmeasured = judgeGridCase(caseOf(undefined));
    expect(unmeasured.ok).toBe(true);
    expect(unmeasured.edges).toBeUndefined();
  });

  it("keeps a case's slope in its verdict, and fails the whole check on one strip", () => {
    const tipped = judgeGridCase({ ...caseOf(undefined), slope: 4.5 });
    expect(tipped.case.slope).toBe(4.5);
    const verdict = judgeGrid([
      caseOf([{ side: 'low', covered: 1 }]),
      caseOf([{ side: 'low', covered: 0.1 }]),
    ]);
    expect(verdict.ok).toBe(false);
    expect(verdict.cases.map(({ ok }) => ok)).toEqual([true, false]);
  });
});
