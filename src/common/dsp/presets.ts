/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  DSP_DEFAULTS,
  IDspSettings,
  IEqSettings,
  IRoomSettings,
  clampDspSettings,
} from './chain';
import { bassForgePresetSettings } from './bassForgePresets';
import { bassPunchPresetSettings } from './bassPunchPresets';
import { deEsserPresetSettings } from './deEsserPresets';
import { denoisePresetSettings } from './denoisePresets';
import { dimensionPresetSettings } from './dimensionPresets';
import { dynamicsPresetSettings } from './dynamicsPresets';
import { EQ_PRESETS, eqSettingsForPreset } from './eqPresets';
import { exciterPresetSettings } from './exciterPresets';
import { footstepsPresetSettings } from './footstepsPresets';
import { dialoguePresetSettings } from './dialoguePresets';
import { IGenreRack, TGenreStage, inGenreChain } from './genreRack';
import { GENRE_RACKS, genreChainId, genreLabelKey } from './genres';
import { maximizerPresetSettings } from './maximizerPresets';
import {
  DSP_PRESET_GROUPS,
  DSP_PRESET_RECIPES,
  IDspPresetRecipe,
  TDspPresetGroup,
} from './presetRecipes';
import { presetCurve, presetSupport, withoutDeEssBands } from './presetCurve';
import { roomPresetSettings } from './roomPresets';
import { withRoomTone } from './roomTone';
import {
  BASS_FORGE_CATALOGUE,
  BASS_PUNCH_CATALOGUE,
  DE_ESSER_CATALOGUE,
  DIMENSION_CATALOGUE,
  EXCITER_CATALOGUE,
  IStageCatalogue,
  MAXIMIZER_CATALOGUE,
} from './stageCatalogues';
import { VOICING_PROFILES } from '../voicing';
import { FilterTypeEnum } from '../constants';
import orderRelatedStyles from './presetOrder';

export { DSP_PRESET_GROUPS } from './presetRecipes';
export type { TDspPresetGroup } from './presetRecipes';

export interface IDspPreset {
  id: string;
  labelKey: string;
  group: TDspPresetGroup;
  /**
   * The rack. Its EQ holds only what supports the other stages, never the
   * preset's tone: see `curve` and `presetCurve.ts`.
   */
  settings: IDspSettings;
  /**
   * The preset's tone, played as the Preset layer of the main EQ on either
   * engine — or undefined for a preset that leaves the tone alone.
   */
  curve: IEqSettings | undefined;
  /**
   * Set on a copy of another chain with the Room switched on: what follows
   * that chain's name in the copy's. The Room's own title ("Gaming · Room")
   * or, for a chain's second copy, the room it stands in ("Gaming ·
   * Competitive") — never a label of its own, so the copies read as that
   * chain's in every language.
   */
  copyLabelKey: string | undefined;
}

/** Fail at startup rather than silently ship a recipe with a misspelled EQ. */
const eqProfile = (id: string) => {
  const preset = EQ_PRESETS.find((candidate) => candidate.id === id);
  if (!preset) {
    throw new Error(`DSP preset references unknown EQ profile: ${id}`);
  }
  return eqSettingsForPreset({ ...DSP_DEFAULTS.eq, enabled: true }, preset);
};

/**
 * A whole-rack pick owns every stage, including the bypassed ones.
 *
 * Starting from the defaults prevents a profile from inheriting one processor
 * from the previous profile and sounding different on its second use.
 */
const voicingEq = (id: string) => {
  const profile = VOICING_PROFILES.find((one) => one.id === id);
  if (!profile) {
    throw new Error(`DSP preset references unknown voicing ${id}`);
  }
  return {
    ...DSP_DEFAULTS.eq,
    enabled: true,
    presetId: '',
    bands: profile.filters.map((filter) => ({
      enabled: true,
      type: filter.type,
      frequency: filter.frequency,
      gainDb: filter.gain,
      quality: filter.quality,
      dynamic: false,
      thresholdDb: -24,
    })),
  };
};

