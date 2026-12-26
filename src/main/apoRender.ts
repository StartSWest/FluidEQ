import { getResponseGainAtFrequencies } from '../common/response';
import {
  curveSmoothingOf,
  shapeEqFilters,
  smoothEqCurve,
  filterSmoothingCorrection,
} from '../common/eqShape';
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

import {
  clampPreAmp,
  AutoEqFormat,
  clampFrequency,
  clampGain,
  clampQuality,
  FilterTypeEnum,
  IFilter,
  IGraphicEqPoint,
  IPresetV2,
  isBandEnabled,
  IState,
  NO_GAIN_FILTER_TYPES,
  MAX_GAIN,
  TApoFeature,
  TApoLayer,
  TBandChannel,
} from '../common/constants';
import { getVoicingFilters, getVoicingGraphicEq } from '../common/voicing';
import { getDriverFilters, getDriverGraphicEq } from '../common/driver';
import {
  getHeadphoneFilters,
  getHeadphoneGraphicEq,
} from '../common/headphone';
import { layerGainLimit, MAX_CORRECTION_GAIN } from '../common/correctionRange';
import { layerGroupOf } from '../common/filterDesign';
import { getToneFilters } from '../common/tone';
import { punchDirective } from '../common/punch';
import { getSmartEqFilters, getSmartEqGraphicEq } from '../common/smartEq';
import { getSmartPreAmpGain } from '../common/smartHeadroom';
import {
  getEqMode,
  getCurveEqMode,
  eqModeGainScale,
  convolutionCorrection,
  getBandQ,
  getMainBandQ,
  getAppliedEqFilters,
  getEqModeCompensation,
  getStudioEqFilters,
  getStudioEqGraphic,
} from '../common/eqMode';
import { ownState } from './songSoundLoan';
import type { TGlobalPreset } from '../common/dsp/presetVoicing';

/**
 * Turning the live state into the text Equalizer APO reads.
 *
 * Four hundred and eighty-six lines, and the half of flush.ts that produces
 * rather than persists. Every layer becomes filters, every filter becomes a
 * line, and the preamp is measured from the sum of all of them — the arithmetic
 * that decides what a user actually hears.
 *
 * Separated from the file writing because the two fail differently and are
 * tested differently. This half is pure: given a state it returns a string, and
 * every invariant worth checking about the config can be checked without
 * touching a disk. The other half is paths, permissions, and JSON that may have
 * been hand-edited.
 */
const FILTER_TYPES: ReadonlySet<unknown> = new Set(
  Object.values(FilterTypeEnum),
);

/**
 * Whether a band can be written as a filter Equalizer APO can actually build.
 *
 * A NaN or Infinity anywhere in a band survives every numeric clamp and lands
 * in the config as text APO cannot parse into biquad coefficients. Dropping
 * the band costs one filter; writing it can take out the whole chain.
 */
const isRenderableFilter = ({
  type,
  frequency,
  gain,
  quality,
}: {
  type: FilterTypeEnum;
  frequency: number;
  gain: number;
  quality: number;
}) =>
  FILTER_TYPES.has(type) &&
  Number.isFinite(frequency) &&
  Number.isFinite(gain) &&
  Number.isFinite(quality);

/**
 * The single preamp value for a chain, in dB.
 *
 * Auto normalize reserves exactly the headroom the written filters need and
 * no more. Deriving it from the filters themselves — rather than trusting a
 * number computed elsewhere and saved — is what makes it self-correcting: the
 * response graph only recalculates while it is mounted, so a voicing or driver
 * change made on another tab used to leave the preamp describing a chain that
 * was no longer there.
 */
