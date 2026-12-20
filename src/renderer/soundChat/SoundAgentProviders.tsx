/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useState, type ReactNode } from 'react';
import type { TranslationKey } from '../../common/i18n/en';
import {
  AGENT_PROVIDERS,
  type TAgentProviderId,
  type TAgentProviderState,
  type TAgentProviderStates,
  type TAgentAllow,
  type TAgentProviderWhy,
} from '../../common/soundChat/agentProviders';
import Glyph from '../community/Glyph';
import { useTranslation } from '../utils/I18nContext';
import { AGENT_PROVIDER_NAMES } from './soundAgentClient';
import {
  openSoundAgentProvider,
  retrySoundAgentProvider,
  updateSoundAgentProvider,
  useSoundAgentProviders,
} from './soundAgentStore';

/**
 * Where FluidEQ stands in each AI assistant on the computer: connected, not
 * installed, or failed with why and a Retry. Every assistant has its line
 * from the first frame, its state a muted dash until main answers, so the
 * card holds its height while it fills in.
 *
 * A connected assistant FluidEQ can start, the way its maker documents, has
 * Open on its line: a new conversation of it, the one that sees FluidEQ.
 * One it cannot start has nothing there, never a button that does nothing.
 * The states share one column across the lines (a subgrid), so they stay
 * in a row whether or not a line has a button.
 */

/** Whether it runs FluidEQ's tools without asking (`agentAllow.ts`). */
const ALLOW: Record<TAgentAllow, TranslationKey> = {
  yes: 'soundChat.own.allow.yes',
  cli: 'soundChat.own.allow.cli',
  asks: 'soundChat.own.allow.asks',
  'not-set': 'soundChat.own.allow.not-set',
};

const WHY: Record<TAgentProviderWhy, TranslationKey> = {
  busy: 'soundChat.own.why.busy',
  format: 'soundChat.own.why.format',
  unreadable: 'soundChat.own.why.unreadable',
  command: 'soundChat.own.why.command',
};

const STATE: Record<
  Exclude<TAgentProviderState['state'], 'failed' | 'edited'>,
  TranslationKey
> = {
  connected: 'soundChat.own.state.connected',
  working: 'soundChat.own.state.working',
  missing: 'soundChat.own.state.missing',
  off: 'soundChat.own.state.off',
};

function SoundAgentOpen({ id }: { id: TAgentProviderId }) {
  const { t } = useTranslation();
  const name = AGENT_PROVIDER_NAMES[id];
  // Pressed and not answered yet: a second press would start a second one.
  const [isOpening, setOpening] = useState(false);
  const [didFail, setFailed] = useState(false);
  return (
    <>
      <button
        type="button"
        className="button small subtle sound-agent__open"
        disabled={isOpening}
        aria-label={t('soundChat.own.openName', { name })}
        title={t(
          didFail ? 'soundChat.own.openFailed' : 'soundChat.own.openHint',
          {
            name,
          },
        )}
        onClick={() => {
          setOpening(true);
          openSoundAgentProvider(id)
            .then((started) => {
              setFailed(!started);
              return undefined;
            })
            .catch(() => setFailed(true))
            .finally(() => setOpening(false));
        }}
      >
        <Glyph name={didFail ? 'alert' : 'open-out'} />
        {t('soundChat.own.open')}
      </button>
      {/* Said on the line, not only in a tooltip (as FluidWallpapers'). */}
      {didFail && (
        <small className="sound-agent__provider-why is-failed" role="status">
          {t('soundChat.own.openFailed', { name })}
        </small>
      )}
    </>
  );
}

/**
 * The line's state, or what to press: Retry where adding failed, Update
 * where the member changed FluidEQ's entry by hand (FluidEQ writes over it
 * only on that press), "Updated" where FluidEQ just rewrote an entry of an
 * older setup by itself.
 */
function SoundAgentProviderEnd({
  id,
  state,
}: {
  id: TAgentProviderId;
  state: TAgentProviderState | undefined;
}) {
  const { t } = useTranslation();
  if (state?.state === 'failed' || state?.state === 'edited') {
    const isEdited = state.state === 'edited';
    return (
      <button
        type="button"
        className="button small subtle sound-agent__retry"
        onClick={() => {
          (isEdited
            ? updateSoundAgentProvider(id)
            : retrySoundAgentProvider(id)
          ).catch(() => undefined);
        }}
      >
        {t(isEdited ? 'soundChat.own.update' : 'soundChat.own.retry')}
      </button>
    );
  }
  let words = '—';
  if (state?.state === 'connected' && state.updated === true) {
    words = t('soundChat.own.state.updated');
  } else if (state) {
    words = t(STATE[state.state]);
  }
  return <span className="sound-agent__provider-state">{words}</span>;
}

/**
 * The list itself, for whatever states it is handed: the card's, from main,
 * and the Help's made-up ones (`help/live/ownAiFigure.tsx`).
 */
export function SoundAgentProviderList({
  states,
  otherAi,
}: {
  states: TAgentProviderStates | undefined;
  /** The last line: an AI FluidEQ does not know, set up by hand. */
  otherAi: ReactNode;
}) {
  const { t } = useTranslation();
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
            </span>
            <SoundAgentProviderEnd id={id} state={state} />
            {state?.state === 'connected' && state.canOpen === true && (
              <SoundAgentOpen id={id} />
            )}
            {/* Why, on a line of its own under the name and its key, the
                whole width of the list: beside a key it was squeezed into
                a column a word wide. */}
            {state?.state === 'failed' && (
              <small className="sound-agent__provider-why is-failed">
                {t(WHY[state.why])}
              </small>
            )}
            {state?.state === 'edited' && (
              <small className="sound-agent__provider-why">
                {t('soundChat.own.why.edited')}
              </small>
            )}
            {/* Whether it asks before each of FluidEQ's tools, and why. */}
            {state?.state === 'connected' && state.allow && (
              <small className="sound-agent__provider-why is-allow">
                {t(ALLOW[state.allow], { name: AGENT_PROVIDER_NAMES[id] })}
              </small>
            )}
          </li>
        );
      })}
      <li className="sound-agent__provider is-other">{otherAi}</li>
    </ul>
  );
}

export default function SoundAgentProviders({
  otherAi,
}: {
  otherAi: ReactNode;
}) {
  return (
    <SoundAgentProviderList
      states={useSoundAgentProviders()}
      otherAi={otherAi}
    />
  );
}
