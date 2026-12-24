/*
<AQUA: System-wide parametric audio equalizer interface>
Copyright (C) <2023>  <AQUA Dev Team>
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

import { smoothEqCurve } from 'common/eqShape';
import { convolutionResponse, eqModeGainScale } from 'common/eqMode';
import { IState, TApoLayer } from 'common/constants';
import type {
  IChartCurveData,
  IChartLineDataPointsById,
} from './ChartController';
import { getCombinedLineData, getGraphicEqLineData } from './utils';
import type { useTranslation } from '../utils/I18nContext';
import { getVoicingFilters, getVoicingGraphicEq } from '../../common/voicing';
import { getDriverFilters, getDriverGraphicEq } from '../../common/driver';
import {
  getHeadphoneFilters,
  getHeadphoneGraphicEq,
} from '../../common/headphone';
import { getSmartEqFilters, getSmartEqGraphicEq } from '../../common/smartEq';
import { hasCustomFxCurve } from '../../common/customFx';
import { eqCutsHeard, hasEqCut } from '../../common/eqCuts';
import { getToneFilters, hasTone } from '../../common/tone';
import type { TMatchedDesign } from './useMatchedDesign';
import withEqCuts from './eqCutLine';
import { createLayerLines, ILayerSource, layerLines } from './layerLines';
import type { IBandLineCache } from './bandLines';
import chartCurves, { eqGradientStops } from './chartCurves';
import {
  createChartCurveCache,
  ILayerDrawing,
  TChartCurveCache,
  TKept,
} from './chartCurveCache';
import { drawEqLines } from './chartEqLines';

export { SUPPORTING_CURVE_OPACITY } from './chartCurves';

export interface IGraphData {
  chartData: IChartCurveData[];
  autoPreAmpValue: number;
  /** Each band's line by itself, for the one in hand (`Chart.ownCurve`). */
  bandLines: IChartLineDataPointsById;
}

/**
 * Everything the curves are derived from, and nothing else.
 *
 * The layers are taken from `IState` by name rather than restated, so one that
 * changes shape cannot leave this describing the old one. The rest are listed
 * below because they are not state: two the component derives, the translator
 * the layer names are read through, and the two render-spanning caches.
 */
export interface IBuildChartDataParams
  extends
    Pick<
      IState,
      | 'convolution'
      | 'customFx'
      | 'driver'
      | 'eqFormat'
      | 'filters'
      | 'graphicEq'
      | 'headphone'
      | 'isAutoPreAmpOn'
      | 'isEqDoubleOn'
      | 'eqMode'
      | 'curveEqMode'
      | 'mainBandQ'
      | 'eqBandQ'
      | 'curveBandQ'
      | 'curveSmoothing'
      | 'eqCuts'
      | 'preAmp'
      | 'smartEq'
      | 'tone'
      | 'voicing'
    >,
    IBandLineCache {
  /**
   * Not from `IState`, where it is optional.
   *
   * The context always supplies a list, and every use here is a membership
   * test. Taking the optional form would mean guarding each one against an
   * absence that cannot happen.
   */
  bypassed: TApoLayer[];
  hasConvolution: boolean;
  /**
   * Whether a preamp is in the chain at all, which is what draws the output
   * curve when nothing else would. Separate from `preAmp` because under the
   * FluidEQ Engine's automatic preamp that is passed as zero: the live gain
   * moves at display rate, and the chart applies it to the output curve
   * itself rather than rebuilding every curve for each value.
   */
  hasPreAmp: boolean;
  isEqQuiet: boolean;
  /**
   * Per group, whether the engine playing builds the group's layers
   * analog-matched, so they are drawn with the analog shape they play: the
   * FluidEQ Engine does, unless the group's Treble choice is Classic;
   * Equalizer APO plays every band from the cookbook.
   */
  matchedDesign: TMatchedDesign;
  /**
   * The rate the output runs at, which is the rate either engine builds every
   * band at: the lower it is, the more the cookbook narrows a treble band.
   * Undefined until the output list has answered.
   */
  sampleRate?: number;
  /**
   * Rainbow mode's palette, which shades the EQ curve's halo while the mode
   * is on (`rainbowPalette.ts`). The one in use when not given.
   */
  rainbow?: readonly string[];
  t: ReturnType<typeof useTranslation>['t'];
  /**
   * The graph's memory of its last drawing, layer by layer
   * (`chartCurveCache.ts`): a graph that redraws keeps one, so a change to
   * one layer draws that layer and the output alone. Without it every call
   * draws everything, as a figure drawn once does.
   */
  curveCache?: TChartCurveCache;
}