const resolvePreAmp = (
  state: IState,
  layers: IApoLayer[],
  hasConvolution: boolean,
) => {
  if (!state.isAutoPreAmpOn) {
    return state.preAmp;
  }

  const appliedLayers = layers.flatMap((layer) =>
    Array.from({ length: layer.passes ?? 1 }, () => layer),
  );
  const writtenFilters = appliedLayers.reduce<TChainFilter[]>(
    (written, layer) => written.concat(layer.filters),
    [],
  );

  // Native GraphicEQ stages have to be measured alongside the biquads at the
  // same frequencies. Adding each stage's independent maximum is safe but not
  // normalized: it reserves volume for boosts that never occur together.
  const curves = appliedLayers
    .map((layer) => layer.graphicPoints)
    .filter((points): points is IGraphicEqPoint[] => Boolean(points?.length));

  // The custom file is applied after FluidEQ's generated Preamp line, but its
  // parsed EQ commands still contribute to the level the output finally sees.
  // parseCustomFx removes editor-only GraphicEQ projections while retaining
  // explicit Filter commands from a mixed file. Unknown Plugin/Copy/Delay
  // commands remain outside this calculation because their gain cannot be
  // inferred safely.
  const customFx =
    state.customFx && !(state.bypassed ?? []).includes('custom')
      ? state.customFx
      : undefined;
  const customFilters = Object.values(customFx?.filters ?? {});
  if (customFx?.graphicEq?.length) {
    curves.push(customFx.graphicEq);
  }

  // A generated impulse is represented by the filters that created it. A
  // downloaded/imported WAV is represented by its measured response instead;
  // companion ParametricEQ filters omit the gain baked into the file and are
  // therefore unsuitable for absolute headroom.
  const convolutionFilters =
    hasConvolution && state.convolution && !state.convolution.fileName
      ? Object.values(state.convolution.filters || {})
      : [];
  if (
    hasConvolution &&
    state.convolution?.fileName &&
    state.convolution.response?.length
  ) {
    curves.push(state.convolution.response);
  } else if (
    hasConvolution &&
    state.convolution?.fileName &&
    Number.isFinite(state.convolution.peakGainDb)
  ) {
    // Legacy metadata with only a peak cannot say where that peak occurs. A
    // flat curve at that value is conservative until the WAV is re-analyzed.
    const peak =
      (state.convolution.peakGainDb as number) *
      eqModeGainScale(getCurveEqMode(state));
    curves.push([
      { frequency: 10, gain: peak },
      { frequency: 20000, gain: peak },
    ]);
  }

  const response = (ear?: TBandChannel) => ({
    filters: [
      // One ear's chain at a time when a band is kept to one ear: the two
      // ears never hear each other's bands, so summing them would reserve
      // room for a boost neither ear gets.
      ...(ear
        ? writtenFilters.filter(
            (filter) => filter.channel === undefined || filter.channel === ear,
          )
        : writtenFilters),
      ...convolutionFilters,
      ...(getCurveEqMode(state) === 'double' ? convolutionFilters : []),
      ...customFilters,
      ...getEqModeCompensation(
        customFilters,
        getCurveEqMode(state),
        getBandQ(state, 'curves'),
      ),
    ],
    curves: [
      ...curves.map((curve) => {
        if (
          curve === customFx?.graphicEq &&
          getCurveEqMode(state) !== 'normal'
        ) {
          const smoothed = smoothEqCurve(curve, state.curveSmoothing);
          return getCurveEqMode(state) === 'studio'
            ? getStudioEqGraphic(smoothed)
            : smoothed.map((point) => ({ ...point, gain: 2 * point.gain }));
        }
        if (
          curve === state.convolution?.response &&
          getCurveEqMode(state) === 'double'
        ) {
          return curve.map((point) => ({
            ...point,
            gain: eqModeGainScale(getCurveEqMode(state)) * point.gain,
          }));
        }
        return curve === customFx?.graphicEq
          ? smoothEqCurve(curve, state.curveSmoothing)
          : curve;
      }),
      filterSmoothingCorrection(
        getAppliedEqFilters(
          customFilters,
          getCurveEqMode(state),
          getBandQ(state, 'curves'),
        ),
        state.curveSmoothing,
      ),
      ...(hasConvolution
        ? [
            convolutionCorrection(
              state.convolution,
              getCurveEqMode(state),
              getBandQ(state, 'curves'),
              state.curveSmoothing,
            ),
          ]
        : []),
    ],
    constantGain: customFx?.preAmp ?? 0,
  });

  /*
   * ONE SWITCH, AND ON MEANS BOTH HALVES OF IT.
   *
   * There is no separate adaptive mode to enable. Auto normalize on reserves
   * what the music needs — the arithmetic and the measurement together — and off
   * hands the level back to the user, which is the early return at the top of
   * this function.
   *
   * The two halves answer different questions and neither can answer the
   * other's. The arithmetic protects what happens INSIDE Equalizer APO, where a
   * boosted chain can push a full-scale input past 0 dB, and it is a proof
   * rather than a measurement, so it holds whatever is playing and wherever the
   * volume knob is. The measurement protects what happens AFTER: Windows applies
   * its volume APO downstream of us and ends the path with a limiter, so whether
   * that limiter fires depends on a number this process cannot compute. The
   * renderer can see it, and reports it.
   *
   * With nothing measured yet, `getSmartPreAmpGain` reproduces the worst case
   * exactly. So a cold start, a silent room and a machine whose loopback never
   * opens all behave precisely like the auto-normalize that shipped, by
   * construction rather than by a special case written here.
   */
  const preAmpFor = (ear?: TBandChannel) =>
    getSmartPreAmpGain(
      response(ear),
      state.smartHeadroomProgramme ?? [],
      state.smartHeadroomTrimDb ?? 0,
    );
  // One preamp for both ears, so it is the louder ear's: the other ear is
  // turned down by the same amount and keeps its balance against it.
  return writtenFilters.some((filter) => filter.channel !== undefined)
    ? Math.min(preAmpFor('left'), preAmpFor('right'))
    : preAmpFor();
};