const recipeEq = (recipe: IDspPresetRecipe): IEqSettings => {
  if (recipe.voicing) {
    return voicingEq(recipe.voicing);
  }
  return recipe.eq ? eqProfile(recipe.eq) : DSP_DEFAULTS.eq;
};

/**
 * What of a recipe's EQ stays in its rack, with its de-essing handed to the
 * De-esser where the chain switches that stage on.
 */
const recipeSupport = (recipe: IDspPresetRecipe): IEqSettings => {
  const support = presetSupport(
    recipe.deEsser ? withoutDeEssBands(recipeEq(recipe)) : recipeEq(recipe),
  );
  if (recipe.group !== 'gaming' || recipe.id === 'game-night') {
    return support;
  }
  // Factory gameplay starts with the game's image and a steady bed. Dynamic
  // bass guards also ride music, and bass mono changes the original stereo.
  // This is a factory recipe policy; saved racks and manual EQ picks keep
  // every deliberate band and stereo setting.
  const bands = support.bands.map((band) =>
    band.dynamic
      ? {
          ...band,
          enabled: false,
          dynamic: false,
          gainDb: 0,
          type: FilterTypeEnum.PK,
        }
      : band,
  );
  return {
    ...support,
    enabled: support.subsonicHz > 0,
    monoBelowHz: 0,
    fuzzAmount: 0,
    bands,
    sourceBands: bands.map((band) => ({ ...band })),
  };
};

const materialize = (recipe: IDspPresetRecipe): IDspSettings =>
  clampDspSettings({
    ...DSP_DEFAULTS,
    enabled: true,
    presetId: recipe.id,
    denoise: recipe.denoise
      ? denoisePresetSettings(recipe.denoise, true)
      : DSP_DEFAULTS.denoise,
    // Only the EQ's support stays in the rack; its tone is the preset's
    // curve (`presetCurve.ts`). A Room copy adds what keeps its chain's tone
    // through the Room, which belongs in front of the Room: see `roomTone.ts`.
    eq: recipe.room
      ? withRoomTone(recipeSupport(recipe), recipe.room)
      : recipeSupport(recipe),
    deEsser: recipe.deEsser
      ? deEsserPresetSettings(recipe.deEsser, true)
      : DSP_DEFAULTS.deEsser,
    // A Room copy is chosen by somebody on headphones: the Game filter may
    // then switch the Room on for a game with no 3D sound of its own.
    dialogue: recipe.dialogue
      ? dialoguePresetSettings(recipe.dialogue, true)
      : DSP_DEFAULTS.dialogue,
    footsteps: recipe.footsteps
      ? footstepsPresetSettings(recipe.footsteps, true, {
          useRoom: recipe.room !== undefined,
        })
      : DSP_DEFAULTS.footsteps,
    exciter: recipe.exciter
      ? exciterPresetSettings(recipe.exciter, true)
      : DSP_DEFAULTS.exciter,
    bassForge: recipe.bassForge
      ? bassForgePresetSettings(recipe.bassForge, true)
      : DSP_DEFAULTS.bassForge,
    bassPunch: recipe.bassPunch
      ? bassPunchPresetSettings(recipe.bassPunch, true)
      : DSP_DEFAULTS.bassPunch,
    dimension: recipe.dimension
      ? dimensionPresetSettings(recipe.dimension, true)
      : DSP_DEFAULTS.dimension,
    // Every chain's Maximizer is a named profile, so no preset opens that
    // stage's picker on Custom (`maximizerPresets.ts`).
    maximizer: recipe.maximizer
      ? maximizerPresetSettings(recipe.maximizer, true)
      : DSP_DEFAULTS.maximizer,
    dynamics: recipe.dynamics
      ? dynamicsPresetSettings(recipe.dynamics, true)
      : DSP_DEFAULTS.dynamics,
    room: recipe.room
      ? { ...roomPresetSettings(DSP_DEFAULTS.room, recipe.room), enabled: true }
      : DSP_DEFAULTS.room,
    gameMode: recipe.gameMode === true,
  });

