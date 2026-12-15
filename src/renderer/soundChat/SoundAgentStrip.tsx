/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useMemo } from 'react';
import { useTranslation } from '../utils/I18nContext';
import soundAgentClientName from './soundAgentClient';
import { useSoundAgentActivity } from './soundAgentStore';
import { soundAgentLine } from './soundAgentWords';
import { soundPresetName } from './soundReads';

/**
 * Over the built-in chat, while an AI of the member's own works through
 * FluidEQ: one line with what it is doing and the way to watch it, so its
 * work is not hidden behind the other view. One line whatever it says, cut
 * short, so the chat under it never moves as the words change.
 */
export default function SoundAgentStrip({ onOpen }: { onOpen: () => void }) {
  const { t } = useTranslation();
  const { client, steps } = useSoundAgentActivity();
  const last = steps[steps.length - 1];
  const doing = useMemo(
    () =>
      last
        ? soundAgentLine(last, t, (id) => soundPresetName(id, t)).title
        : undefined,
    [last, t],
  );
  if (!last || doing === undefined) {
    return null;
  }
  const name = client ? soundAgentClientName(client.name) : undefined;
  return (
    <p className="sound-agent-strip" role="status">
      <span
        className={`sound-agent__lamp${last.state === 'running' ? ' is-working' : ''}`}
        aria-hidden="true"
      />
      <span className="sound-agent-strip__words">
        <b>{name ?? t('soundChat.own.yourAi')}</b> · {doing}
      </span>
      <button type="button" className="button small subtle" onClick={onOpen}>
        {t('soundChat.own.watch')}
      </button>
    </p>
  );
}