/**
 * A filter stripped to what a config line is made of: its four numbers, and
 * the one ear it is kept to when its output has left and right apart.
 */
type TChainFilter = Pick<
  IFilter,
  'type' | 'frequency' | 'gain' | 'quality' | 'channel'
>;

/** What one feature contributes to a device's chain. */
interface IApoLayer {
  feature: TApoFeature;
  passes?: 2;
  gainLimit?: number;
  /** The filters it writes, in order. Empty for a GraphicEQ profile. */
  filters: TChainFilter[];
  /** The `GraphicEQ:` command it writes instead of filters, if any. */
  graphicEq?: string;
  /**
   * The points that command was built from.
   *
   * Kept beside the rendered line so the preamp can measure the curve's peak
   * without parsing the text back out of it — see `resolvePreAmp`.
   */
  graphicPoints?: IGraphicEqPoint[];
}

/**
 * A layer's filters, stripped to what the config needs.
 *
 * The `isRenderableFilter` pass is the last line of defence before Equalizer
 * APO. A band whose numbers are not finite — a malformed import, a corrupt
 * preset — cannot be rendered as a filter APO can build, so it is dropped
 * rather than written out as `Fc NaN Hz` and left for APO to choke on.
 *
 * So is a band whose type is not one of FluidEQ's: the type is written as
 * text, and only a name FluidEQ knows is one.
 */
const layerFilters = (filters: TChainFilter[]): TChainFilter[] =>
  filters
    .filter(isRenderableFilter)
    .map(({ type, frequency, gain, quality, channel }) => ({
      type,
      frequency,
      gain,
      quality,
      ...(channel ? { channel } : {}),
    }));

/**
 * The chain a state describes, feature by feature.
 *
 * A feature with nothing to say is absent rather than empty, which is what lets
 * the writer decide "this device has no voicing" by asking whether the layer is
 * there — the same question, whether it ends up as an omitted block of lines or
 * an omitted `Include:`.
 *
 * A bypassed feature is absent for the same reason and by the same route, and
 * that is the whole implementation of the A/B switch. Its settings are
 * untouched; they simply are not written. Dropping it here rather than at the
 * `Include:` is what keeps the preamp honest — the headroom comes back the
 * moment the layer stops being applied, because it is measured over what was
 * actually written.
 */
