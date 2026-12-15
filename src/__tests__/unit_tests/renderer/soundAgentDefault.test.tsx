/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * @jest-environment jsdom
 */

/**
 * "Use your own AI" once FluidEQ adds itself to the AI assistants on the
 * computer (Ivan, 2026-12-15: "never pending on any other ai"): each one's
 * line from main's own answer, and for an assistant FluidEQ does not know,
 * "Other AI" copies the general setup any assistant can follow - what was
 * "make other the default selected" the same morning, now the only setup
 * left to copy.
 */

import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import SoundAgentLink from 'renderer/soundChat/SoundAgentLink';

jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string, vars?: Record<string, string>) =>
      vars ? `${key} ${JSON.stringify(vars)}` : key,
  }),
}));

const copied: string[] = [];

beforeAll(() => {
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        getSoundAgentDoor: () =>
          Promise.resolve({
            open: true,
            url: 'http://127.0.0.1:47392/mcp',
            key: 'test-key',
          }),
        getSoundAgentProviders: () =>
          Promise.resolve({
            'claude-code': { state: 'connected' },
            codex: { state: 'failed', why: 'busy' },
            cursor: { state: 'missing' },
          }),
        onSoundAgentProviders: () => () => undefined,
      },
    },
  });
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: (text: string) => {
        copied.push(text);
        return Promise.resolve();
      },
    },
  });
});

it('lists where FluidEQ stands in each assistant, with Retry on a failure', async () => {
  render(<SoundAgentLink activity={{ rev: 0, steps: [] }} />);
  await act(async () => undefined);
  expect(screen.getByText('Claude Code').closest('li')).toHaveTextContent(
    'soundChat.own.state.connected',
  );
  expect(screen.getByText('Codex').closest('li')).toHaveTextContent(
    'soundChat.own.why.busy',
  );
  expect(
    screen.getByRole('button', { name: 'soundChat.own.retry' }),
  ).toBeInTheDocument();
  // Nobody has said hello yet: the card says what to do next.
  expect(screen.getByText('soundChat.own.next')).toBeInTheDocument();
});

it('copies the general setup for an AI it does not know', async () => {
  render(<SoundAgentLink activity={{ rev: 0, steps: [] }} />);
  await act(async () => undefined);
  await act(async () => {
    fireEvent.click(
      screen.getByRole('button', { name: 'soundChat.own.copyOther' }),
    );
  });
  const [message] = copied;
  expect(message).toContain('Add this to your MCP server settings');
  expect(message).toContain('Bearer test-key');
  // The control: no one named product's own command.
  expect(message).not.toContain('claude mcp add');
});

it('folds to who connected once an assistant says hello', async () => {
  render(
    <SoundAgentLink
      activity={{
        rev: 1,
        steps: [],
        client: { name: 'codex-mcp-client', since: 0 },
      }}
    />,
  );
  await act(async () => undefined);
  expect(
    screen.getByText(/soundChat.own.connected .*Codex/),
  ).toBeInTheDocument();
  const fold = screen.getByRole('button', { name: /soundChat.own.connection/ });
  expect(fold).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByText('soundChat.own.next')).not.toBeInTheDocument();
});
