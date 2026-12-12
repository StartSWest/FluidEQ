/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  IKnobEqBand,
  IKnobEqSettings,
  KNOB_EQ_DEFAULTS,
  TKnobEqVoice,
} from './knobEqStage';

export const KNOB_EQ_PRESET_GROUPS = ['basic'] as const;

export type TKnobEqPresetGroup = (typeof KNOB_EQ_PRESET_GROUPS)[number];

/** A profile owns the sound, never whether the stage runs. */
export type IKnobEqPresetSettings = Omit<
  IKnobEqSettings,
  'enabled' | 'presetId' | 'isolate'
>;

export interface IKnobEqPreset {
  id: string;
  labelKey: string;
  group: TKnobEqPresetGroup;
  settings: IKnobEqPresetSettings;
}

const band = (
  gainDb: number,
  frequencyHz: number,
  focus: number,
): IKnobEqBand => ({
  gainDb,
  frequencyHz,
  focus,
});

const profile = (
  bass: IKnobEqBand,
  mid: IKnobEqBand,
  treble: IKnobEqBand,
  texture: number,
  voice: TKnobEqVoice,
): IKnobEqPresetSettings => ({ bass, mid, treble, texture, voice });

/**
 * Starting points, each named for what it is reached for and each a few
 * decibels, the way a console's EQ is used: a place to begin turning from,
 * not a finished sound. None was tuned by measurement; they are the
 * maintainer's to listen to and change.
 */
export const KNOB_EQ_PRESET_BY_ID = {
  warmVinyl: {
    id: 'warmVinyl',
    labelKey: 'dsp.knobEqPreset.warmVinyl',
    group: 'basic',
    // A fuller bottom, a touch less top, and the valve's thickness.
    settings: profile(
      band(3, 90, 0.2),
      band(-1.5, 400, 0.4),
      band(-1, 9000, 0.1),
      0.45,
      'valve',
    ),
  },
  tapeDeck: {
    id: 'tapeDeck',
    labelKey: 'dsp.knobEqPreset.tapeDeck',
    group: 'basic',
    // Tape's own bump low down and its rounded top.
    settings: profile(
      band(2, 70, 0.3),
      band(0, 1000, 0.5),
      band(-1.5, 12000, 0),
      0.5,
      'tape',
    ),
  },
  bigIron: {
    id: 'bigIron',
    labelKey: 'dsp.knobEqPreset.bigIron',
    group: 'basic',
    // Weight under the mix and a clearer low middle over it.
    settings: profile(
      band(4, 60, 0.35),
      band(-2, 350, 0.5),
      band(1.5, 8000, 0.2),
      0.4,
      'iron',
    ),
  },
  radioVoice: {
    id: 'radioVoice',
    labelKey: 'dsp.knobEqPreset.radioVoice',
    group: 'basic',
    // Speech forward: less rumble, more of where the words are.
    settings: profile(
      band(-3, 120, 0),
      band(3, 2500, 0.5),
      band(-2, 7000, 0.1),
      0.25,
      'transistor',
    ),
  },
  openAir: {
    id: 'openAir',
    labelKey: 'dsp.knobEqPreset.openAir',
    group: 'basic',
    // The top opened as a shelf, with the sheen that goes with it.
    settings: profile(
      band(0, 80, 0.2),
      band(-1, 500, 0.3),
      band(4, 12000, 0),
      0.3,
      'silk',
    ),
  },
  loudness: {
    id: 'loudness',
    labelKey: 'dsp.knobEqPreset.loudness',
    group: 'basic',
    // Both ends up for quiet listening, the middle left a little behind.
    settings: profile(
      band(5, 80, 0.1),
      band(-2, 800, 0.2),
      band(4, 10000, 0.1),
      0.15,
      'valve',
    ),
  },
  punchyBass: {
    id: 'punchyBass',
    labelKey: 'dsp.knobEqPreset.punchyBass',
    group: 'basic',
    // A bell on the kick rather than a shelf under everything.
    settings: profile(
      band(6, 100, 0.7),
      band(0, 1000, 0.5),
      band(1, 9000, 0.2),
      0.3,
      'transistor',
    ),
  },
} as const satisfies Record<string, IKnobEqPreset>;

export type TKnobEqPresetId = keyof typeof KNOB_EQ_PRESET_BY_ID;

export const KNOB_EQ_PRESETS: readonly IKnobEqPreset[] =
  Object.values(KNOB_EQ_PRESET_BY_ID);

/** The stage set to a profile; its own bands, never the table's. */
export const knobEqSettingsOf = (
  preset: IKnobEqPreset,
  enabled: boolean,
): IKnobEqSettings => ({
  ...KNOB_EQ_DEFAULTS,
  ...preset.settings,
  bass: { ...preset.settings.bass },
  mid: { ...preset.settings.mid },
  treble: { ...preset.settings.treble },
  enabled,
  presetId: preset.id,
  // A profile is a sound. Isolate is a way of listening to one.
  isolate: false,
});