const buildLayers = (state: IState): IApoLayer[] => {
  const layers: IApoLayer[] = [];
  const { voicing } = state;
  const isBypassed = (layer: TApoLayer) =>
    (state.bypassed ?? []).includes(layer);
  const addLayer = (feature: TApoFeature, filters: TChainFilter[]) => {
    if (filters.length && !isBypassed(feature)) {
      layers.push({ feature, filters });
    }
  };

  /**
   * A graphic curve as the one line APO reads it from, or nothing.
   *
   * Shared by the EQ and the headphone layer because they are the same command
   * with the same rules: non-finite points dropped, gains clamped, order kept.
   * Order matters — APO interpolates between neighbouring points, so sorting
   * them would be redrawing the curve rather than tidying it.
   */
  const graphicEqCommand = (
    points: IGraphicEqPoint[],
    gainLimit = MAX_GAIN,
  ): string | undefined => {
    const written = points
      .filter(
        ({ frequency, gain }) =>
          Number.isFinite(frequency) && Number.isFinite(gain),
      )
      .map(
        ({ frequency, gain }) =>
          `${frequency} ${Math.max(-gainLimit, Math.min(gainLimit, gain))}`,
      )
      .join('; ');
    return written ? `GraphicEQ: ${written}` : undefined;
  };

  // Outside the isFlat check, like the voicing: clearing the EQ resets the
  // bands somebody tuned, not the correction for what they are listening on.
  const driverCurve = graphicEqCommand(getDriverGraphicEq(state.driver));
  if (driverCurve && !isBypassed('driver')) {
    layers.push({
      feature: 'driver',
      filters: [],
      graphicEq: driverCurve,
      graphicPoints: getDriverGraphicEq(state.driver),
    });
  } else {
    addLayer('driver', layerFilters(getDriverFilters(state.driver)));
  }

  // Ahead of the user's bands, like the driver, and outside the isFlat check
  // for the same reason: clearing the EQ resets the tuning somebody made, not
  // the published correction for the headphones they are wearing. That it used
  // to live inside those bands is exactly why clearing took it with it.
  //
  // A profile published as a graphic curve is written as one, not as the
  // peaking filters the parser fits to it for the editor's benefit. Those exist
  // so there is something to draw and something to drag; handing them to APO in
  // place of the curve substitutes a smoothed approximation for the
  // measurement, which is a downgrade nobody chose.
  const headphoneCurve = graphicEqCommand(
    getHeadphoneGraphicEq(state.headphone),
    MAX_CORRECTION_GAIN,
  );
  if (headphoneCurve && !isBypassed('headphone')) {
    layers.push({
      feature: 'headphone',
      filters: [],
      graphicEq: headphoneCurve,
      graphicPoints: getHeadphoneGraphicEq(state.headphone),
    });
  } else {
    addLayer('headphone', layerFilters(getHeadphoneFilters(state.headphone)));
  }

  if (!state.isFlat && !isBypassed('eq')) {
    if (state.eqFormat === AutoEqFormat.GRAPHIC && state.graphicEq?.length) {
      const points = state.graphicEq;
      const eqCurve = graphicEqCommand(points);
      if (eqCurve) {
        layers.push({
          feature: 'eq',
          filters: [],
          graphicEq: eqCurve,
          graphicPoints: points,
        });
      }
    } else {
      const filters = Object.values(state.filters)
        .filter(isBandEnabled)
        .filter(isRenderableFilter);
      addLayer(
        'eq',
        // A band switched off is dropped here rather than written as an APO
        // `OFF` filter, and that is what keeps the preamp honest: auto
        // normalize reserves headroom by measuring the filters that were
        // actually written, so a band left in the chain in any form would go
        // on reserving room for a boost nobody can hear.
        layerFilters(filters).filter(
          // A zero-gain PK/shelf is neutral. Do not leave inert EQ commands in
          // APO after the user presses Reset gains.
          ({ gain, type }) =>
            ![
              FilterTypeEnum.PK,
              FilterTypeEnum.LSC,
              FilterTypeEnum.HSC,
            ].includes(type) || clampGain(gain) !== 0,
        ),
      );
    }
  }

  // The Tone panel's three dials, right after the bands they sit over and
  // never inside them (`tone.ts`). Outside the isFlat check: a flat EQ is
  // bands at zero, and the tone is not a band.
  addLayer('tone', layerFilters(getToneFilters(state.tone)));

  // Deliberately outside the isFlat check: clearing the EQ resets the bands the
  // user tuned, not the target curve they chose, and switching the voicing off
  // restores their tuning untouched.
  const voicingCurve = graphicEqCommand(getVoicingGraphicEq(voicing));
  if (voicingCurve && !isBypassed('voicing')) {
    layers.push({
      feature: 'voicing',
      filters: [],
      graphicEq: voicingCurve,
      graphicPoints: getVoicingGraphicEq(voicing),
    });
  } else {
    addLayer('voicing', layerFilters(getVoicingFilters(voicing)));
  }

  // Outside the isFlat check for the same reason as the other two layers —
  // clearing the bands the user tuned does not un-measure what came out of the
  // speakers.
  const smartCurve = graphicEqCommand(getSmartEqGraphicEq(state.smartEq));
  if (smartCurve && !isBypassed('smart')) {
    layers.push({
      feature: 'smart',
      filters: [],
      graphicEq: smartCurve,
      graphicPoints: getSmartEqGraphicEq(state.smartEq),
    });
  } else {
    addLayer('smart', layerFilters(getSmartEqFilters(state.smartEq)));
  }

  return layers.map((layer) => {
    const scope = layerGroupOf(layer.feature);
    const mode = scope === 'eq' ? getEqMode(state) : getCurveEqMode(state);
    const shape =
      layer.feature === 'eq' ? getMainBandQ(state) : getBandQ(state, scope);
    // A slider's range, or a correction's for the headphone layer: what the
    // correction publishes is what gets written (`correctionRange.ts`).
    const limit = layerGainLimit(layer.feature);
    const source = layer.graphicPoints
      ? smoothEqCurve(
          layer.graphicPoints,
          scope === 'curves' ? state.curveSmoothing : 'off',
        )
      : undefined;
    const filters =
      mode === 'studio'
        ? getStudioEqFilters(layer.filters, shape, limit)
        : shapeEqFilters(layer.filters, shape);
    const correction =
      scope === 'curves'
        ? filterSmoothingCorrection(filters, state.curveSmoothing)
        : [];
    let points = correction.length ? correction : undefined;
    if (source) {
      points = mode === 'studio' ? getStudioEqGraphic(source, limit) : source;
    }
    return {
      ...layer,
      filters,
      ...(mode === 'double' ? { passes: 2 as const } : {}),
      gainLimit: mode === 'studio' ? limit * 1.5 : limit,
      ...(points
        ? {
            graphicPoints: points,
            graphicEq: graphicEqCommand(
              points,
              source ? limit * 1.5 : Number.MAX_VALUE,
            ),
          }
        : {}),
    };
  });
};

