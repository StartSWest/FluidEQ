/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TranslationKey } from 'common/i18n/en';
import type { TSkinPage } from '../../common/skinPhotos';

/** Each filter of a DSP skin's photos, by the name its own page goes by. */
const SKIN_PAGE_NAME: Record<TSkinPage, TranslationKey> = {
  eq: 'dsp.eq.title',
  'knob-eq': 'dsp.knobEq.title',
  room: 'dsp.room.title',
  dynamics: 'dsp.dynamics.title',
  normalizer: 'dsp.normalizer.title',
  headset: 'gaming.stage.headset',
  curve: 'dsp.curve.title',
  denoise: 'dsp.denoise.title',
  'de-esser': 'dsp.deEsser.title',
  dialogue: 'dsp.dialogue.title',
  exciter: 'dsp.exciter.title',
  'bass-forge': 'dsp.bassForge.title',
  'bass-punch': 'dsp.bassPunch.title',
  dimension: 'dsp.dimension.title',
  maximizer: 'dsp.maximizer.title',
  master: 'dsp.master.title',
  crossfade: 'dsp.crossfade.title',
  footsteps: 'gaming.stage.footsteps',
  'mic-low-cut': 'mic.stage.lowCut',
  'mic-cleaner': 'mic.stage.cleaner',
  'mic-gate': 'mic.stage.gate',
  'mic-level': 'mic.stage.level',
  'mic-reverb': 'mic.stage.reverb',
};

export default SKIN_PAGE_NAME;
