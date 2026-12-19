/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  getDefaultFilters,
  isBandEnabled,
  NO_GAIN_FILTER_TYPES,
  type FilterTypeEnum,
  type IPresetV2,
} from '../constants';
import { getBandQ, getMainBandQ } from '../eqMode';
import { bandQFactor, shapeEqFilters, type TBandQ } from '../eqShape';
import { FLAT_TONE, getToneFilters } from '../tone';
import {
  getVoicingFilters,
  getVoicingGraphicEq,
  isVoicingActive,
} from '../voicing';
import { DSP_DEFAULTS, type IEqBandSettings } from './chain';
import { GAME_OWN_CURVE_ID } from './gameCurves';
import { clampPresetCurve } from './presetCurveClamp';
import { dspPresetVoicing, dspVoicingPresetId } from './presetVoicing';

interface IFoldFilter {
  type: FilterTypeEnum;
  frequency: number;
  gain: number;
  quality: number;
}

const shapes = (filter: IFoldFilter): boolean =>
  filter.gain !== 0 || NO_GAIN_FILTER_TYPES.includes(filter.type);

/**
 * A band of Your EQ's as the Preset layer has to hold it to be written the
 * same. The bands have a Band Q of their own (`getMainBandQ`), the layers the
 * group's (`getBandQ`), and each narrows a peak by a factor of its gain alone:
 * the band is stored at the Q its own choice wrote, divided by what the
 * layers' choice will multiply it by. Where both choices agree it is as it
 * was.
 */
const asLayerBand = (
  filter: IFoldFilter,
  own: TBandQ,
  layers: TBandQ,
): IFoldFilter =>
  own === layers
    ? filter
    : {
        ...filter,
        quality:
          shapeEqFilters([filter], own)[0].quality /
          bandQFactor(layers, filter),
      };

const bandOf = (filter: IFoldFilter): IEqBandSettings => ({
  enabled: true,
  type: filter.type,
  frequency: filter.frequency,
  gainDb: filter.gain,
  quality: filter.quality,
  dynamic: false,
  thresholdDb: -24,
});

/**
 * A game's sound with its own bands and Tone moved into its curve, or
 * undefined when it has none to move.
 *
 * A game has one curve now, edited on its Curve part (Ivan, 2026-12-02, "One
 * Curve filter"); the Lab's EQ part, where bands were added to a game, is
 * gone. A game tuned there would have kept bands nothing in the Lab shows, so
 * they go into the curve as it loads, beside what the curve already played.
 *
 * Nothing moves to a different sound. The bands, the Tone and the Preset layer
 * are all in Your EQ's group (`layerGroupOf`): one strength, one phase, one
 * Treble choice, so a filter plays the same from either file, and filters in
 * series commute. The one thing the bands keep apart is their Band Q, which
 * `asLayerBand` carries over. The curve's own strength is baked into its
 * gains first, since the bands beside it never went through it; a curve that
 * was switched off brings none of its bands, and the result plays switched
 * on, or the
 * bands it now carries would go silent with it.
 */
const foldGameBands = (sound: IPresetV2): IPresetV2 | undefined => {
  const bypassed = sound.bypassed ?? [];
  const ownShape = getMainBandQ(sound);
  const layerShape = getBandQ(sound, 'eq');
  // Bands under Clear EQ (`isFlat`) are kept for the listener and never
  // written, so they stay where they are: in the curve they would play.
  const own =
    bypassed.includes('eq') || sound.isFlat === true
      ? []
      : Object.values(sound.filters ?? {})
          .filter((filter) => isBandEnabled(filter))
          .filter(shapes)
          .map((filter) => asLayerBand(filter, ownShape, layerShape));
  const tone = bypassed.includes('tone') ? [] : getToneFilters(sound.tone);
  if (own.length === 0 && tone.length === 0) {
    return undefined;
  }
  const curveOn =
    isVoicingActive(sound.voicing) && !bypassed.includes('voicing');
  // A curve that plays as sampled points has no bands to put beside the
  // game's, and rewritten as bands it would lose its shape: such a game keeps
  // its bands where they play.
  if (curveOn && getVoicingGraphicEq(sound.voicing).length > 0) {
    return undefined;
  }
  const curve = curveOn ? getVoicingFilters(sound.voicing) : [];
  const settings = clampPresetCurve({
    ...DSP_DEFAULTS.eq,
    enabled: true,
    bands: [...curve, ...own, ...tone].map(bandOf),
  });
  const id = dspVoicingPresetId(sound.voicing) ?? GAME_OWN_CURVE_ID;
  // A part switched off is left as it was, switched off: it plays nothing
  // either way, and what it holds is still the listener's.
  return {
    ...sound,
    ...(own.length > 0 ? { filters: getDefaultFilters() } : {}),
    ...(tone.length > 0 ? { tone: { ...FLAT_TONE } } : {}),
    voicing: dspPresetVoicing(id, settings),
    bypassed: bypassed.filter((layer) => layer !== 'voicing'),
  };
};

export default foldGameBands;