/**
 * A number as a config line should carry it.
 *
 * A fitted correction arrives as full double precision, so bands went into the
 * file reading `Gain -0.5473804429990239 dB Q 2.530281730867148` — sixteen
 * significant figures for a quantity whose smallest audible step is around a
 * tenth of a decibel. APO parses it perfectly well and nobody can read it, and
 * one of the things the split was for is a config a person can open at two in
 * the morning and understand.
 *
 * Two places is past the threshold of hearing and past what any of these
 * controls can express, so nothing is lost. Trailing zeros go with it: `3.5`
 * rather than `3.50`, and `4` rather than `4.00`.
 */
const configNumber = (value: number) => Math.round(value * 100) / 100;

const customEqCompensation = (state: IState): string[] => {
  const mode = getCurveEqMode(state);
  if (
    (mode === 'normal' &&
      getBandQ(state, 'curves') === 'off' &&
      curveSmoothingOf(state.curveSmoothing) === 'off') ||
    !state.customFx ||
    state.bypassed?.includes('custom')
  ) {
    return [];
  }
  const filters = getEqModeCompensation(
    Object.values(state.customFx.filters).filter(isRenderableFilter),
    mode,
    getBandQ(state, 'curves'),
  );
  const lines = filters.map((filter, index) =>
    renderFilter(filter, index + 1, Number.MAX_VALUE),
  );
  const smoothingCorrection = filterSmoothingCorrection(
    getAppliedEqFilters(
      Object.values(state.customFx.filters),
      mode,
      getBandQ(state, 'curves'),
    ),
    state.curveSmoothing,
  );
  if (smoothingCorrection.length) {
    lines.push(
      `GraphicEQ: ${smoothingCorrection.map((point) => `${point.frequency} ${point.gain}`).join('; ')}`,
    );
  }
  const points = state.customFx.graphicEq;
  if (points?.length) {
    const smoothed = smoothEqCurve(points, state.curveSmoothing);
    const desired =
      mode === 'studio'
        ? getStudioEqGraphic(smoothed)
        : smoothed.map((point) => ({
            ...point,
            gain: eqModeGainScale(mode) * point.gain,
          }));
    const original = getResponseGainAtFrequencies(
      { curves: [points] },
      desired.map((point) => point.frequency),
    );
    lines.push(
      `GraphicEQ: ${desired.map((point, index) => `${point.frequency} ${configNumber(point.gain - original[index])}`).join('; ')}`,
    );
  }
  return lines;
};