/**
 * The Room as a chain leaves it: the chain's own switch, and the room it
 * stands in where it has one.
 *
 * The Room is a stage of the rack like any other, so a chain that does not
 * use it switches it off — it used to be carried over from whatever was on
 * before, the one stage a chain did not own, so "Rock" sounded one way after
 * "Gaming" and another after "Reference". And a chain that does use it sets
 * ALL of it, as it sets every other stage: the room, every speaker, bass
 * management and its crossover, the front stage or the filled room and its
 * amount. Kept for a moment, "fill the room" left on from before made
 * "Gaming · Room" one sound on Monday and another on Tuesday.
 *
 * One thing is nobody's to set but the listener's, and no chain touches it:
 * the head, which is their own anatomy — Fit is a listening test, and a chain
 * made on somebody else's head cannot know it. And a chain without the Room
 * only switches it off: the room that was shaped stays as it was for the next
 * time it is switched on.
 */
export const chainRoom = (
  current: IRoomSettings | undefined,
  chain: IRoomSettings,
): IRoomSettings => {
  const listener = current ?? chain;
  if (!chain.enabled) {
    return { ...listener, enabled: false };
  }
  return {
    ...chain,
    angles: [...chain.angles],
    levels: [...chain.levels],
    distances: [...chain.distances],
    mutes: [...chain.mutes],
    head: listener.head,
    compareOriginal: listener.compareOriginal,
    sourceAlreadySpatial: listener.sourceAlreadySpatial,
    enabled: true,
  };
};

/**
 * A stage of a genre's chain: the genre's own profile when its row switches
 * the stage on, and the stage's defaults — off — when it does not.
 *
 * Looked up in the stage's catalogue rather than built from the row, so the
 * chain holds exactly what the stage's picker applies for the same name.
 */
const genreStage = <S>(
  rack: IGenreRack,
  stage: TGenreStage,
  stageCatalogue: IStageCatalogue<{ id: string }, S>,
  off: S,
): S =>
  inGenreChain(rack, stage)
    ? (stageCatalogue.settings(rack.id, true) ?? off)
    : off;

/**
 * A genre's chain: its curve, played in the main EQ, and every stage its row
 * sets, each at the genre's own profile.
 *
 * The creative stages receive the original signal level. The Maximizer
 * supplies the rack's fixed gain and catches peaks after the curve.
 */
const materializeGenre = (rack: IGenreRack): IDspSettings =>
  clampDspSettings({
    ...DSP_DEFAULTS,
    enabled: true,
    presetId: genreChainId(rack),
    eq: presetSupport(eqProfile(rack.id)),
    deEsser: genreStage(
      rack,
      'deEsser',
      DE_ESSER_CATALOGUE,
      DSP_DEFAULTS.deEsser,
    ),
    exciter: genreStage(
      rack,
      'exciter',
      EXCITER_CATALOGUE,
      DSP_DEFAULTS.exciter,
    ),
    bassForge: genreStage(
      rack,
      'bassForge',
      BASS_FORGE_CATALOGUE,
      DSP_DEFAULTS.bassForge,
    ),
    bassPunch: genreStage(
      rack,
      'bassPunch',
      BASS_PUNCH_CATALOGUE,
      DSP_DEFAULTS.bassPunch,
    ),
    dimension: genreStage(
      rack,
      'dimension',
      DIMENSION_CATALOGUE,
      DSP_DEFAULTS.dimension,
    ),
    maximizer: genreStage(
      rack,
      'maximizer',
      MAXIMIZER_CATALOGUE,
      DSP_DEFAULTS.maximizer,
    ),
  });

const recipeEntries: readonly IDspPreset[] = DSP_PRESET_RECIPES.map(
  (recipe) => ({
    id: recipe.id,
    labelKey: recipe.labelKey,
    group: recipe.group,
    settings: materialize(recipe),
    curve: presetCurve(recipeEq(recipe)),
    copyLabelKey:
      recipe.room === undefined
        ? undefined
        : (recipe.copyLabelKey ?? 'dsp.room.title'),
  }),
);

