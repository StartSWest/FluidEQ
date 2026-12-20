import { shapeEqFilters, smoothEqCurve } from 'common/eqShape';
import {
  IState,
  AutoEqFormat,
  FilterTypeEnum,
  IDriverSettings,
  IFiltersMap,
  IHeadphoneSettings,
  IGraphicEqPoint,
  TApoLayer,
} from 'common/constants';
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

/**
 * The headphone layer, on the graph.
 *
 * It was the one layer the plot did not know about. Not drawing it was the
 * visible half; the half worth a test is that it was also missing from the sum
 * the plot calls "Final output" and from the headroom shown under it — so the
 * graph drew a total that was not the total, and did it silently, with every
 * other curve looking exactly right.
 *
 * A missing curve is noticed the first time somebody looks. A total that is
 * wrong by however much a published correction boosts is not noticed at all,
 * which is why these cases go through the chart's own data rather than through
 * the helpers underneath it: what has to hold is that the layer reaches the sum,
 * and only the component knows what it puts in that sum.
 */

import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import {
  getLineGainAtFrequency,
  getFilterLineData,
  getGraphicEqLineData,
} from 'renderer/graph/utils';
import { getStudioEqFilters, TEqMode } from 'common/eqMode';
import { AudioEngineContext } from 'renderer/utils/audioEngineContext';
import { refreshTrebleDesigns } from 'renderer/utils/useTrebleDesigns';
import { IChartCurveData } from 'renderer/graph/ChartController';

/* --- the world the chart reads ------------------------------------------ */

interface IWorld {
  isEqDoubleOn?: boolean;
  eqMode?: TEqMode;
  curveEqMode?: TEqMode;
  eqBandQ?: IState['eqBandQ'];
  curveBandQ?: IState['curveBandQ'];
  curveSmoothing?: IState['curveSmoothing'];
  eqFormat?: AutoEqFormat;
  graphicEq?: IGraphicEqPoint[];
  filters: IFiltersMap;
  headphone?: IHeadphoneSettings;
  driver?: IDriverSettings;
  bypassed: TApoLayer[];
  isAutoPreAmpOn: boolean;
}

const mockWorld: IWorld = {
  filters: {},
  headphone: undefined,
  driver: undefined,
  bypassed: [],
  isAutoPreAmpOn: false,
};

/** Every automatic preamp the chart presented in the UI, in order. */
const mockDisplayedPreAmps: number[] = [];

/** Automatic values must never be persisted through the manual-preamp API. */
const mockSetMainPreAmp = jest.fn(() => Promise.resolve());

// The Treble choice, as a window with no choice written reads it: without
// this the menu and the graph ask a bridge jsdom does not have.
jest.mock('renderer/utils/trebleDesignApi', () => ({
  getTrebleDesigns: async () => ({ eq: 'precise', curves: 'precise' }),
  setTrebleDesign: jest.fn(),
}));
// One answer for the whole window, asked the first time anything shows it.
// Answered before any case renders: left to the first mount, it landed after
// that case had ended and re-rendered the EQ outside act.
beforeAll(() => refreshTrebleDesigns());
jest.mock('renderer/utils/FluidEqContext', () => ({
  ...jest.requireActual('renderer/utils/FluidEqContext'),
  useFluidEqContext: () => ({
    filters: mockWorld.filters,
    isEqDoubleOn: mockWorld.isEqDoubleOn,
    eqMode: mockWorld.eqMode,
    curveEqMode: mockWorld.curveEqMode,
    eqBandQ: mockWorld.eqBandQ,
    curveBandQ: mockWorld.curveBandQ,
    curveSmoothing: mockWorld.curveSmoothing,
    eqFormat: mockWorld.eqFormat,
    graphicEq: mockWorld.graphicEq,
    headphone: mockWorld.headphone,
    bypassed: mockWorld.bypassed,
    isAutoPreAmpOn: mockWorld.isAutoPreAmpOn,
    isGraphViewOn: true,
    isEngineUsable: true,
    isLoading: false,
    globalError: undefined,
    preAmp: 0,
    convolution: undefined,
    voicing: undefined,
    driver: mockWorld.driver,
    setGlobalError: jest.fn(),
    setPreAmp: (value: number) => mockDisplayedPreAmps.push(value),
    dispatchFilter: jest.fn(),
    selectedFilterIds: [],
    setSelectedFilterIds: jest.fn(),
    hoveredFilterId: '',
    setHoveredFilterId: jest.fn(),
  }),
  // What the graph asks to wake a switched-off EQ from a press on it.
  useFluidEqLayers: () => ({
    bypassed: mockWorld.bypassed,
    refreshState: jest.fn(() => Promise.resolve()),
    setGlobalError: jest.fn(),
  }),
}));