/** Equalizer APO's own names for the front pair, and for every channel. */
const CHANNEL_LINE = {
  both: 'Channel: all',
  left: 'Channel: L',
  right: 'Channel: R',
} as const;

const renderFilter = (
  filter: TChainFilter,
  index: number,
  gainLimit = MAX_GAIN,
) => {
  const head = `Filter ${index}: ON ${filter.type} Fc ${clampFrequency(
    filter.frequency,
  )} Hz`;
  const quality = configNumber(clampQuality(filter.quality));
  // Band pass, notch, low pass and high pass have no Gain parameter in
  // Equalizer APO's ParametricEQ grammar — the token only belongs to the
  // peaking and shelf forms. Emitting it for the others makes APO reject the
  // line, so the band silently did nothing.
  return NO_GAIN_FILTER_TYPES.includes(filter.type)
    ? `${head} Q ${quality}`
    : `${head} Gain ${configNumber(Math.max(-gainLimit, Math.min(gainLimit, filter.gain)))} dB Q ${quality}`;
};

/**
 * One layer's lines, numbered on from `startIndex`.
 *
 * The index is a label, not an address, and this is the assumption the whole
 * split rests on: a feature file that starts again at `Filter 1:` is only safe
 * if nothing downstream reads the number. Equalizer APO's own source settles
 * it — `BiQuadFilterFactory::createFilter` tests `command.find(L"Filter") == 0`
 * and never parses the digits at all, constructing one biquad per matching line
 * and appending it in document order.
 *
 * Written into a single file the count still runs on across the layers, because
 * a repeated index in one file reads like a mistake to anyone opening it.
 * Written into a file per feature each starts at 1, which is what makes a
 * feature file independent of every other feature — the point of splitting them.
 */
const renderLayer = (layer: IApoLayer, startIndex = 0): string[] => {
  // Both ears' bands first, then each ear's own under its `Channel:` line,
  // then every channel again so nothing after this layer — in this file or
  // the next one included — inherits an ear. Biquads in a cascade commute,
  // so grouping by ear changes no sound, only the order the lines read in.
  const groups = (['both', 'left', 'right'] as const)
    .map((side) => ({
      side,
      filters: layer.filters.filter(
        (filter) => (filter.channel ?? 'both') === side,
      ),
    }))
    .filter((group) => group.filters.length > 0);
  const isOneEared = groups.some((group) => group.side !== 'both');
  let index = startIndex;
  return Array.from({ length: layer.passes ?? 1 }, () => [
    ...groups.flatMap((group) => [
      ...(isOneEared ? [CHANNEL_LINE[group.side]] : []),
      ...group.filters.map((filter) => {
        index += 1;
        return renderFilter(filter, index, layer.gainLimit);
      }),
    ]),
    ...(isOneEared ? [CHANNEL_LINE.both] : []),
    ...(layer.graphicEq ? [layer.graphicEq] : []),
  ]).flat();
};

