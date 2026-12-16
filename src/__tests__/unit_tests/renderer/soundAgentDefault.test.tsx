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
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import SoundAgentLink from 'renderer/soundChat/SoundAgentLink';
import { albumPinOf } from 'renderer/soundChat/soundChatOpen';
import { askSoundChatFor } from 'renderer/soundChat/soundChatStore';

jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string, vars?: Record<string, string>) =>
      vars ? `${key} ${JSON.stringify(vars)}` : key,
  }),
}));

const copied: string[] = [];
const WITH_FAILURE = {
  'claude-code': { state: 'connected', canOpen: true },
  copilot: { state: 'connected' },
  codex: { state: 'failed', why: 'busy' },
  cursor: { state: 'missing' },
};
let providerStates: Record<string, unknown> = WITH_FAILURE;
const opened: string[] = [];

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
        getSoundAgentProviders: () => Promise.resolve(providerStates),
        onSoundAgentProviders: () => () => undefined,
        openSoundAgentProvider: (id: string) => {
          opened.push(id);
          return Promise.resolve(true);
        },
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

afterEach(() => {
  providerStates = WITH_FAILURE;
});

it('folds to how many are connected once an assistant says hello', async () => {
  providerStates = { ...WITH_FAILURE, codex: { state: 'off' } };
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
  // Claude Code and Copilot are in; Codex is not: two, never "Codex is
  // connected" for the one that said hello last.
  expect(
    screen.getByText('soundChat.own.connectedCount {"count":2}'),
  ).toBeInTheDocument();
  expect(
    screen.getByText(/soundChat.own.lastSeen .*Codex/),
  ).toBeInTheDocument();
  const fold = screen.getByRole('button', { name: /soundChat.own.connection/ });
  expect(fold).toHaveAttribute('aria-expanded', 'false');
  // Folded: the steps are under the fold with the rest of the setup.
  expect(
    screen.queryByRole('heading', { name: 'soundChat.own.howTitle' }),
  ).not.toBeInTheDocument();
});

it('writes the request for the record Tune with AI was pressed on, one press to copy', async () => {
  askSoundChatFor(undefined);
  render(<SoundAgentLink activity={{ rev: 0, steps: [] }} />);
  await act(async () => undefined);
  expect(
    screen.getByRole('heading', { name: 'soundChat.own.howTitle' }),
  ).toBeInTheDocument();
  // A line here has Open, so the first step names it.
  expect(screen.getByText(/soundChat.own.step.openWith/)).toBeInTheDocument();
  expect(screen.getByText(/soundChat.own.step.watch/)).toBeInTheDocument();
  // Opened on nothing: the sound as it is, and one request only.
  const requests = () =>
    screen.getAllByRole('button', { name: /^soundChat.own.copyExample: / });
  expect(requests()).toHaveLength(1);
  copied.length = 0;
  await act(async () => {
    fireEvent.click(requests()[0]);
  });
  expect(copied).toEqual(['soundChat.own.prompt.sound']);
  // Pressed on an album: the same one press copies that album's request.
  await act(async () => {
    askSoundChatFor({
      pin: albumPinOf({ key: 'a1', title: 'Night Drive', artist: 'Nova' }),
      again: false,
    });
  });
  expect(requests()).toHaveLength(1);
  await act(async () => {
    fireEvent.click(requests()[0]);
  });
  expect(copied[1]).toContain('Night Drive');
  expect(copied[1]).toContain('soundChat.start.album');
  expect(copied[1]).not.toBe(copied[0]);
  await act(async () => {
    askSoundChatFor(undefined);
  });
});

it('keeps the request a press away once the card has folded', async () => {
  providerStates = { ...WITH_FAILURE, codex: { state: 'off' } };
  askSoundChatFor(undefined);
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
  // Folded: the steps are hidden, the request is not.
  expect(
    screen.queryByRole('heading', { name: 'soundChat.own.howTitle' }),
  ).not.toBeInTheDocument();
  expect(
    screen.getAllByRole('button', { name: /^soundChat.own.copyExample: / }),
  ).toHaveLength(1);
});

it('opens an assistant FluidEQ can start, and only that one', async () => {
  render(<SoundAgentLink activity={{ rev: 0, steps: [] }} />);
  await act(async () => undefined);
  const claude = screen.getByText('Claude Code').closest('li');
  const copilot = screen.getByText('VS Code · Copilot').closest('li');
  if (!claude || !copilot) {
    throw new Error('the lines are missing');
  }
  opened.length = 0;
  await act(async () => {
    fireEvent.click(
      within(claude).getByRole('button', { name: /soundChat.own.openName/ }),
    );
  });
  expect(opened).toEqual(['claude-code']);
  // The control: connected, but no documented way to start it, no button.
  expect(within(copilot).queryByRole('button')).not.toBeInTheDocument();
});

it('names the assistant only while it is at work', async () => {
  render(
    <SoundAgentLink
      activity={{
        rev: 2,
        steps: [{ id: 1, rev: 2, tool: 'read_sound', at: 0, state: 'running' }],
        client: { name: 'codex-mcp-client', since: 0 },
      }}
    />,
  );
  await act(async () => undefined);
  expect(
    screen.getByText('soundChat.own.tuning {"name":"Codex"}'),
  ).toBeInTheDocument();
  expect(
    screen.queryByText(/soundChat.own.connectedCount/),
  ).not.toBeInTheDocument();
});

it('stands open, hello or not, while an assistant needs the member', async () => {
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
  // Codex's settings could not be written: its Retry is in sight, not
  // folded away under the hello.
  const fold = screen.getByRole('button', { name: /soundChat.own.connection/ });
  expect(fold).toHaveAttribute('aria-expanded', 'true');
  expect(
    screen.getByRole('button', { name: 'soundChat.own.retry' }),
  ).toBeVisible();
  // Seen, it folds from its line like any other time.
  fireEvent.click(fold);
  expect(fold).toHaveAttribute('aria-expanded', 'false');
});

it('stays open at the next hello once the member opened it', async () => {
  providerStates = { ...WITH_FAILURE, codex: { state: 'off' } };
  const { rerender } = render(
    <SoundAgentLink
      activity={{ rev: 1, steps: [], client: { name: 'codex', since: 1 } }}
    />,
  );
  await act(async () => undefined);
  const fold = screen.getByRole('button', { name: /soundChat.own.connection/ });
  // The control: folded by the first hello.
  expect(fold).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(fold);
  expect(fold).toHaveAttribute('aria-expanded', 'true');
  rerender(
    <SoundAgentLink
      activity={{ rev: 2, steps: [], client: { name: 'codex', since: 2 } }}
    />,
  );
  expect(fold).toHaveAttribute('aria-expanded', 'true');
});