// Every EQ genre is also a complete chain, and every one of them is a row of
// the genre racks: a curve with no rack would ship as a chain that borrowed
// nothing and did nothing but tone, which is what these rows replaced.
const genreEntries: readonly IDspPreset[] = GENRE_RACKS.map((rack) => ({
  id: genreChainId(rack),
  labelKey: genreLabelKey(rack),
  group: 'genre',
  settings: materializeGenre(rack),
  curve: presetCurve(eqProfile(rack.id)),
  copyLabelKey: undefined,
}));

/** Complete chains in the order the picker shows them. */
export const DSP_PRESETS: readonly IDspPreset[] = orderRelatedStyles(
  DSP_PRESET_GROUPS.flatMap((group) =>
    [...recipeEntries, ...genreEntries].filter(
      (entry) => entry.group === group,
    ),
  ),
);

export const isDspPresetId = (id: string): boolean =>
  DSP_PRESETS.some((preset) => preset.id === id);

/** The tone a preset plays in the main EQ, or undefined for none. */
export const dspPresetCurve = (id: string): IEqSettings | undefined =>
  DSP_PRESETS.find((candidate) => candidate.id === id)?.curve;

/** A fresh, fully clamped rack for a picker selection. */
export const dspPresetSettings = (
  id: string,
  current?: IDspSettings,
): IDspSettings | undefined => {
  const preset = DSP_PRESETS.find((candidate) => candidate.id === id);
  if (!preset) {
    return undefined;
  }
  return clampDspSettings({
    ...preset.settings,
    // Selecting a sound restores its Game mode preference. The independent
    // switch can then override it without changing the selected sound.
    gameMode: preset.settings.gameMode,
    // Crossfade is playback behaviour, not a colour in the DSP rack. A chain
    // choice must never silently start, stop or reshape the next transition.
    crossfade: current?.crossfade ?? preset.settings.crossfade,
    // The Normalizer is the listener's too, beside the presets rather than
    // in them (Ivan, 2026-11-15: "es independiente"): every factory chain
    // has it off, and a pick neither switches it on nor takes away the
    // level somebody set.
    normalizer: current?.normalizer ?? preset.settings.normalizer,
    // The Master likewise, at the other end of the rack (Ivan, 2026-11-26:
    // "users can have it enabled for all presets"): no factory chain uses it,
    // so a pick that rebuilt it from the defaults switched off the final
    // level and ceiling the listener had set.
    master: current?.master ?? preset.settings.master,
    // And the surround switch is the machine, not the sound: it says which
    // channels of THIS output the rack runs on. Every recipe is built from
    // the defaults, so without this a listener who had chosen the front pair
    // had all six channels back the moment they auditioned a preset — with
    // nothing on the page saying so.
    surround: current?.surround ?? preset.settings.surround,
    // The EQ's Treble choice is the listener's for the same reason: how every
    // band plays near the top, as the main EQ's Treble row is, and no
    // chain's to take away (`eqSettingsForPreset`).
    eq: {
      ...preset.settings.eq,
      treble: current?.eq.treble ?? preset.settings.eq.treble,
    },
    // The Exciter's oversampling is the chain's like the rest of it: off in
    // every factory chain, so a pick never leaves processor time spent that
    // the listener did not choose (Ivan, 2026-10-17).
    // The Room's switch and shape are the chain's, the head and the rest of
    // the listener's own are not: see `chainRoom`. (For a day the whole Room
    // was carried over instead, after presets built from the defaults were
    // found switching it off unasked. Ivan's call, 2026-09-18: it is a stage
    // of the rack, a chain that does not use it switches it off, and the
    // chains that do are offered as copies — "Gaming · Room".)
    room: chainRoom(current?.room, preset.settings.room),
    // The Game filter's Room for games follows the chain where the chain is
    // a Room copy (somebody on headphones chose it), and stays as it was
    // otherwise: it is about the listener's headphones, not the chain.
    footsteps: {
      ...preset.settings.footsteps,
      useRoom: preset.settings.room.enabled
        ? true
        : (current?.footsteps.useRoom ?? false),
    },
  });
};