jest.mock('renderer/utils/equalizerApi', () => ({
  setFrequency: jest.fn(),
  setGain: jest.fn(),
  setQuality: jest.fn(),
  setMainPreAmp: mockSetMainPreAmp,
  // The graph draws Classic bands at the output's own rate (`useOutputRate`),
  // read from the output list; none is known here.
  readKnownAudioDevices: jest.fn(() => Promise.resolve([])),
}));

/**
 * The plot itself, replaced by something that only records what it was handed.
 *
 * The curves are the subject here, and the real chart is d3 measuring a box
 * jsdom gives no size — so drawing it would test the renderer's opinion of an
 * element that is zero pixels wide rather than the arithmetic above it.
 */
const mockChart: { data: IChartCurveData[] } = { data: [] };

jest.mock('renderer/graph/Chart', () => ({
  __esModule: true,
  default: (props: { data: IChartCurveData[] }) => {
    mockChart.data = props.data;
    return null;
  },
}));

// The clip badge subscribes to the analyser and refuses to render outside a
// provider. A silent frame is what these cases want anyway: no wave, no clip,
// and nothing arriving between a render and an assertion.
jest.mock('renderer/audio/LiveAudioContext', () => ({
  ...jest.requireActual('renderer/audio/LiveAudioContext'),
  useLiveAudioFrame: () => ({ points: [], isClipping: false }),
  // Read through a selector and the store since 2026-11-16: silence.
  useLiveAudioFrameSelector: <S,>(
    select: (frame: { points: never[]; isClipping: boolean }) => S,
  ) => select({ points: [], isClipping: false }),
  useLiveAudioFrameListener: () => undefined,
  // The plot owns the capture while it is drawn, and claiming reads the
  // control context — which refuses outside a provider for the same reason the
  // clip badge does. These cases render the chart alone, so the claim is a
  // no-op here rather than the hook being softened: a consumer mounted outside
  // the provider is a real bug everywhere except in a test that means it.
  useLiveAudioCapture: () => undefined,
}));

// Neither takes part in deciding a curve, and both drag a stylesheet and a
// portal into a test about numbers.
jest.mock('renderer/graph/GraphViewMenu', () => () => null);
jest.mock('renderer/components/LookDesigner', () => () => null);

// eslint-disable-next-line import/first
import FrequencyResponseChart from 'renderer/graph/FrequencyResponseChart';

/* --- harness ------------------------------------------------------------ */

const band = (id: string, frequency: number, gain: number) => ({
  id,
  frequency,
  gain,
  quality: 1,
  type: FilterTypeEnum.PK,
});

/** One band at 100 Hz, so the EQ curve is present and obviously not this. */
const EQ_BANDS: IFiltersMap = { low: band('low', 100, 3) };

/** A published correction: one clear 6 dB lift, an octave away from the band. */
const CORRECTION: IHeadphoneSettings = {
  filters: { hp: band('hp', 1000, 6) },
  intensity: 1,
};

const draw = (world: Partial<IWorld>, engine: 'apo' | 'fluid' = 'apo') => {
  Object.assign(mockWorld, {
    isEqDoubleOn: false,
    eqMode: undefined,
    curveEqMode: undefined,
    eqBandQ: undefined,
    curveBandQ: undefined,
    curveSmoothing: undefined,
    eqFormat: undefined,
    graphicEq: undefined,
    filters: EQ_BANDS,
    headphone: undefined,
    driver: undefined,
    bypassed: [],
    isAutoPreAmpOn: false,
    ...world,
  });
  mockChart.data = [];
  mockDisplayedPreAmps.length = 0;
  mockSetMainPreAmp.mockClear();
  return render(
    <AudioEngineContext.Provider value={engine}>
      <FrequencyResponseChart />
    </AudioEngineContext.Provider>,
  );
};

const curve = (id: string) => mockChart.data.find((entry) => entry.id === id);

/** The headroom the chart settled on, which is the last one it displayed. */
const displayedPreAmp = () =>
  mockDisplayedPreAmps[mockDisplayedPreAmps.length - 1];

const gainAt = (id: string, frequency: number) => {
  const points = curve(id)?.line.points;
  if (!points) {
    throw new Error(`no curve on the plot with the id ${id}`);
  }
  return getLineGainAtFrequency(points, frequency);
};