/**
 * The one `Preamp:` line for a chain.
 *
 * This line MUST be "Preamp" without a capitalized P for APO to work.
 *
 * One preamp for the whole chain, and its value is derived here rather than
 * stored. Every layer shares it, so it has to cancel the peak of all of them
 * combined — and because it is recomputed from what was just written, removing
 * a layer gives its headroom straight back instead of leaving the output
 * quietly attenuated for a boost that no longer exists.
 *
 * It is therefore the one thing that cannot move into a feature's own file: the
 * peak of a sum is not the sum of the peaks, so independent reserves would
 * under-protect. It belongs to the device, after everything it is protecting.
 */
const preAmpLine = (
  state: IState,
  layers: IApoLayer[],
  hasConvolution: boolean,
) => `Preamp: ${clampPreAmp(resolvePreAmp(state, layers, hasConvolution))} dB`;

/**
 * Whether the impulse response is part of this chain.
 *
 * The convolution never becomes a feature file — APO applies an impulse as a
 * stage of its own, ahead of the filters, so it is one `Convolution:` line in
 * the device file. But it is switched off the same way everything else is, by
 * the line not being written, which is what lets it take the same A/B switch as
 * the layers that do get files.
 */
const isConvolutionApplied = (state: IState, convolutionFileName?: string) =>
  Boolean(state.convolution && convolutionFileName) &&
  !(state.bypassed ?? []).includes('convolution');

/**
 * The effective root preamp for the final generated chain.
 *
 * Exported for main-process state synchronization. The APO writer has always
 * derived this value at the last possible moment, but keeping it private meant
 * `state.preAmp` could still hold the manual value after automatic mode was
 * enabled. The sound and the slider then described different roots, and an
 * attached profile could be saved with the stale manual number.
 */
export const getResolvedPreAmp = (
  state: IState,
  convolutionFileName = state.convolution
    ? (state.convolution.fileName ?? 'generated-convolution.wav')
    : undefined,
) =>
  clampPreAmp(
    resolvePreAmp(
      state,
      buildLayers(state),
      isConvolutionApplied(state, convolutionFileName),
    ),
  );

/**
 * A whole chain as one block of config text.
 *
 * The flat form: everything for one device between its `Device:` line and its
 * preamp. Nothing writes this to disk any more — `stateToApoFiles` does that,
 * split across files — but it is still exactly what APO ends up seeing once the
 * includes are followed, which makes it the right thing to compare a config on
 * disk against when deciding whether anything drifted while we were away.
 */
export const stateToString = (
  state: IState,
  convolutionFileName?: string,
  devicePattern = 'all',
) => {
  if (!state.isEnabled) {
    return '';
  }

  const hasConvolution = isConvolutionApplied(state, convolutionFileName);
  const layers = buildLayers(state);
  const output = [`Device: ${devicePattern}`, 'Channel: all'];

  if (hasConvolution && convolutionFileName) {
    output.push(...convolutionModeLines(state, convolutionFileName));
  }

  let filterIndex = 0;
  layers.forEach((layer) => {
    output.push(...renderLayer(layer, filterIndex));
    filterIndex += layer.filters.length * (layer.passes ?? 1);
  });

  output.push(preAmpLine(state, layers, hasConvolution));

  return output.join('\n\r');
};

const convolutionModeLines = (state: IState, fileName: string): string[] => {
  const line = `Convolution: ${fileName}`;
  const mode = getCurveEqMode(state);
  const base = mode === 'double' ? [line, line] : [line];
  const correction = convolutionCorrection(
    state.convolution,
    mode,
    getBandQ(state, 'curves'),
    state.curveSmoothing,
  );
  return correction.length
    ? [
        ...base,
        `GraphicEQ: ${correction.map((point) => `${point.frequency} ${point.gain}`).join('; ')}`,
      ]
    : base;
};

export const bandPhaseScopes = (
  state: IState,
): { eq: boolean; curves: boolean } => {
  const layers = buildLayers(state);
  const hasBands = (group: 'eq' | 'curves') =>
    layers.some(
      (layer) =>
        layerGroupOf(layer.feature) === group && layer.filters.length > 0,
    );
  return { eq: hasBands('eq'), curves: hasBands('curves') };
};

