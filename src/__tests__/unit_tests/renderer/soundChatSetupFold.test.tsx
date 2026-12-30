/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * @jest-environment jsdom
 */

/**
 * Claude Code's card over the pane of an AI of the member's own folds the
 * first time that AI says hello, and opens again from its line (Ivan,
 * 2026-12-16: "make this top section collapsible and be collapsed on the
 * first external ai response").
 */

import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import StudioChatSetup from 'renderer/studio/chat/StudioChatSetup';
import SoundChatSetupFold from 'renderer/soundChat/SoundChatSetupFold';

jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ locale: 'en', t: (key: string) => key }),
}));

let push: ((raw: unknown) => void) | undefined;

beforeAll(() => {
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        getSoundAgentActivity: () => Promise.resolve({ rev: 0, steps: [] }),
        onSoundAgentActivity: (listener: (raw: unknown) => void) => {
          push = listener;
          return () => {
            push = undefined;
          };
        },
      },
    },
  });
});

it('stands open until the AI says hello, then folds, and opens again from its line', async () => {
  render(
    <SoundChatSetupFold>
      <p>sign in</p>
    </SoundChatSetupFold>,
  );
  await act(async () => undefined);
  const line = screen.getByRole('button', { name: 'studio.agent.claude' });
  // The control: open before anything has said hello.
  expect(line).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByText('sign in')).toBeVisible();
  await act(async () => {
    push?.({
      kind: 'door',
      rev: 1,
      client: { name: 'codex-mcp-client', since: 5 },
    });
  });
  expect(line).toHaveAttribute('aria-expanded', 'false');
  expect(screen.getByText('sign in')).not.toBeVisible();
  fireEvent.click(line);
  expect(line).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByText('sign in')).toBeVisible();
});

it('stays open at the next hello once the member opened it by hand', async () => {
  render(
    <SoundChatSetupFold>
      <p>sign in again</p>
    </SoundChatSetupFold>,
  );
  await act(async () => undefined);
  const line = screen.getByRole('button', { name: 'studio.agent.claude' });
  // Opened by hand in the case above: a new hello leaves it open.
  await act(async () => {
    push?.({
      kind: 'door',
      rev: 2,
      client: { name: 'codex-mcp-client', since: 9 },
    });
  });
  expect(line).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByText('sign in again')).toBeVisible();
});

it('says what chats through Claude Code there, and the Studio’s own words elsewhere', () => {
  const { rerender } = render(
    <StudioChatSetup
      availability={{ state: 'missing' }}
      missingBody="Tune with AI chats"
    />,
  );
  expect(screen.getByText('Tune with AI chats')).toBeInTheDocument();
  expect(screen.queryByText('studioChat.missingBody')).toBeNull();
  // Installed and signed out, neither is what is missing.
  rerender(
    <StudioChatSetup
      availability={{ state: 'signed-out' }}
      missingBody="Tune with AI chats"
    />,
  );
  expect(screen.getByText('studioChat.signInBody')).toBeInTheDocument();
  rerender(<StudioChatSetup availability={{ state: 'missing' }} />);
  expect(screen.getByText('studioChat.missingBody')).toBeInTheDocument();
});