/** A curve's points, or nothing where none of its lines are drawn. */
const curveOf = (lines: IChartLineDataPointsById) =>
  Object.keys(lines).length > 0 ? getCombinedLineData(0, lines) : undefined;

/**
 * Every curve the graph draws, built in one pass.
 *
 * Almost all of it a function of the tuning and nothing else. The
 * exceptions are the two memories, the band lines' and the layers'
 * (`curveCache`), which is why they are parameters: everything else here can
 * be read off the arguments, and saying so in the signature is the point of
 * keeping it out of the component.
 *
 * One pass rather than a builder per curve, because the layers are not
 * independent: the final chain is their sum, and a builder each would mean
 * walking the whole set again to add them up.
 */
export const buildChartData = ({
  bypassed,
  convolution,
  curveCache,
  customFx,
  driver,
  eqFormat,
  filters,
  graphicEq,
  hasConvolution,
  hasPreAmp,
  headphone,
  isEqQuiet,
  isEqDoubleOn,
  eqMode,
  curveEqMode,
  mainBandQ,
  eqBandQ,
  curveBandQ,
  curveSmoothing,
  eqCuts: storedCuts,
  matchedDesign,
  preAmp,
  prevFilterLines,
  prevFilters,
  rainbow,
  sampleRate,
  smartEq,
  t,
  tone,
  voicing,
}: IBuildChartDataParams): IGraphData => {
  // Drawn as they play: none while the Tone is switched off (`eqCutsHeard`).
  const eqCuts = eqCutsHeard({ eqCuts: storedCuts, bypassed });
  // A call handed no memory works everything out afresh, as every call did.
  const kept = curveCache ?? createChartCurveCache();
  const lines = kept.lines(
    [
      eqMode,
      curveEqMode,
      isEqDoubleOn,
      mainBandQ,
      eqBandQ,
      curveBandQ,
      curveSmoothing,
      matchedDesign,
      sampleRate,
    ],
    () =>
      createLayerLines(
        {
          eqMode,
          curveEqMode,
          isEqDoubleOn,
          mainBandQ,
          eqBandQ,
          curveBandQ,
          curveSmoothing,
        },
        matchedDesign,
        sampleRate,
      ),
  );
  const { strength, curveStrength, curveShape } = lines;

  // Each layer a real layer of the chain, so each gets a real curve rather
  // than a note in the UI, and through the same biquad code as the bands,
  // which is what makes the total an honest sum rather than an approximation
  // of one. Each is drawn again only when it, its switch or the EQ mode moved
  // (`chartCurveCache.ts`).
  const drawLayer = (
    keep: TKept<ILayerDrawing>,
    feature: TApoLayer & ILayerSource['feature'],
    layer: unknown,
    source: () => Omit<ILayerSource, 'feature' | 'isBypassed'>,
  ) => {
    const isBypassed = bypassed.includes(feature);
    return keep([lines, layer, isBypassed], () => {
      const drawn = layerLines(lines, { ...source(), feature, isBypassed });
      return { lines: drawn, curve: curveOf(drawn) };
    });
  };
  const voicingLayer = drawLayer(kept.voicing, 'voicing', voicing, () => ({
    graphic: getVoicingGraphicEq(voicing),
    filters: getVoicingFilters(voicing),
    graphicId: 'voicing-graphic',
    filterPrefix: 'voicing',
  }));
  const driverLayer = drawLayer(kept.driver, 'driver', driver, () => ({
    graphic: getDriverGraphicEq(driver),
    filters: getDriverFilters(driver),
    graphicId: 'driver-graphic',
    filterPrefix: 'driver',
  }));
  // The published headphone correction, which had no curve here at all: no
  // line, no chip, and absent from the total, so the curve labelled "Final
  // output" was not the output. It was reported as "the AutoEQ is being
  // applied as the EQ", which is what a correction with no line of its own
  // looks like from the outside.
  const headphoneLayer = drawLayer(
    kept.headphone,
    'headphone',
    headphone,
    () => ({
      graphic: getHeadphoneGraphicEq(headphone),
      filters: getHeadphoneFilters(headphone),
      graphicId: 'headphone-graphic',
      filterPrefix: 'headphone',
    }),
  );
  const smartLayer = drawLayer(kept.smart, 'smart', smartEq, () => ({
    graphic: getSmartEqGraphicEq(smartEq),
    filters: getSmartEqFilters(smartEq),
    graphicId: 'smart-graphic',
    filterPrefix: 'smart-eq',
  }));
  // The Tone panel's Bass, Mid and Treble: a layer of their own, drawn beside
  // the bands rather than inside them (`tone.ts`), so a turn of Bass reads as
  // the shelf it is and not only as a change in the total.
  const toneLayer = drawLayer(kept.tone, 'tone', tone, () => ({
    graphic: [],
    filters: getToneFilters(tone),
    graphicId: 'tone-graphic',
    filterPrefix: 'tone',
  }));

  const isConvolutionBypassed = bypassed.includes('convolution');
  const convolutionDrawing = kept.convolution(
    [lines, convolution, curveSmoothing, isConvolutionBypassed],
    () => {
      const drawn: IChartLineDataPointsById = {};
      if (!isConvolutionBypassed) {
        const response = smoothEqCurve(
          convolutionResponse(convolution, curveShape),
          curveSmoothing,
        );
        if (response.length) {
          drawn['convolution-response'] = getGraphicEqLineData(
            response.map((point) => ({
              ...point,
              gain: point.gain * eqModeGainScale(curveStrength),
            })),
          );
        }
      }
      return { lines: drawn, points: getCombinedLineData(0, drawn) };
    },
  );
  const convolutionLines = convolutionDrawing.lines;

  const hasEq = !bypassed.includes('eq');
  const eqDrawing = kept.eq([lines, filters, hasEq, eqFormat, graphicEq], () =>
    drawEqLines({
      filters,
      eqFormat,
      graphicEq,
      lines,
      hasEq,
      sampleRate,
      bandLineCache: { prevFilters, prevFilterLines },
    }),
  );

  // The custom file is applied after the generated chain. Draw a native
  // GraphicEQ directly; for parametric commands use the same biquad path as
  // every other layer. The parser's GraphicEQ projection is not drawn twice.
  const customOn = !bypassed.includes('custom') && customFx !== undefined;
  const custom = kept.custom([lines, customFx, customOn], () => {
    const drawn: IChartLineDataPointsById = {};
    if (customOn) {
      Object.values(customFx.filters).forEach((filter) => {
        drawn[filter.id] = lines.filterLine(filter);
      });
      if (customFx.graphicEq?.length) {
        const graphic = lines.graphicLine(customFx.graphicEq);
        if (graphic.length > 0) {
          drawn['custom-graphic'] = graphic;
        }
      }
    }
    const customPreAmp = customOn ? customFx.preAmp : 0;
    const hasCustom =
      Object.keys(drawn).length > 0 || Math.abs(customPreAmp) > 0.001;
    return {
      lines: drawn,
      preAmp: customPreAmp,
      curve: hasCustom ? getCombinedLineData(customPreAmp, drawn) : undefined,
    };
  });

  // What actually reaches the ears once every layer is applied: the layers
  // are written separately but heard together, and two gentle corrections in
  // the same region are not obviously gentle once they add up.
  //
  // Drawn whenever a second layer EXISTS, not whenever one is switched on, so
  // bypassing the only extra layer moves this curve rather than taking the
  // one curve that answers "what does this switch do" off the plot. Every
  // bypassed layer is an empty set of lines by now, EQ included, so the sum
  // is the chain as the engine has it and nothing more. A preamp counts on
  // its own: with a plain EQ this is the only curve showing the headroom
  // reserved, and at 0 dB it would be the EQ curve traced twice. Band Q alone
  // does not count either: the EQ curve already draws the bands at its width.
  const hasExtraLayers = Boolean(
    (strength !== 'normal' && hasEq) ||
    convolution ||
    hasPreAmp ||
    getVoicingFilters(voicing).length ||
    getVoicingGraphicEq(voicing).length ||
    getDriverFilters(driver).length ||
    getDriverGraphicEq(driver).length ||
    getHeadphoneFilters(headphone).length ||
    getHeadphoneGraphicEq(headphone).length ||
    getSmartEqFilters(smartEq).length ||
    getSmartEqGraphicEq(smartEq).length ||
    hasTone(tone) ||
    hasCustomFxCurve(customFx) ||
    // The one curve that carries the cuts.
    hasEqCut(eqCuts),
  );
  // The sum of every layer's lines, in the order it always was, so the curve
  // is the same number to the bit; summed again whenever any of them moved.
  const output = kept.output(
    [
      hasExtraLayers,
      preAmp,
      custom,
      eqDrawing,
      toneLayer,
      convolutionDrawing,
      voicingLayer,
      driverLayer,
      headphoneLayer,
      smartLayer,
      eqCuts,
      sampleRate,
    ],
    () =>
      hasExtraLayers
        ? withEqCuts(
            getCombinedLineData(preAmp + custom.preAmp, {
              ...eqDrawing.applied,
              ...toneLayer.lines,
              ...convolutionLines,
              ...voicingLayer.lines,
              ...driverLayer.lines,
              ...headphoneLayer.lines,
              ...smartLayer.lines,
              ...custom.lines,
            }),
            eqCuts,
            sampleRate,
          )
        : [],
  );

  return {
    chartData: kept.curves(
      chartCurves({
        t,
        convolution:
          hasConvolution && convolution
            ? { name: convolution.name, points: convolutionDrawing.points }
            : undefined,
        voicing: voicingLayer.curve,
        driver: driverLayer.curve,
        headphone: headphoneLayer.curve,
        smart: smartLayer.curve,
        custom: custom.curve
          ? { fileName: customFx?.fileName ?? '', points: custom.curve }
          : undefined,
        tone: toneLayer.curve,
        total: hasExtraLayers
          ? {
              points: output,
              isEmphasised: strength !== 'normal' || curveStrength !== 'normal',
            }
          : undefined,
        eq: hasEq
          ? {
              points: eqDrawing.curve,
              isQuiet: isEqQuiet,
              gradientStops: kept.gradient([filters, rainbow], () =>
                eqGradientStops(filters, rainbow),
              ),
              ...(eqDrawing.rightEar
                ? { ears: { right: eqDrawing.rightEar } }
                : {}),
            }
          : undefined,
      }),
    ),
    /*
     * THE GRAPH NO LONGER DERIVES THIS. IT REPORTS IT.
     *
     * Auto normalize reserves what the music needs, and half of that answer
     * is a measurement the main process holds. Recomputing the chain-only
     * worst case here would produce a different, always-wrong number — and
     * because `FrequencyResponseChart` mirrors this straight into
     * `setPreAmp`, it would overwrite the real one on every re-render: the
     * config carried -4.36 dB while the sidebar sat at -20.00 dB. So `preAmp`
     * — whatever the writer last derived, automatic or manual — is what the
     * slider and the final curve both show.
     */
    autoPreAmpValue: preAmp,
    bandLines: eqDrawing.bands,
  };
};
