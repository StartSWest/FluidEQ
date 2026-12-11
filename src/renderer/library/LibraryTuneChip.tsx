/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSmartEq } from '../soundChat/smartEqStore';
import {
  closeSoundChat,
  openSoundChat,
  useSoundChat,
} from '../soundChat/soundChatStore';
import SoundTuneMark, {
  TUNE_WORK_WORDS,
  useTuneWork,
} from '../soundChat/SoundTuneMark';
import { useTranslation } from '../utils/I18nContext';

/**
 * Tune with AI's pane, or Smart EQ's, out and away again beside the songs:
 * the key after Up next's, as the pane stands after Up next. Shut here, the
 * pane had no way back but through the DSP page (Ivan, 2026-12-11: "I dont
 * have a way to show it back there"). It comes back on the side it was on.
 */
export default function LibraryTuneChip() {
  const { t } = useTranslation();
  const { open } = useSoundChat();
  const { mode } = useSmartEq();
  const work = useTuneWork();
  const name = t(mode === 'smart' ? 'smartPreset.title' : 'soundChat.title');
  const said = work ? `${name} · ${t(TUNE_WORK_WORDS[work])}` : name;
  return (
    <button
      type="button"
      className={`library-toolbar__chip library-up-next__chip library-tune-chip${
        open ? ' is-active' : ''
      }`}
      aria-expanded={open}
      aria-label={said}
      title={said}
      onClick={open ? closeSoundChat : openSoundChat}
    >
      <SoundTuneMark work={work} />
      <span className="library-tune-chip__name">{name}</span>
    </button>
  );
}
