/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, type ReactNode, type Ref } from 'react';
import Glyph from '../../community/Glyph';
import { useTranslation } from '../../utils/I18nContext';
import StudioChatAccountCard from './StudioChatAccountCard';
import StudioChatLimits from './StudioChatLimits';
import { CLAUDE_CODE_INSTALL_URL } from './StudioChatSetup';
import {
  checkStudioChat,
  signInToStudioChat,
  useStudioChat,
} from './studioChatStore';
import { useStudioChatModels } from './studioChatModels';
import { planShown } from './studioChatPlan';
import '../../styles/StudioChatAccounts.scss';

/**
 * Which accounts the chat runs on (Ivan, 2026-10-13: "I need to know in
 * studio which claude account … is logged in"): the Claude account Claude
 * Code is signed in to, with its plan and the way to sign in with another,
 * and whatever else this chat works with (`children`): the Studio's has
 * Higgsfield, which makes a scene's pictures, videos and models; Tune with
 * AI has nothing more. Asked again whenever this opens, so it is never yesterday's answer;
 * the plan's usage too, at most once a minute (`StudioChatLimits`).
 */
export default function StudioChatAccounts({
  closeRef,
  onClose,
  children,
}: {
  /** The ×, which the chat focuses when the pane opened from ⋯. */
  closeRef: Ref<HTMLButtonElement>;
  /** Back to the chat. */
  onClose: () => void;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const { availability, signingIn, limits, limitsChecking } = useStudioChat();
  const plan = planShown(availability, useStudioChatModels(), limits);

  useEffect(() => {
    checkStudioChat().catch(() => undefined);
  }, []);

  const claudeReady = availability.state === 'ready';
  const claudeDetail = plan ? t('studioChat.wherePlan', { plan }) : undefined;

  let claudeNote: string | undefined;
  let claudeAction: ReactNode;
  if (availability.state === 'missing') {
    claudeNote = t('studioChat.accounts.claudeMissing');
    claudeAction = (
      <button
        type="button"
        className="button small"
        onClick={() =>
          window.open(CLAUDE_CODE_INSTALL_URL, '_blank', 'noopener')
        }
      >
        {t('studioChat.install')}
      </button>
    );
  } else {
    if (availability.state === 'signed-out') {
      claudeNote = t('studioChat.accounts.claudeOut');
    }
    claudeAction = (
      <button
        type="button"
        className={`button small${claudeReady ? ' subtle' : ''}${signingIn ? ' is-running' : ''}`}
        disabled={signingIn || availability.state === 'checking'}
        onClick={() => {
          signInToStudioChat().catch(() => undefined);
        }}
      >
        {t(claudeReady ? 'studioChat.accounts.switch' : 'studioChat.signIn')}
      </button>
    );
  }

  return (
    // Focusable, so a press on the cards' words keeps focus in the pane,
    // where its Escape is heard.
    <div className="studio-chat-accounts" tabIndex={-1}>
      <div className="studio-chat-accounts__head">
        <h3 className="studio-chat-past__heading">
          {t('studioChat.accounts.title')}
        </h3>
        <button
          ref={closeRef}
          type="button"
          className="studio-chat__icon"
          title={t('studioChat.backToChat')}
          aria-label={t('studioChat.backToChat')}
          onClick={onClose}
        >
          <Glyph name="close" />
        </button>
      </div>
      <StudioChatAccountCard
        service={t('studioChat.accounts.claude')}
        lamp={claudeReady ? 'ready' : 'off'}
        // The account's usage being read again: its last figures, or their
        // shapes, stay where they are meanwhile (`StudioChatLimits`).
        checking={
          claudeReady && limitsChecking
            ? t('studioChat.accounts.checking')
            : undefined
        }
        email={
          claudeReady
            ? (availability.email ?? t('studioChat.accounts.unknown'))
            : undefined
        }
        detail={claudeDetail}
        note={claudeNote}
        below={claudeReady ? <StudioChatLimits /> : undefined}
      >
        {claudeAction}
      </StudioChatAccountCard>
      {children}
      <p className="studio-chat-accounts__fine">
        {t('studioChat.accounts.fine')}
      </p>
    </div>
  );
}
