/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, type ReactNode } from 'react';
import { useTranslation } from '../../utils/I18nContext';
import StudioChatAccountCard from './StudioChatAccountCard';
import { useStudioChat } from './studioChatStore';
import {
  checkStudioMakers,
  connectHiggsfield,
  knowStudioMakers,
  useStudioMakers,
} from './studioMakersStore';

/** Higgsfield's own site, for a member who has not heard of it. */
const HIGGSFIELD_URL = 'https://higgsfield.ai';

/**
 * Higgsfield, the Studio's one maker of pictures, videos and 3D models, as
 * the member's own Claude Code has it (Ivan, 2026-11-11: "let's only use
 * Higgsfield for image gen, videos and everything Higgsfield can do").
 *
 * Asked again when this opens and whenever the window comes back, so a
 * sign-in finished in the browser shows without anything to press. The card
 * is there from the first frame: the last answer, kept across runs, while
 * it is checked again ("it showed after a while", Ivan, 2026-11-25), or the
 * shape of a card with "Looking for Higgsfield…" on a computer never
 * checked. It is set up on the member's press only: FluidEQ adds it to
 * their Claude Code and opens Claude Code's own sign-in to it, and never
 * sees the sign-in. Which account it is cannot be read from here, so none is
 * named. One the member connected themselves as a claude.ai connector counts
 * the same.
 *
 * While Claude Code itself is still being looked for the card holds its
 * place, and nothing is asked of a Claude Code that may turn out not to be
 * there; without one there is no card, since that is where Higgsfield lives.
 */
export default function StudioChatHiggsfield() {
  const { t } = useTranslation();
  const { availability } = useStudioChat();
  const isMissing = availability.state === 'missing';
  const canAsk = !isMissing && availability.state !== 'checking';
  const { higgsfield, checking, connecting } = useStudioMakers();

  useEffect(() => {
    if (isMissing) {
      return undefined;
    }
    if (!canAsk) {
      // What main kept is no question to Claude Code: shown meanwhile.
      knowStudioMakers().catch(() => undefined);
      return undefined;
    }
    const check = () => {
      checkStudioMakers().catch(() => undefined);
    };
    check();
    window.addEventListener('focus', check);
    return () => window.removeEventListener('focus', check);
  }, [canAsk, isMissing]);

  if (isMissing) {
    return null;
  }
  const service = t('studioChat.accounts.higgsfield');
  if (!higgsfield) {
    // Never answered: the card's own lines, as shapes, so the answer takes
    // their place rather than pushing everything under it down.
    return (
      <StudioChatAccountCard
        service={service}
        lamp="off"
        checking={t('studioChat.accounts.checking')}
        detail={t('studioChat.accounts.higgsfieldChecking')}
        below={
          <div className="studio-chat-accounts__shape" aria-hidden="true">
            <span className="studio-chat-accounts__shape-line" />
            <span className="studio-chat-accounts__shape-line is-short" />
            <span className="studio-chat-accounts__shape-button" />
          </div>
        }
      />
    );
  }

  const connect = (another: boolean) => {
    connectHiggsfield(another).catch(() => undefined);
  };
  const running = connecting ? ' is-running' : '';
  const { state } = higgsfield;

  let note: string;
  let actions: ReactNode;
  if (state === 'ready') {
    note = t('studioChat.accounts.higgsfieldNote');
    actions = (
      <button
        type="button"
        className={`button small subtle${running}`}
        disabled={connecting}
        onClick={() => connect(true)}
      >
        {t('studioChat.accounts.switch')}
      </button>
    );
  } else if (state === 'unreachable') {
    note = t('studioChat.accounts.higgsfieldUnreachable');
    actions = (
      <button
        type="button"
        className={`button small subtle${checking ? ' is-running' : ''}`}
        disabled={checking}
        onClick={() => {
          checkStudioMakers().catch(() => undefined);
        }}
      >
        {t('studioChat.accounts.checkAgain')}
      </button>
    );
  } else {
    // A connector from claude.ai is set up as a server of the member's own,
    // the one thing the chat's Claude Code can reach (`common/studioMakers`).
    const setUp = state === 'missing' || state === 'connector';
    if (state === 'missing') {
      note = t('studioChat.accounts.higgsfieldMissing');
    } else if (state === 'connector') {
      note = t('studioChat.accounts.higgsfieldConnector');
    } else {
      note = t('studioChat.accounts.higgsfieldOut');
    }
    actions = (
      <>
        <button
          type="button"
          className={`button small${running}`}
          disabled={connecting}
          onClick={() => connect(false)}
        >
          {t(
            setUp
              ? 'studioChat.accounts.higgsfieldSetUp'
              : 'studioChat.accounts.higgsfieldSignIn',
          )}
        </button>
        {state === 'missing' && (
          <button
            type="button"
            className="button small subtle"
            onClick={() => window.open(HIGGSFIELD_URL, '_blank', 'noopener')}
          >
            {t('studioChat.accounts.higgsfieldAbout')}
          </button>
        )}
      </>
    );
  }

  return (
    <StudioChatAccountCard
      service={service}
      lamp={state === 'ready' ? 'ready' : 'off'}
      // The set-up's own words say what is happening while it runs.
      checking={
        checking && !connecting ? t('studioChat.accounts.checking') : undefined
      }
      detail={
        state === 'ready' ? t('studioChat.accounts.higgsfieldReady') : undefined
      }
      note={connecting ? t('studioChat.accounts.higgsfieldConnecting') : note}
    >
      {actions}
    </StudioChatAccountCard>
  );
}
