/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { MutableRefObject } from 'react';
import {
  FilterTypeEnum,
  getDefaultState,
  IFilter,
  IFiltersMap,
  ISmartEqSettings,
} from '../../../common/constants';
import {
  buildChartData,
  IBuildChartDataParams,
} from '../../../renderer/graph/buildChartData';
import { createChartCurveCache } from '../../../renderer/graph/chartCurveCache';
import {
  IChartCurveData,
  IChartLineDataPointsById,
  OUTPUT_CURVE_ID,
  VOICING_CURVE_ID,
} from '../../../renderer/graph/ChartController';

/**
 * Ivan, 2026-11-27: "the graph drawing is slow" while Smart correction
 * comes in. Each of its steps rebuilt every layer's curve — the preset's, the
 * Tone's, the bands' — and handed the chart every one of them as a new
 * curve, so each was laid out again as a path: 110 ms of the window per step
 * in the app harness. With the graph's memory (`chartCurveCache.ts`) a step
 * draws the Smart line and the output again, and nothing else, to the same
 * numbers a drawing from nothing gives.
 */

const band = (id: string, frequency: number, gain: number): IFilter => ({
  id,
  frequency,
  gain,
  quality: 1,
  type: FilterTypeEnum.PK,
});

const smartAt = (gain: number): ISmartEqSettings => ({
  status: 'ready',
  filters: {
    'smart-300': {
      id: 'smart-300',
      frequency: 300,
      gain: -gain,
      quality: 1.4,
      type: FilterTypeEnum.PK,
    },
    'smart-4000': {
      id: 'smart-4000',
      frequency: 4000,
      gain,
      quality: 1.4,
      type: FilterTypeEnum.PK,
    },
  },
});

const filters: IFiltersMap = {
  low: band('low', 90, 3),
  mid: band('mid', 1200, -2),
};
const tone = { bass: 2, mid: 0, treble: 0, tilt: 0 };

// One tuning, held as the window holds it: every value the same object from
// one drawing to the next unless it changed, which is what the graph's
// memory keys on.
const tuning: IBuildChartDataParams = {
  ...getDefaultState(),
  bypassed: [],
  filters,
  tone,
  hasConvolution: false,
  hasPreAmp: true,
  isEqQuiet: false,
  matchedDesign: { eq: true, curves: true },
  preAmp: -3,
  sampleRate: 48000,
  t: ((key: string) => key) as unknown as IBuildChartDataParams['t'],
  prevFilters: { current: {} } as MutableRefObject<IFiltersMap>,
  prevFilterLines: {
    current: {},
  } as MutableRefObject<IChartLineDataPointsById>,
};

const params = (
  overrides: Partial<IBuildChartDataParams>,
): IBuildChartDataParams => ({ ...tuning, ...overrides });

const byId = (curves: IChartCurveData[]) =>
  new Map(curves.map((curve) => [curve.id, curve]));

describe('the graph redrawing a step of Smart correction', () => {
  const voicing = { profileId: 'music', intensity: 1 };

  it('draws again only the Smart line and the output, to the numbers a fresh drawing gives', () => {
    const curveCache = createChartCurveCache();
    const first = buildChartData(
      params({ curveCache, smartEq: smartAt(1), voicing }),
    ).chartData;
    const second = buildChartData(
      params({ curveCache, smartEq: smartAt(1.5), voicing }),
    ).chartData;
    const before = byId(first);
    const after = byId(second);

    // The ones that moved are new curves...
    expect(after.get('Smart EQ')).not.toBe(before.get('Smart EQ'));
    expect(after.get(OUTPUT_CURVE_ID)).not.toBe(before.get(OUTPUT_CURVE_ID));
    // ...and every other one is the very curve the chart already drew.
    const kept = [...after.keys()].filter(
      (id) => id !== 'Smart EQ' && id !== OUTPUT_CURVE_ID,
    );
    expect(kept).toEqual(
      expect.arrayContaining(['EQ Response', 'Tone', VOICING_CURVE_ID]),
    );
    kept.forEach((id) => expect(after.get(id)).toBe(before.get(id)));

    // The same numbers, to the bit, as a graph that remembers nothing.
    const fresh = buildChartData(
      params({ smartEq: smartAt(1.5), voicing }),
    ).chartData;
    expect(second.map((curve) => curve.line.points)).toEqual(
      fresh.map((curve) => curve.line.points),
    );
  });

  it('hands back the same list when nothing moved', () => {
    const curveCache = createChartCurveCache();
    const layer = smartAt(1);
    const once = buildChartData(
      params({ curveCache, smartEq: layer }),
    ).chartData;
    const twice = buildChartData(
      params({ curveCache, smartEq: layer }),
    ).chartData;
    expect(twice).toBe(once);
    // Control: a step that moved hands a new list.
    expect(
      buildChartData(params({ curveCache, smartEq: smartAt(2) })).chartData,
    ).not.toBe(twice);
  });

  it('control: a band moved draws the EQ and the output again, and leaves the Smart line', () => {
    const curveCache = createChartCurveCache();
    const smartEq = smartAt(1);
    const before = byId(
      buildChartData(params({ curveCache, smartEq })).chartData,
    );
    const after = byId(
      buildChartData(
        params({
          curveCache,
          smartEq,
          filters: { ...filters, mid: band('mid', 1200, -4) },
        }),
      ).chartData,
    );
    expect(after.get('EQ Response')).not.toBe(before.get('EQ Response'));
    expect(after.get(OUTPUT_CURVE_ID)).not.toBe(before.get(OUTPUT_CURVE_ID));
    expect(after.get('Smart EQ')).toBe(before.get('Smart EQ'));
    expect(after.get('Tone')).toBe(before.get('Tone'));
  });
});
