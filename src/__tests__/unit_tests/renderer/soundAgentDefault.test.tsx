/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * @jest-environment jsdom
 */

/**
 * "Use your own AI" opens on Other (Ivan, 2026-12-15: "make other the
 * default selected"): the general instructions any assistant can follow,
 * before one named product's.
 */

import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';
import SoundAgentLink from 'renderer/soundChat/SoundAgentLink';

jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string) => key,
  }),
}));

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
      },
    },
  });
});

it('opens on Other, with Claude Code and Codex beside it', async () => {
  render(<SoundAgentLink />);
  await act(async () => undefined);
  const pressed = screen
    .getAllByRole('button', { pressed: true })
    .map((button) => button.textContent);
  expect(pressed).toEqual(['studio.agent.other']);
  // The control: the others are there, not chosen.
  expect(
    screen.getAllByRole('button', { pressed: false }).length,
  ).toBeGreaterThanOrEqual(2);
});
