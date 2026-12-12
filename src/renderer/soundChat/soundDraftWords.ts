/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Translate } from '../../common/i18n';
import type { TranslationKey } from '../../common/i18n/en';
import type {
  ISoundDraftWords,
  TSoundFilter,
} from '../../common/soundChat/soundDraft';

/**
 * The words a draft card's rows are said in, in the member's language: the
 * same for a draft the assistant asked for and one Smart EQ made.
 */

const FILTER_TITLES: Record<TSoundFilter, TranslationKey> = {
  denoise: 'dsp.denoise.title',
  deEsser: 'dsp.deEsser.title',
  exciter: 'dsp.exciter.title',
  bassForge: 'dsp.bassForge.title',
  eq: 'dsp.eq.title',
  knobEq: 'dsp.knobEq.title',
  bassPunch: 'dsp.bassPunch.title',
  dimension: 'dsp.dimension.title',
  dynamics: 'dsp.dynamics.title',
  maximizer: 'dsp.maximizer.title',
  master: 'dsp.master.title',
};

const BAND_TYPES = {
  peak: 'soundChat.row.type.peak',
  low_shelf: 'soundChat.row.type.low_shelf',
  high_shelf: 'soundChat.row.type.high_shelf',
} as const;

const soundDraftWords = (t: Translate): ISoundDraftWords => ({
  on: t('soundChat.row.on'),
  off: t('soundChat.row.off'),
  none: t('soundChat.row.none'),
  band: (index) => t('soundChat.row.band', { index: String(index) }),
  bandType: (type) => t(BAND_TYPES[type]),
  filter: (filter) => t(FILTER_TITLES[filter]),
});

export default soundDraftWords;
