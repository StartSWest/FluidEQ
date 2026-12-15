/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The parts of FluidEQ somebody can switch off (a GitHub request, 2026-12-14:
 * "turn them off completely so i'm not using system resources on them and
 * having them get in the way in the ui", with three presets: everything,
 * audio processing only, headphone EQ only).
 *
 * Each is one of the title bar's places, by the same name, so a switch and
 * its tab can never disagree about what they are. The equaliser and the
 * audio engine are not here: they are what FluidEQ is, and never go off.
 * Nor is the Plus tab, the Store (Ivan, 2026-12-15: "the store is
 * mandatory"): it is always on, and a choice stored by the build that could
 * switch it off reads as on (`readFeaturesOff` keeps only these names).
 *
 * OFF MEANS IT COSTS NOTHING: no tab, no page, no helper, no listener, no
 * capture, no network. What each one stops is said where it is stopped.
 */

/** In the order the switches stand: sound, then media, then sharing. */
export const FEATURES = [
  'dsp',
  'mic',
  'games',
  'library',
  'karaoke',
  'video',
  'share',
] as const;

export type TFeature = (typeof FEATURES)[number];

/** What each part belongs to, for the rules between its switches. */
export const FEATURE_GROUPS: Record<TFeature, 'sound' | 'media' | 'shared'> = {
  dsp: 'sound',
  mic: 'sound',
  games: 'sound',
  library: 'media',
  karaoke: 'media',
  video: 'media',
  share: 'shared',
};

/** Which parts are switched off. Every part not named is on. */
export type TFeaturesOff = readonly TFeature[];

export const isFeature = (value: unknown): value is TFeature =>
  typeof value === 'string' && (FEATURES as readonly string[]).includes(value);

/**
 * The parts a stored or sent value switches off, in `FEATURES`' order and
 * each once. Anything unreadable switches nothing off: a part that should be
 * off coming back on is a nuisance, one that should be on going silently
 * missing reads as the app having lost it.
 */
export const readFeaturesOff = (value: unknown): TFeaturesOff => {
  if (!Array.isArray(value)) {
    return [];
  }
  return FEATURES.filter((feature) => value.includes(feature));
};

/**
 * From the most to the least: everything; the sound with the music player
 * (Ivan, 2026-12-15: "everything audio processing, player etc"); the
 * sound alone; the equaliser alone.
 */
export const FEATURE_PRESETS = [
  'everything',
  'player',
  'audio',
  'headphone',
] as const;

export type TFeaturePreset = (typeof FEATURE_PRESETS)[number];

/** What each preset switches off. */
export const PRESET_FEATURES_OFF: Record<TFeaturePreset, TFeaturesOff> = {
  everything: [],
  // Every sound part and the music player, with Karaoke as part of it:
  // only Online Media and Share Audio go.
  player: ['video', 'share'],
  // Everything that shapes the sound stays; the players and Share Audio go.
  audio: ['library', 'karaoke', 'video', 'share'],
  // The equaliser alone, with its headphone corrections, which live on the
  // EQ's own Headphone corrections page.
  headphone: ['dsp', 'mic', 'games', 'library', 'karaoke', 'video', 'share'],
};

/** The preset these switches are, or undefined for a choice of one's own. */
export const presetOfFeatures = (
  off: TFeaturesOff,
): TFeaturePreset | undefined =>
  FEATURE_PRESETS.find((preset) => {
    const wanted = PRESET_FEATURES_OFF[preset];
    return (
      wanted.length === off.length &&
      wanted.every((feature) => off.includes(feature))
    );
  });

/** The same switches with one part turned on or off. */
export const withFeature = (
  off: TFeaturesOff,
  feature: TFeature,
  isOn: boolean,
): TFeaturesOff =>
  FEATURES.filter((one) => (one === feature ? !isOn : off.includes(one)));

export const sameFeaturesOff = (a: TFeaturesOff, b: TFeaturesOff): boolean =>
  a.length === b.length && a.every((feature) => b.includes(feature));

/** The file in the app's data folder main reads at launch. */
export const FEATURES_FILE = 'features.json';

/** The window's copy, read before its first frame so no tab comes and goes. */
export const FEATURES_OFF_KEY = 'fluideq.featuresOff';

export const FEATURES_GET_CHANNEL = 'features-get';
export const FEATURES_SET_CHANNEL = 'features-set';