describe('the headphone layer on the frequency response graph', () => {
  it('draws Studio from the effective filter shape while preserving the original editor curve', () => {
    draw({ eqMode: 'studio', headphone: CORRECTION });
    const [effective] = getStudioEqFilters(Object.values(EQ_BANDS));
    expect(gainAt('EQ Response', 100)).toBeCloseTo(3, 1);
    expect(gainAt('Total Response', 150)).toBeCloseTo(
      getLineGainAtFrequency(getFilterLineData(effective), 150) +
        gainAt('Headphone Correction', 150),
      1,
    );
    expect(gainAt('Total Response', 100)).toBeCloseTo(
      4.5 + gainAt('Headphone Correction', 100),
      1,
    );
  });

  it('lets the selected normal mode override legacy x2 state', () => {
    draw({ eqMode: 'normal', isEqDoubleOn: true, headphone: CORRECTION });
    expect(gainAt('Total Response', 100)).toBeCloseTo(
      3 + gainAt('Headphone Correction', 100),
      1,
    );
  });
  it('shows doubled main EQ and headphone correction without moving editing handles', () => {
    draw({ headphone: CORRECTION, isEqDoubleOn: true });
    expect(gainAt('EQ Response', 100)).toBeCloseTo(3, 1);
    expect(gainAt('Headphone Correction', 1000)).toBeCloseTo(12, 1);
    expect(gainAt('Total Response', 100)).toBeCloseTo(
      2 * gainAt('EQ Response', 100) + gainAt('Headphone Correction', 100),
      1,
    );
  });

  it('shows the doubled output even without other layers or preamp', () => {
    draw({ isEqDoubleOn: true });
    expect(gainAt('Total Response', 100)).toBeCloseTo(6, 1);
    expect(screen.getByRole('button', { name: 'Final output' })).toBeVisible();
  });

  it('doubles the native graphic curve rather than its editable band approximation', () => {
    draw({
      isEqDoubleOn: true,
      eqFormat: AutoEqFormat.GRAPHIC,
      graphicEq: [
        { frequency: 20, gain: 4 },
        { frequency: 20000, gain: 4 },
      ],
    });
    expect(gainAt('EQ Response', 1000)).toBeCloseTo(4, 1);
    expect(gainAt('Total Response', 1000)).toBeCloseTo(8, 1);
  });

  it('does not double a bypassed EQ while keeping other layers audible', () => {
    draw({ headphone: CORRECTION, isEqDoubleOn: true, bypassed: ['eq'] });
    expect(gainAt('Total Response', 1000)).toBeCloseTo(12, 1);
    expect(gainAt('Total Response', 100)).toBeCloseTo(
      gainAt('Headphone Correction', 100),
      1,
    );
  });
  it('draws the published correction as a curve of its own', () => {
    draw({ headphone: CORRECTION });

    // Its own line, not folded into the bands: the EQ curve is still only the
    // one band at 100 Hz, which is the whole complaint that started this — a
    // correction shown as if the user had dialled it in.
    expect(gainAt('Headphone Correction', 1000)).toBeCloseTo(6, 1);
    expect(gainAt('EQ Response', 1000)).toBeCloseTo(0, 1);
    expect(gainAt('EQ Response', 100)).toBeCloseTo(3, 1);
  });

  it('names it in the legend, beside the layers that already had a chip', () => {
    draw({ headphone: CORRECTION });

    expect(screen.getByRole('button', { name: 'Headphone' })).toBeVisible();
  });

  /**
   * THE PART THAT WAS WRONG RATHER THAN MISSING.
   *
   * A curve nobody drew is a gap. A curve labelled "Final output" that leaves
   * out the largest correction in the chain is a claim, and it was false —
   * silently, because the line was there and looked like a total.
   */
  it('adds it into the final output', () => {
    draw({ headphone: CORRECTION });

    const total = gainAt('Total Response', 1000);
    expect(total).toBeCloseTo(6, 1);
    // The sum of the layers, and not merely "not zero": the EQ contributes
    // almost nothing an octave up, so the total there IS the correction.
    expect(total).toBeCloseTo(
      gainAt('EQ Response', 1000) + gainAt('Headphone Correction', 1000),
      1,
    );
    // And still the sum of the two down where the bands are, so the layer was
    // added rather than swapped in for them.
    expect(gainAt('Total Response', 100)).toBeCloseTo(
      gainAt('EQ Response', 100) + gainAt('Headphone Correction', 100),
      1,
    );
    expect(gainAt('EQ Response', 100)).toBeCloseTo(3, 1);
  });

  /*
   * THE GRAPH REPORTS THE PREAMP; IT NO LONGER DERIVES IT.
   *
   * This used to recompute the worst case from the drawn chain and assert the
   * two agreed. They cannot any more, and should not: auto normalize now
   * reserves what the music needs, half of which is a measurement only the main
   * process holds. A second derivation here would be a second, always-different
   * answer — and because the chart mirrors this value straight into `setPreAmp`,
   * it would overwrite the real one on every render. Which is not hypothetical:
   * measured in the running app, the config carried -4.36 dB while the sidebar
   * sat at -20.00 dB and never moved.
   *
   * That the headphone layer is reserved for at all is still guaranteed and
   * still tested — against the resolver that actually writes the config, in
   * `main/smartHeadroomPreamp.test.ts`.
   */
  it('shows the preamp the writer settled on, without deriving its own', () => {
    draw({ headphone: CORRECTION, isAutoPreAmpOn: true });

    expect(displayedPreAmp()).toBeCloseTo(0, 2);
    // Still never writes back. The renderer mirrors this number; it does not
    // own it, and a write from here would be a second author for one value.
    expect(mockSetMainPreAmp).not.toHaveBeenCalled();
  });

  it('never feeds a curve estimate into Fluid manual preamp state', () => {
    draw({ headphone: CORRECTION, isAutoPreAmpOn: true }, 'fluid');
    expect(mockDisplayedPreAmps).toEqual([]);
    expect(mockSetMainPreAmp).not.toHaveBeenCalled();
    expect(gainAt('Headphone Correction', 1000)).toBeCloseTo(6, 1);
  });

  it('takes the curve and the chip away when it is bypassed', () => {
    draw({
      headphone: CORRECTION,
      bypassed: ['headphone'],
      isAutoPreAmpOn: true,
    });

    // Switched off means not in the config, so it is not on the plot either —
    // the rule every other layer already followed, and what makes the A/B
    // honest. The headroom half of this moved to the resolver; see above.
    expect(curve('Headphone Correction')).toBeUndefined();
    expect(screen.queryByRole('button', { name: 'Headphone' })).toBeNull();
  });

  it('draws a native GraphicEQ file edit in its original layer and the total', () => {
    draw({
      driver: {
        profileId: 'apo-custom',
        intensity: 1,
        apoOverride: {
          filters: {},
          graphicEq: [
            { frequency: 20, gain: 0 },
            { frequency: 1000, gain: 4.25 },
            { frequency: 20000, gain: 0 },
          ],
        },
      },
    });

    expect(gainAt('Driver', 1000)).toBeCloseTo(4.25, 2);
    expect(gainAt('Total Response', 1000)).toBeCloseTo(
      gainAt('EQ Response', 1000) + 4.25,
      1,
    );
  });
});
it('plots Q-shaped final output while preserving independent correction Q', () => {
  draw({
    eqMode: 'normal',
    curveEqMode: 'normal',
    eqBandQ: 'asymmetric',
    curveBandQ: 'proportional',
    headphone: CORRECTION,
  });
  const own = shapeEqFilters(Object.values(EQ_BANDS), 'asymmetric')[0];
  const correction = shapeEqFilters(
    Object.values(CORRECTION.filters),
    'proportional',
  )[0];
  expect(gainAt('Total Response', 150)).toBeCloseTo(
    getLineGainAtFrequency(getFilterLineData(own), 150) +
      getLineGainAtFrequency(getFilterLineData(correction), 150),
    1,
  );
  expect(gainAt('EQ Response', 100)).toBeCloseTo(3, 1);
});

it('plots the smoothed correction used by audio, not the original curve', () => {
  const points = [
    { frequency: 900, gain: 0 },
    { frequency: 1000, gain: 12 },
    { frequency: 1100, gain: 0 },
  ];
  draw({
    filters: {},
    curveSmoothing: 'third',
    headphone: { filters: {}, graphicEq: points, intensity: 1 },
  });
  expect(gainAt('Headphone Correction', 1000)).toBeCloseTo(
    getLineGainAtFrequency(
      getGraphicEqLineData(smoothEqCurve(points, 'third')),
      1000,
    ),
    6,
  );
  expect(gainAt('Headphone Correction', 1000)).toBeLessThan(12);
});
