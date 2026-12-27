/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { TranslationKey } from '../../common/i18n/en';

/**
 * Which processor the DSP page is showing.
 *
 * Owned here rather than by the rail because the rail and the icons both need
 * it, and having either import the other put a cycle between two modules that
 * only ever agreed on a four-word union.
 */
export type TDspSection =
  | 'normalizer'
  | 'denoise'
  | 'deEsser'
  | 'dialogue'
  | 'crossfade'
  | 'headset'
  | 'curve'
  | 'eq'
  | 'knobEq'
  | 'footsteps'
  | 'exciter'
  | 'bassForge'
  | 'bassPunch'
  | 'dimension'
  | 'room'
  | 'dynamics'
  | 'maximizer'
  | 'master';

/**
 * Every page but the Curve filter's: the stages the rack itself holds, each
 * with its settings and its switch in the rack. The Curve is the Preset
 * layer, a curve in the main EQ (`presetCurve.ts`): it has a page on the
 * rail, and its switch and strength are the layer's own.
 */
/**
 * The pages that are no stage of the rack: the Curve and the headphone
 * correction, each a layer of the main EQ with its own switch, playing with
 * the rack off and under Equalizer APO alike.
 */
export type TRackStage = Exclude<TDspSection, 'curve' | 'headset'>;

export const isRackStage = (section: TDspSection): section is TRackStage =>
  section !== 'curve' && section !== 'headset';

/**
 * The rack's visible workflow, with the output boundary fixed last.
 *
 * This list chooses pages; it does not schedule samples. The native chain owns
 * the approved processor topology independently, so moving a tab can never
 * change the sound by accident.
 */
export const DSP_SECTIONS: { id: TDspSection; labelKey: TranslationKey }[] = [
  // The Curve first, the sound's base before anything that shapes it (Ivan,
  // 2026-12-13: "why is the curve in that position, shall it not be the
  // first?"; it had stood just before the Equaliser since "One Curve
  // filter", 12-02). A layer of the main EQ, listed where it reads, not
  // where it plays: the main EQ runs after the rack on either engine
  // (`presetCurve.ts`), and the rack's TONE trailer limits through it.
  { id: 'curve', labelKey: 'dsp.curve.title' },
  // First of the rack's own under the Curve: Denoise fixes the source, and
  // the rack reads as repair-then-colour.
  { id: 'denoise', labelKey: 'dsp.denoise.title' },
  // Beside Denoise, where the audio runs (`chain_process_deesser` follows the
  // restoration): a harsh S is a fault of the recording, mended before any
  // stage adds colour that would be cut with it.
  { id: 'deEsser', labelKey: 'dsp.deEsser.title' },
  // After the De-esser, where the audio runs (`chain_process_dialogue`): a
  // film's voices held over its blasts on the film as it arrived, before any
  // stage makes or shapes a sound.
  { id: 'dialogue', labelKey: 'dsp.dialogue.title' },
  { id: 'exciter', labelKey: 'dsp.exciter.title' },
  // Beside the Exciter, and ahead of the EQ, because that is where the audio
  // runs: `chain_process_bass_forge` sits between the two so the EQ shapes
  // everything that will be heard rather than everything except what the
  // rack's two synthesis stages just made.
  { id: 'bassForge', labelKey: 'dsp.bassForge.title' },
  { id: 'eq', labelKey: 'dsp.eq.title' },
  // Right after the Equaliser, where the audio runs (`chain_process_knob_eq`):
  // the listener's other equaliser, played on knobs and by ear.
  { id: 'knobEq', labelKey: 'dsp.knobEq.title' },
  // The Game filter (`footsteps`) runs after the EQ and before Bass Punch
  // (`chain_process_footsteps`) but has no page here: it is tuned per game,
  // on the Gaming tab, inside each game's own sound (Ivan, 2026-11-02). Its
  // card is `DspStageCards` with section `footsteps`, rendered there.
  // After the EQ rather than beside Forge, because that is where the audio
  // runs: `chain_process_bass_punch` sits between the EQ and Dimension so the
  // envelope it shapes is the one the EQ has already voiced, not one the EQ
  // then re-times underneath it.
  { id: 'bassPunch', labelKey: 'dsp.bassPunch.title' },
  { id: 'dimension', labelKey: 'dsp.dimension.title' },
  // After Dimension in the list, before it in the audio: the room folds a
  // surround stream onto the front pair right after Bass Punch, and Dimension
  // then widens the binaural pair like any stereo mix. Listed here because
  // the page reads as "shape the stereo picture, then put it in a room".
  { id: 'room', labelKey: 'dsp.room.title' },
  // Just before the Maximizer, where the audio runs: what Dynamics lifts too
  // far, the ceiling still catches (`compander.h`).
  { id: 'dynamics', labelKey: 'dsp.dynamics.title' },
  { id: 'maximizer', labelKey: 'dsp.maximizer.title' },
];

