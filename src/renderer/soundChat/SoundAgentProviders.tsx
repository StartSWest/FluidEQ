/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ReactNode } from 'react';
import type { TranslationKey } from '../../common/i18n/en';
import {
  AGENT_PROVIDERS,
  type TAgentProviderState,
  type TAgentProviderWhy,
} from '../../common/soundChat/agentProviders';
import { useTranslation } from '../utils/I18nContext';
import { AGENT_PROVIDER_NAMES } from './soundAgentClient';
import {
  retrySoundAgentProvider,
  useSoundAgentProviders,
} from './soundAgentStore';

/**
 * Where FluidEQ stands in each AI assistant on the computer: connected, not
 * installed, or failed with why and a Retry. Every assistant has its line
 * from the first frame, its state a muted dash until main answers, so the
 * card holds its height while it fills in.
 */

const WHY: Record<TAgentProviderWhy, TranslationKey> = {
  busy: 'soundChat.own.why.busy',
  format: 'soundChat.own.why.format',
  unreadable: 'soundChat.own.why.unreadable',
  command: 'soundChat.own.why.command',
};

const STATE: Record<
  Exclude<TAgentProviderState['state'], 'failed'>,
  TranslationKey
> = {
  connected: 'soundChat.own.state.connected',
  working: 'soundChat.own.state.working',
  missing: 'soundChat.own.state.missing',
  off: 'soundChat.own.state.off',
};

export default function SoundAgentProviders({
  otherAi,
}: {
  /** The last line: an AI FluidEQ does not know, set up by hand. */
  otherAi: ReactNode;
}) {
  const { t } = useTranslation();
  const states = useSoundAgentProviders();
  return (
    <ul
      className="sound-agent__providers"
      aria-label={t('soundChat.own.providers')}
    >
      {AGENT_PROVIDERS.map((id) => {
        const state = states?.[id];
        return (
          <li
            key={id}
            className={`sound-agent__provider is-${state?.state ?? 'unknown'}`}
          >
            <span className="sound-agent__provider-name">
              {AGENT_PROVIDER_NAMES[id]}
              {state?.state === 'failed' && (
                <small className="sound-agent__provider-why">
                  {t(WHY[state.why])}
                </small>
              )}
            </span>
            {state?.state === 'failed' ? (
              <button
                type="button"
                className="button small subtle"
                onClick={() => {
                  retrySoundAgentProvider(id).catch(() => undefined);
                }}
              >
                {t('soundChat.own.retry')}
              </button>
            ) : (
              <span className="sound-agent__provider-state">
                {state ? t(STATE[state.state]) : '—'}
              </span>
            )}
          </li>
        );
      })}
      <li className="sound-agent__provider is-other">{otherAi}</li>
    </ul>
  );
}
