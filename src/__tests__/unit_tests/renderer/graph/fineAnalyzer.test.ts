/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The finer Analyzer is an option of the Analyzer FluidEQ comes with, and of
 * nothing else (Ivan, 2026-12-24: "solo es para el analizador que viene con la
 * app"): off on every look there is, and never read off another form.
 */

import {
  getDefaultTuning,
  normalizeTuning,
} from '../../../../common/customLooks';
import { GRAPH_STYLES } from '../../../../common/graphStyles';
import { lookSettingsOf } from '../../../../common/lookSettings';
import { createAnalysisState } from '../../../../renderer/graph/analysis/analysisFrame';
import paintPeakNames from '../../../../renderer/graph/analysis/peakNames';
import { isFineAnalyzer } from '../../../../renderer/graph/fineAnalyzer';

describe('the finer Analyzer as an option', () => {
  it('is offered by the Analyzer alone', () => {
    expect(
      GRAPH_STYLES.filter((style) => lookSettingsOf(style).fineDetail),
    ).toEqual(['analyzer']);
  });

  it('is off until it is asked for, and on a look saved before it', () => {
    GRAPH_STYLES.forEach((style) =>
      expect(getDefaultTuning(style).fineDetail).toBe(false),
    );
    const { fineDetail, ...before } = getDefaultTuning('analyzer');
    expect(fineDetail).toBe(false);
    expect(normalizeTuning(before, 'analyzer').fineDetail).toBe(false);
    expect(
      normalizeTuning({ ...before, fineDetail: true }, 'analyzer').fineDetail,
    ).toBe(true);
  });

  it('changes no other form that carries it', () => {
    const tuning = { ...getDefaultTuning('analyzer'), fineDetail: true };
    expect(isFineAnalyzer({ style: 'analyzer', tuning })).toBe(true);
    expect(isFineAnalyzer({ style: 'rta', tuning })).toBe(false);
  });
});

describe('the names over its peaks', () => {
  const SIZE = 960;
  const WIDTH = 1200;

  const draw = (hold: Float64Array, width = WIDTH) => {
    const words: { word: string; x: number }[] = [];
    const context = {
      strokeText: () => undefined,
      fillText: (word: string, x: number) => words.push({ word, x }),
      beginPath: () => undefined,
      arc: () => undefined,
      fill: () => undefined,
    } as unknown as CanvasRenderingContext2D;
    const state = createAnalysisState();
    state.hold = hold;
    const frame = {
      context,
      plot: { left: 0, right: width, top: 0, bottom: 300 },
      band: { top: 8, bottom: 294, flipped: false, opacity: 1 },
      deltaMs: 16,
      levels: new Float64Array(SIZE),
      xs: Float64Array.from({ length: SIZE }, (_v, i) => (i / SIZE) * width),
      axis: Float64Array.from(
        { length: SIZE },
        (_v, i) => 20 * 1000 ** (i / (SIZE - 1)),
      ),
    } as unknown as Parameters<typeof paintPeakNames>[0];
    paintPeakNames(frame, state);
    return words;
  };

  const peaksAt = (indexes: readonly number[], height = 0.8) =>
    Float64Array.from({ length: SIZE }, (_value, index) =>
      Math.max(
        0.1,
        ...indexes.map((peak) => height - Math.abs(peak - index) * 0.02),
      ),
    );

  it('names eight at most, and none within reach of another', () => {
    const many = Array.from({ length: 30 }, (_value, index) => 40 + index * 30);
    const words = draw(peaksAt(many));
    expect(words.length).toBeGreaterThan(4);
    expect(words.length).toBeLessThanOrEqual(8);
    const places = words.map(({ x }) => x).sort((one, other) => one - other);
    places
      .slice(1)
      .forEach((x, index) =>
        expect(x - places[index]).toBeGreaterThanOrEqual(92),
      );
  });

  it('says the frequency its peak stands at', () => {
    const index = 480;
    const hertz = 20 * 1000 ** (index / (SIZE - 1));
    expect(draw(peaksAt([index]))).toEqual([
      { word: `${Math.round(hertz)} Hz`, x: (index / SIZE) * WIDTH },
    ]);
  });

  it('names nothing in silence', () => {
    expect(draw(new Float64Array(SIZE))).toEqual([]);
  });
});
