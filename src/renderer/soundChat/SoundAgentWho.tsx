/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  AGENT_PROVIDERS,
  type TAgentProviderStates,
} from '../../common/soundChat/agentProviders';
import type { ISoundAgentActivity } from '../../common/soundChat/soundAgentActivity';
import { useTranslation } from '../utils/I18nContext';
import soundAgentClientName, { AGENT_PROVIDER_NAMES } from './soundAgentClient';

/**
 * The card's title once an AI has said hello: how many AI assistants FluidEQ
 * is in, and an AI's name only while it is at work. It named the one that
 * said hello last - "Codex is connected" with Claude Code and Copilot
 * connected too (Ivan, 2026-12-15: "this doesn't make sense showing codex
 * connected, we have more agents connected").
 *
 * The count is said as "AIs connected: 3", which needs no plural form in
 * any of the twelve languages; one alone is named instead.
 */
export default function SoundAgentWho({
  activity,
  providers,
}: {
  activity: ISoundAgentActivity;
  providers: TAgentProviderStates | undefined;
}) {
  const { t, locale } = useTranslation();
  const { client } = activity;
  const clientName = client ? soundAgentClientName(client.name) : undefined;
  const connected = AGENT_PROVIDERS.filter(
    (id) => providers?.[id].state === 'connected',
  );
  const isWorking = activity.steps.some((step) => step.state === 'running');

  let title: string;
  if (isWorking) {
    title = t('soundChat.own.tuning', {
      name: clientName ?? t('soundChat.own.yourAi'),
    });
  } else if (connected.length === 1) {
    title = t('soundChat.own.connected', {
      name: AGENT_PROVIDER_NAMES[connected[0]],
    });
  } else if (connected.length > 1) {
    title = t('soundChat.own.connectedCount', { count: connected.length });
  } else {
    title = t('soundChat.own.connectedAnyone');
  }

  const since = client
    ? new Intl.DateTimeFormat(locale, {
        hour: '2-digit',
        minute: '2-digit',
      }).format(client.since)
    : '';
  return (
    <>
      <span className="studio-agent__title sound-agent__who">
        <span
          className={`sound-agent__lamp${isWorking ? ' is-working' : ''}`}
          aria-hidden="true"
        />
        <span className="sound-agent__who-words">{title}</span>
      </span>
      <span className="studio-agent__text">
        {clientName
          ? t('soundChat.own.lastSeen', { name: clientName, time: since })
          : t('soundChat.own.since', { time: since })}
      </span>
    </>
  );
}