export const hasSampledCurveLayers = (state: IState): boolean =>
  state.isEnabled &&
  buildLayers(state).some(
    (layer) => layer.feature !== 'eq' && Boolean(layer.graphicPoints?.length),
  );

/** A chain as the pieces the device file is assembled from. */
export interface IApoChainFiles {
  /** The `Convolution:` line, when this device has an impulse response. */
  convolution?: string;
  /** One entry per feature with anything to say, in the order APO applies them. */
  features: Array<{ feature: TApoFeature; lines: string[] }>;
  /** The `Preamp:` line, sized over every filter of every feature above. */
  preAmp: string;
  engineDirectives?: string[];
  /** Whether the user-owned custom file should remain in the chain. */
  custom?: boolean;
  customEqCompensation?: string[];
}

/**
 * A chain as one file per feature, plus what has to stay with the device.
 *
 * The point is that a feature is one thing even though its filters are many.
 * Ten `Filter:` lines sharing a config with everyone else's cannot be switched
 * off atomically; one `Include:` line can simply not be written. Everything a
 * feature contributes goes in its own file and nothing else does, so a write
 * for one of them cannot reach another's.
 *
 * Two things stay behind, both because they are properties of the whole chain
 * rather than of any feature: the convolution, which APO applies before all of
 * them, and the preamp, which is sized against all of them at once.
 */
export const stateToApoFiles = (
  state: IState,
  convolutionFileName?: string,
  _playing?: TGlobalPreset,
): IApoChainFiles | undefined => {
  if (!state.isEnabled) {
    return undefined;
  }

  const hasConvolution = isConvolutionApplied(state, convolutionFileName);
  const layers = buildLayers(state);

  return {
    ...(hasConvolution && convolutionFileName
      ? {
          convolution: convolutionModeLines(state, convolutionFileName).join(
            '\r\n',
          ),
        }
      : {}),
    features: layers.map((layer) => ({
      feature: layer.feature,
      lines: renderLayer(layer),
    })),
    preAmp: preAmpLine(state, layers, hasConvolution),
    engineDirectives: [
      `# FluidEQAutoPreamp: ${state.isAutoPreAmpOn ? 'ON' : 'OFF'}`,
      ...punchDirective(state.punch),
      // The Tone is three filters and never a sampled curve, so like the
      // bands it keeps no curves stage (and its delay) switched on.
      ...(layers.some(
        (layer) => layer.feature !== 'eq' && layer.feature !== 'tone',
      ) ||
      hasConvolution ||
      Object.keys(state.customFx?.filters ?? {}).length > 0 ||
      (state.customFx?.graphicEq?.length ?? 0) > 0
        ? ['# FluidEQCurveStage: ON']
        : []),
    ],
    // The custom file is deliberately not part of `layers`: FluidEQ cannot
    // inspect arbitrary Plugin/Copy/Delay commands when reserving headroom.
    // It can still switch its Include line for an A/B comparison.
    custom: !(state.bypassed ?? []).includes('custom'),
    customEqCompensation: customEqCompensation(state),
  };
};

/**
 * The state as `state.txt` should hold it.
 *
 * The measurement is left out, and the type has said so since it was added —
 * "SESSION ONLY. Deliberately never persisted" — while this function wrote the
 * whole object and put it on disk anyway. It cost nothing for as long as the
 * config writer could not see the measurement at all; the moment it could, a
 * launch would have reserved this morning's headroom from last night's music,
 * at full confidence, before a single frame had been heard. Every launch starts
 * with no opinion, which is the worst case, and listens its way down from
 * there.
 *
 * Nor a song's lent sound: the listener's own stands in for it
 * (`songSoundLoan.ts`), so an app that ends while a remembered song plays
 * starts again with theirs.
 */
export const serializeState = (state: IState) => {
  const { smartHeadroomProgramme, smartHeadroomTrimDb, ...persisted } =
    ownState(state);
  return JSON.stringify(persisted);
};

export const serializePreset = (preset: IPresetV2) => {
  return JSON.stringify(preset);
};
