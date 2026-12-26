/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A reply a restart of main came in the middle of says so at its head:
 * that it went on, or that the member's message was sent again (Ivan,
 * 2026-12-18, a Tune with AI chat that never answered).
 */

import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import type { TStudioChatEntry } from '../../../common/studioChat';
import StudioChatReply from '../../../renderer/studio/chat/StudioChatReply';
import { resetStudioChatStore } from '../../../renderer/studio/chat/studioChatStore';

jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ locale: 'en', t: (key: string) => key }),
}));

const replyWith = (
  restarted?: 'went-on' | 'sent-again',
): Extract<TStudioChatEntry, { kind: 'claude' }> => ({
  kind: 'claude',
  id: 'reply-1',
  text: 'Measured.',
  steps: [],
  state: 'working',
  ...(restarted ? { restarted } : {}),
});

const show = (reply: Extract<TStudioChatEntry, { kind: 'claude' }>) =>
  render(
    <StudioChatReply
      reply={reply}
      playing={false}
      onRestore={() => Promise.resolve({ ok: true })}
      onOpenPicture={() => undefined}
    />,
  );

beforeEach(() => resetStudioChatStore());

it('says the reply went on across the restart', () => {
  show(replyWith('went-on'));
  expect(screen.getByText('studioChat.restartedWentOn')).toBeInTheDocument();
  expect(screen.queryByText('studioChat.restartedSentAgain')).toBeNull();
});

it('says the message was sent again', () => {
  show(replyWith('sent-again'));
  expect(screen.getByText('studioChat.restartedSentAgain')).toBeInTheDocument();
});

it('says nothing of a restart on a reply no restart came in', () => {
  // Control: the line is the reply's mark alone.
  show(replyWith());
  expect(screen.queryByText('studioChat.restartedWentOn')).toBeNull();
  expect(screen.queryByText('studioChat.restartedSentAgain')).toBeNull();
});
