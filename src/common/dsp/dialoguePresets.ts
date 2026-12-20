/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { DIALOGUE_DEFAULTS, IDialogueSettings } from './dialogueStage';

export const DIALOGUE_PRESET_GROUPS = ['scene'] as const;

export type TDialoguePresetGroup = (typeof DIALOGUE_PRESET_GROUPS)[number];

/**
 * A profile owns how the stage sounds, never whether it runs, never Isolate
 * (a way of listening), and never the voice model: that costs processor
 * time, so it is the listener's switch alone and every pick leaves it off.
 */
export type IDialoguePresetSettings = Pick<
  IDialogueSettings,
  'clarity' | 'guard'
>;

export interface IDialoguePreset {
  id: string;
  labelKey: string;
  group: TDialoguePresetGroup;
  settings: IDialoguePresetSettings;
}

/**
 * Measured on a film's own music and effects (Tears of Steel's
 * dialogue-free track, CC BY) under a real voice laid over them, as a dub is
 * made: Movie, with the voice at the dub's usual level 6 dB under the
 * original's, kept the film's loudest moments 6.6 dB over the voice where
 * they stood 12.3 dB over it, and raised the voice's audibility (ESII) from
 * 0.44 to 0.47, 0.15 to 0.17 under the loudest fifth. The others are that
 * profile moved along its two dials for what each is reached for.
 */
export const DIALOGUE_PRESET_BY_ID = {
  movie: {
    id: 'movie',
    labelKey: 'dsp.dialoguePreset.movie',
    group: 'scene',
    settings: { clarity: 0.6, guard: 0.8 },
  },
  // A dub's voices sit lower in its mix than the original's did: the rest
  // steps back as far as it goes and the blasts are held closer.
  dubbed: {
    id: 'dubbed',
    labelKey: 'dsp.dialoguePreset.dubbed',
    group: 'scene',
    settings: { clarity: 1, guard: 0.9 },
  },
  // Late at night: nothing stands over the voice at all.
  night: {
    id: 'night',
    labelKey: 'dsp.dialoguePreset.night',
    group: 'scene',
    settings: { clarity: 0.8, guard: 1 },
  },
  // Series and talk: a voice that is already forward, kept so, with the
  // score left almost where it was mixed.
  gentle: {
    id: 'gentle',
    labelKey: 'dsp.dialoguePreset.gentle',
    group: 'scene',
    settings: { clarity: 0.3, guard: 0.5 },
  },
} as const satisfies Record<string, IDialoguePreset>;

export type TDialoguePresetId = keyof typeof DIALOGUE_PRESET_BY_ID;

export const DIALOGUE_PRESETS: readonly IDialoguePreset[] = Object.values(
  DIALOGUE_PRESET_BY_ID,
);

/** The stage set to a profile; the voice model and Isolate off. */
export const dialogueSettingsOf = (
  preset: IDialoguePreset,
  enabled: boolean,
): IDialogueSettings => ({
  ...DIALOGUE_DEFAULTS,
  ...preset.settings,
  enabled,
  presetId: preset.id,
  isolate: false,
  ai: false,
});

/** A profile by id, on or off, for a chain to switch on. */
export const dialoguePresetSettings = (
  id: TDialoguePresetId,
  enabled: boolean,
): IDialogueSettings => dialogueSettingsOf(DIALOGUE_PRESET_BY_ID[id], enabled);
