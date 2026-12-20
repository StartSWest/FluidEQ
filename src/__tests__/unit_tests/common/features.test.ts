/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  FEATURE_PRESETS,
  FEATURES,
  PRESET_FEATURES_OFF,
  presetOfFeatures,
  readFeaturesOff,
  sameFeaturesOff,
  withFeature,
} from 'common/features';
import { PLACE_BAR_ORDER } from '../../../renderer/utils/titlebarPlaces';

describe('the parts of FluidEQ that can be switched off', () => {
  it('are exactly the title bar places other than the equaliser and the Store', () => {
    expect([...FEATURES].sort()).toEqual(
      PLACE_BAR_ORDER.filter((place) => place !== 'community').sort(),
    );
  });

  it('reads a Store switched off by an earlier build as on: the Store is mandatory', () => {
    expect(readFeaturesOff(['community', 'karaoke'])).toEqual(['karaoke']);
    expect(presetOfFeatures(readFeaturesOff(['community']))).toBe('everything');
  });

  it('reads a stored value in order, each once, and nothing it does not know', () => {
    expect(readFeaturesOff(['share', 'dsp', 'share', 'eq', 7])).toEqual([
      'dsp',
      'share',
    ]);
    expect(readFeaturesOff('dsp')).toEqual([]);
    expect(readFeaturesOff(undefined)).toEqual([]);
  });

  it('names the preset a set of switches is, whatever their order', () => {
    expect(presetOfFeatures([])).toBe('everything');
    expect(presetOfFeatures(['share', 'video', 'karaoke', 'library'])).toBe(
      'audio',
    );
    expect(presetOfFeatures([...FEATURES])).toBe('headphone');
    // The sound with the music player: only Online Media and Share Audio go.
    expect(presetOfFeatures(['share', 'video'])).toBe('player');
    expect(presetOfFeatures(['library'])).toBeUndefined();
  });

  it('keeps every sound part in Audio processing only and none in Headphone EQ only', () => {
    const { audio } = PRESET_FEATURES_OFF;
    expect(audio).not.toContain('dsp');
    expect(audio).not.toContain('mic');
    expect(audio).not.toContain('games');
    expect(PRESET_FEATURES_OFF.headphone).toHaveLength(FEATURES.length);
    // Three distinct presets, none the same switches as another.
    const shapes = FEATURE_PRESETS.map((p) =>
      [...PRESET_FEATURES_OFF[p]].sort().join(),
    );
    expect(new Set(shapes).size).toBe(FEATURE_PRESETS.length);
  });

  it('turns one part on or off and leaves the rest as they were', () => {
    expect(withFeature(['library'], 'share', false)).toEqual([
      'library',
      'share',
    ]);
    expect(withFeature(['library', 'share'], 'library', true)).toEqual([
      'share',
    ]);
    expect(sameFeaturesOff(['mic', 'dsp'], ['dsp', 'mic'])).toBe(true);
    expect(sameFeaturesOff(['mic'], ['dsp'])).toBe(false);
  });
});
