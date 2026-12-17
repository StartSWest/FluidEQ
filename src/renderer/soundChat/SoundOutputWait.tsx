/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import MenuIcon from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import {
  cancelSoundMeasure,
  showSoundTuning,
  soundTabOf,
  useSoundChat,
} from './soundChatStore';
import soundTuningName from './soundTuningName';

/**
 * A tuning waiting for the output, said in its own pane (Ivan, 2026-12-16:
 * "it needs to tell and acquire the lock somehow so user has to wait"): who
 * has it and why, that it goes on by itself once it is free, a way to see
 * the one that has it, and Stop waiting. Main hands the output on as the
 * holder lets go (`outputLock.ts`); nothing here counts time.
 */
export default function SoundOutputWait({ chat }: { chat: string }) {
  const { t } = useTranslation();
  const { output, tabs } = useSoundChat();
  const waiting = output.waiting.find(({ key }) => key === chat);
  if (!waiting) {
    return null;
  }
  const { holder } = waiting;
  const name = soundTuningName(holder.key, tabs, t);
  const canShow = soundTabOf(holder.key) !== undefined;
  return (
    <div className="sound-chat__progress sound-output-wait" role="status">
      <span className="sound-output-wait__words">
        <span className="sound-output-wait__mark" aria-hidden="true">
          <MenuIcon name="volume" />
        </span>
        <span>
          {t(
            holder.why === 'draft'
              ? 'soundChat.output.waitDraft'
              : 'soundChat.output.waitListen',
            { name },
          )}
        </span>
      </span>
      <span className="sound-output-wait__keys">
        {canShow && (
          <button
            type="button"
            className="button small subtle"
            onClick={() => showSoundTuning(holder.key)}
          >
            {t('soundChat.output.show')}
          </button>
        )}
        <button
          type="button"
          className="button small subtle"
          onClick={() => {
            cancelSoundMeasure(chat).catch(() => undefined);
          }}
        >
          {t('soundChat.output.stop')}
        </button>
      </span>
      <span className="sound-output-wait__bar" aria-hidden="true" />
      <small>{t('soundChat.output.note')}</small>
    </div>
  );
}