/**
 * The source level, first in the audio and first on the rail, but in a group
 * of its own like the crossfade: no preset switches it or carries it, and
 * changing it keeps the preset's name (Ivan, 2026-11-15: "es una opción
 * separada de los presets"). Listed among the filters, its lamp read as one
 * more stage the chain owned.
 */
export const DSP_LEVEL_SECTIONS: {
  id: TDspSection;
  labelKey: TranslationKey;
}[] = [{ id: 'normalizer', labelKey: 'dsp.normalizer.title' }];

/**
 * The headphone correction, in a group of its own under the source level
 * and over the filters (Ivan, 2026-12-13: "headset correction should have
 * its own group below the source level", "not inside the filters group"):
 * it fits the headphones on, not the music, and no chain carries it.
 */
export const DSP_HEADSET_SECTIONS: {
  id: TDspSection;
  labelKey: TranslationKey;
}[] = [{ id: 'headset', labelKey: 'gaming.stage.headset' }];

/**
 * The output level, last in the audio and in a group of its own under the
 * filters, as the Normalizer's is over them: the Master is the listener's
 * final level and ceiling, so no preset switches it or carries it, and
 * changing it keeps the preset's name (Ivan, 2026-11-26: "separate the
 * Master from the preset and from the UI like the Normalizer, so users can
 * have it enabled for all presets").
 */
export const DSP_OUTPUT_SECTIONS: {
  id: TDspSection;
  labelKey: TranslationKey;
}[] = [{ id: 'master', labelKey: 'dsp.master.title' }];

/** Playback transitions are configured here, but are not DSP filter stages. */
export const DSP_PLAYBACK_SECTIONS: {
  id: TDspSection;
  labelKey: TranslationKey;
}[] = [{ id: 'crossfade', labelKey: 'dsp.crossfade.title' }];

/**
 * The stages a preset can run: all of the rack's but the playback
 * transition, which shapes no sound.
 */
export type TPresetRunStage = Exclude<TRackStage, 'crossfade'>;

const isPresetRunStage = (section: TDspSection): section is TPresetRunStage =>
  isRackStage(section) && section !== 'crossfade';

/**
 * Every stage a preset can run, under its own title, in the order the DSP
 * page's rail lists them: what names a preset's stages reads this and keeps
 * no list of its own. Two lists written by hand beside the rail had left out
 * Dialogue, the Knob EQ and Dynamics since each was added, so Movie never
 * said that it brings the voices forward.
 *
 * The Game filter is put in here, before Bass Punch where it runs, being the
 * one stage with no page on that rail.
 */
export const PRESET_RUN_STAGES: readonly {
  id: TPresetRunStage;
  labelKey: TranslationKey;
}[] = [
  ...DSP_LEVEL_SECTIONS,
  ...DSP_SECTIONS.flatMap((section) =>
    section.id === 'bassPunch'
      ? [{ id: 'footsteps', labelKey: 'dsp.footsteps.title' } as const, section]
      : [section],
  ),
  ...DSP_OUTPUT_SECTIONS,
].flatMap(({ id, labelKey }) =>
  isPresetRunStage(id) ? [{ id, labelKey }] : [],
);
