/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IDspSettings } from '../../common/dsp/chain';
import type { TGameSoundPart } from '../../common/gameSoundParts';
import type { TranslationKey } from '../../common/i18n/en';
import { dspStageIsOn } from '../dsp/dspStageSwitch';
import {
  DSP_LEVEL_SECTIONS,
  DSP_OUTPUT_SECTIONS,
  DSP_SECTIONS,
  isRackStage,
  TDspSection,
  TRackStage,
} from '../dsp/sections';

/**
 * Every part of a game's sound, as the Gaming Lab's rail lists them: the
 * Game filter first, because it is what a game's sound is for; then the
 * rest grouped exactly as the DSP page groups its own (Ivan, 2026-12-02,
 * "One Curve filter"): the Normalizer alone, the filters in the same order —
 * the Curve just before the Equaliser — and the Master alone. A part's id is
 * the one "tuned" is measured by (`gameSoundParts.ts`).
 *
 * The EQ part is no longer listed: a game has one curve, and the bands it
 * had of its own are moved into it as it loads (`gameCurveFold.ts`). Its id
 * stays a part, because the EQ page still edits the bands of whatever sound
 * is on, a game's copy included, and "tuned" says so.
 */
export type TGamingStage = TGameSoundPart;

export type TGamingStageGroup = 'game' | 'level' | 'filters' | 'output';

export interface IGamingStageDef {
  id: TGamingStage;
  group: TGamingStageGroup;
  labelKey: TranslationKey;
}

/** The DSP page's sections a game's sound has: all but the crossfade. */
const sectionsOf = (
  sections: readonly { id: TDspSection; labelKey: TranslationKey }[],
  group: TGamingStageGroup,
): IGamingStageDef[] =>
  sections
    .filter((section) => section.id !== 'crossfade')
    .map((section) => ({
      id: section.id as TGamingStage,
      group,
      labelKey: section.labelKey,
    }));

/**
 * The headphone correction, first of the filters a game's sound lists:
 * which correction plays under this game's curve, if any (Ivan, 2026-12-13:
 * "add a new headset correction filter"). It had gone with the Lab's Sound
 * group on 12-03, leaving no place in the Lab to choose it.
 */
const HEADSET_STAGE: IGamingStageDef = {
  id: 'headset',
  group: 'filters',
  labelKey: 'gaming.stage.headset',
};

export const GAMING_STAGES: readonly IGamingStageDef[] = [
  { id: 'footsteps', group: 'game', labelKey: 'gaming.stage.footsteps' },
  ...sectionsOf(DSP_LEVEL_SECTIONS, 'level'),
  HEADSET_STAGE,
  ...sectionsOf(DSP_SECTIONS, 'filters'),
  ...sectionsOf(DSP_OUTPUT_SECTIONS, 'output'),
];

export const GAMING_GROUPS: readonly TGamingStageGroup[] = [
  'game',
  'level',
  'filters',
  'output',
];

/** A part's name on screen, for the rail and the "Tuned: …" line alike. */
export const gamingStageLabelKey = (part: TGamingStage): TranslationKey =>
  GAMING_STAGES.find((stage) => stage.id === part)?.labelKey ??
  'gaming.stage.mainEq';

export const GAMING_GROUP_KEYS: Record<TGamingStageGroup, TranslationKey> = {
  game: 'gaming.rail.game',
  level: 'dsp.rail.levelGroup',
  filters: 'dsp.rail.filtersGroup',
  output: 'dsp.rail.outputGroup',
};

/**
 * The stage of the rack a part is, for a part whose switch is the rack's:
 * the Game filter and the rack's stages. The Curve's switch is its layer's
 * (`useCurveSwitch`), the headphone correction's its layer's too
 * (`useHeadsetSwitch`), and the EQ part has none.
 */
export const gamingStageSection = (
  part: TGamingStage,
): TRackStage | undefined =>
  part === 'mainEq' || part === 'headset' || !isRackStage(part)
    ? undefined
    : part;

/**
 * Whether a part is doing anything in the sound playing now: the rail's
 * lamp, read as the DSP page reads its own.
 */
export const gamingStageIsOn = (
  part: TGamingStage,
  rack: IDspSettings,
  sound: { hasBands: boolean; isCurveOn: boolean; isHeadsetOn: boolean },
): boolean => {
  switch (part) {
    case 'mainEq':
      return sound.hasBands;
    case 'curve':
      return sound.isCurveOn;
    case 'headset':
      return sound.isHeadsetOn;
    default:
      return dspStageIsOn(part, rack);
  }
};
