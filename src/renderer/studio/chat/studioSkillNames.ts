/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TranslationKey } from 'common/i18n';
import type { TStudioSkillPick } from 'common/studioSkillPicks';

/** What each skill a member can pick is called (`studioSkillPicks.ts`). */
const STUDIO_SKILL_NAMES: Record<TStudioSkillPick, TranslationKey> = {
  columns: 'studioChat.skill.columns',
  waves: 'studioChat.skill.waves',
  leds: 'studioChat.skill.leds',
  needles: 'studioChat.skill.needles',
  scope: 'studioChat.skill.scope',
  glass: 'studioChat.skill.glass',
  metal: 'studioChat.skill.metal',
  glow: 'studioChat.skill.glow',
  beat: 'studioChat.skill.beat',
  peaks: 'studioChat.skill.peaks',
  colours: 'studioChat.skill.colours',
  grid: 'studioChat.skill.grid',
  lighter: 'studioChat.skill.lighter',
};

export default STUDIO_SKILL_NAMES;
