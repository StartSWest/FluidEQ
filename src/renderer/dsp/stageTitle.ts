/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TranslationKey } from '../../common/i18n/en';
import type { TDspPresetScope } from './presetScope';

/**
 * The stages the Mic borrows from the rack and calls by another name, a
 * voice's: its rail's (`MicStageRail.tsx`).
 */
const MIC_TITLES: Partial<Record<TranslationKey, TranslationKey>> = {
  'dsp.eq.title': 'mic.stage.eq',
  'dsp.dynamics.title': 'mic.stage.compressor',
  'dsp.maximizer.title': 'mic.stage.limiter',
};

/**
 * What a stage's head says where its card stands: the name that was pressed on
 * the rail beside it. Compressor opened a page headed Dynamics (2026-12-24).
 */
const stageTitle = (
  own: TranslationKey,
  scope: TDspPresetScope,
): TranslationKey => (scope === 'mic' ? MIC_TITLES[own] : undefined) ?? own;

export default stageTitle;
