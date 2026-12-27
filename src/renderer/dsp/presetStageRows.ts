/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IDspSettings } from '../../common/dsp/chain';
import { DENOISE_PRESETS } from '../../common/dsp/denoisePresets';
import type { TGenreStage } from '../../common/dsp/genreRack';
import { MASTER_PRESETS } from '../../common/dsp/masterPresets';
import { roomPresetOf } from '../../common/dsp/roomPresets';
import {
  BASS_FORGE_CATALOGUE,
  BASS_PUNCH_CATALOGUE,
  DE_ESSER_CATALOGUE,
  DIALOGUE_CATALOGUE,
  DIMENSION_CATALOGUE,
  DYNAMICS_CATALOGUE,
  EXCITER_CATALOGUE,
  KNOB_EQ_CATALOGUE,
  MAXIMIZER_CATALOGUE,
} from '../../common/dsp/stageCatalogues';
import type { Translate } from '../../common/i18n';
import type { TranslationKey } from '../../common/i18n/en';
import { dspPresetStagesOn, type IDspCatalogEntry } from './dspPresetCatalog';
import { genreNoteKey, genreNotesFor } from './genreNotesModel';
import type { TPresetRunStage } from './sections';
import {
  bassForgeFigures,
  bassPunchFigures,
  deEsserFigures,
  denoiseFigures,
  dialogueFigures,
  dimensionFigures,
  dynamicsFigures,
  exciterFigures,
  knobEqFigures,
  masterFigures,
  maximizerFigures,
} from './stageFigures';

/** One stage a preset runs, as its notes on the Preset tab list it. */
export interface IPresetStageRow {
  key: string;
  /** The stage's name, as the DSP page's rail gives it. */
  title: string;
  /**
   * The stage's own profile the preset set it from, by the name its picker
   * gives it, when that says something the preset's own name does not.
   */
  profile?: string;
  /** Its figures, as its picker prints them under a profile. */
  figures?: string;
  /** For a genre: what its notes say this stage does there. */
  line?: string;
}

type TProfiles = readonly { id: string; labelKey: string; group: string }[];

/**
 * The name of the profile `id` names in a stage's list, if it is one of the
 * stage's own. A genre's profiles are named for the genre and set each
 * stage the genre runs: on a copy of Pop, "Pop" before every stage's
 * figures said one thing five times, and the figures say what it does.
 */
const profileName = (
  profiles: TProfiles,
  id: string,
  t: Translate,
): string | undefined => {
  const profile = profiles.find((one) => one.id === id);
  return profile && profile.group !== 'genre'
    ? t(profile.labelKey as TranslationKey)
    : undefined;
};

/** The room a preset stands in, by the name the Room's picker gives it. */
const roomName = (settings: IDspSettings, t: Translate): string | undefined => {
  const room = roomPresetOf(settings.room.presetId);
  return room ? t(room.labelKey as TranslationKey) : undefined;
};

/**
 * What a preset's rack runs, stage by stage — the very stages
 * `dspPresetStages` names as chips (`dspPresetStagesOn`) — each with the figures its picker on the DSP page prints, the name
 * of the profile it was set from, and for a genre the line its notes give
 * that stage. Nothing here is written for the pane: every word is a stage's,
 * a picker's or a genre's own.
 *
 * A stage's profile is named only where it is one of the stage's own and
 * not the preset's own name: "Maximizer · Speakers" under Speakers says
 * nothing twice.
 */
export const presetStageRows = (
  preset: Pick<IDspCatalogEntry, 'id' | 'name' | 'settings' | 'curve'>,
  t: Translate,
): IPresetStageRow[] => {
  const { settings } = preset;
  const notes = genreNotesFor(preset.id);
  const genreLine = (stage: TGenreStage): string | undefined => {
    if (!notes || !notes.stagesOn.includes(stage)) {
      return undefined;
    }
    // The full notes say the Maximizer's line in one voice for every genre
    // (`GenreNotesDialog`): its gain is fixed at the source's own level.
    return stage === 'maximizer'
      ? t('genre.notes.fixedMaximizer')
      : t(genreNoteKey(notes.id, `stage.${stage}`));
  };
  const named = (name: string | undefined) =>
    name === undefined || name === preset.name ? undefined : name;

  const own = (profiles: TProfiles, id: string) =>
    named(profileName(profiles, id, t));

  // One for every stage a preset can run: a new stage does not compile until
  // it has its own here, even with nothing to say beyond its name.
  const words: Record<
    TPresetRunStage,
    () => Omit<IPresetStageRow, 'key' | 'title'>
  > = {
    normalizer: () => ({}),
    denoise: () => ({
      profile: own(DENOISE_PRESETS, settings.denoise.presetId),
      figures: denoiseFigures(settings.denoise, t),
    }),
    deEsser: () => ({
      profile: own(DE_ESSER_CATALOGUE.profiles, settings.deEsser.presetId),
      figures: deEsserFigures(settings.deEsser, t),
      line: genreLine('deEsser'),
    }),
    dialogue: () => ({
      profile: own(DIALOGUE_CATALOGUE.profiles, settings.dialogue.presetId),
      figures: dialogueFigures(settings.dialogue),
    }),
    exciter: () => ({
      profile: own(EXCITER_CATALOGUE.profiles, settings.exciter.presetId),
      figures: exciterFigures(settings.exciter, t),
      line: genreLine('exciter'),
    }),
    bassForge: () => ({
      profile: own(BASS_FORGE_CATALOGUE.profiles, settings.bassForge.presetId),
      figures: bassForgeFigures(settings.bassForge),
      line: genreLine('bassForge'),
    }),
    // Its curve is drawn above, so the row has nothing more to say of it.
    eq: () => ({}),
    knobEq: () => ({
      profile: own(KNOB_EQ_CATALOGUE.profiles, settings.knobEq.presetId),
      figures: knobEqFigures(settings.knobEq),
    }),
    footsteps: () => ({}),
    bassPunch: () => ({
      profile: own(BASS_PUNCH_CATALOGUE.profiles, settings.bassPunch.presetId),
      figures: bassPunchFigures(settings.bassPunch),
      line: genreLine('bassPunch'),
    }),
    dimension: () => ({
      profile: own(DIMENSION_CATALOGUE.profiles, settings.dimension.presetId),
      figures: dimensionFigures(settings.dimension),
      line: genreLine('dimension'),
    }),
    room: () => ({ profile: named(roomName(settings, t)) }),
    dynamics: () => ({
      profile: own(DYNAMICS_CATALOGUE.profiles, settings.dynamics.presetId),
      figures: dynamicsFigures(settings.dynamics),
    }),
    maximizer: () => ({
      profile: own(MAXIMIZER_CATALOGUE.profiles, settings.maximizer.presetId),
      figures: maximizerFigures(settings.maximizer),
      line: genreLine('maximizer'),
    }),
    master: () => ({
      profile: own(MASTER_PRESETS, settings.master.presetId),
      figures: masterFigures(settings.master),
    }),
  };
  return dspPresetStagesOn(preset).map(({ id, labelKey }) => ({
    key: id,
    title: t(labelKey),
    ...words[id](),
  }));
};
