/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TranslationKey } from '../../common/i18n/en';
import { SOUND_CHAT_KEY } from '../../common/soundChat/soundChat';
import { OWN_AI_OUTPUT_KEY } from '../../common/soundChat/soundChatKeys';
import type { ISoundTuningTab } from './soundChatStore';

/**
 * A tuning as the member knows it, by its chat key: the record its tab was
 * opened for, the general one, or their own AI, which waits its turn for the
 * output too. Main names it for its AI only; what the window shows is said
 * in the member's language, here.
 */
const soundTuningName = (
  key: string,
  tabs: readonly ISoundTuningTab[],
  t: (key: TranslationKey) => string,
): string => {
  if (key === OWN_AI_OUTPUT_KEY) {
    return t('soundChat.own.title');
  }
  if (key === SOUND_CHAT_KEY) {
    return t('soundChat.tabs.general');
  }
  return (
    tabs.find((tab) => tab.key === key)?.pin?.name ??
    t('soundChat.tabs.another')
  );
};

export default soundTuningName;
