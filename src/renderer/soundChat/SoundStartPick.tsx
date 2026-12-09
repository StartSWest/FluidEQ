/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { NONE_CHAIN_ID } from '../dsp/dspPresetCatalog';
import { useDspSettings } from '../dsp/store';
import { useTranslation } from '../utils/I18nContext';
import {
  setSoundStart,
  useSoundChat,
  type TSoundStart,
} from './soundChatStore';

/**
 * What the next draft starts from where the member has not said: a new
 * preset while nothing is playing to change, the sound playing otherwise.
 */
export const soundStartOf = (
  said: TSoundStart | undefined,
  playing: string,
): TSoundStart => said ?? (playing === NONE_CHAIN_ID ? 'new' : 'tune');

/**
 * The choice over the sound chat's box: a new preset, made from nothing for
 * what the member names, or changes to the sound that is playing (Ivan,
 * 2026-12-09: "we need a new option too for creating new preset ... so user
 * instead of tuning existing create new ones"). It travels as `@new` at the
 * head of the message; once a message has gone, what plays is its draft and
 * the choice goes back to changing that, until New is pressed again.
 */
export default function SoundStartPick() {
  const { t } = useTranslation();
  const { start } = useSoundChat();
  const { presetId } = useDspSettings();
  const now = soundStartOf(start, presetId);
  const option = (which: TSoundStart, label: string, hint: string) => (
    <button
      type="button"
      className={`segmented__option${now === which ? ' is-selected' : ''}`}
      aria-pressed={now === which}
      title={hint}
      onClick={() => setSoundStart(which)}
    >
      {label}
    </button>
  );
  return (
    <div className="sound-start">
      <div
        className="segmented"
        role="group"
        aria-label={t('soundChat.mode.label')}
      >
        {option('new', t('soundChat.mode.new'), t('soundChat.mode.newHint'))}
        {option('tune', t('soundChat.mode.tune'), t('soundChat.mode.tuneHint'))}
      </div>
    </div>
  );
}
