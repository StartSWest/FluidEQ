/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * @jest-environment jsdom
 */

/**
 * "Copy for your AI" beside Tune with AI: there only while "Use your own
 * AI" is on, and it copies what Tune with AI would ask for that record -
 * the pin line the brief reads, the chat's own first words, and which
 * tools to use (Ivan, 2026-12-15: "prompts to copy depending on the
 * context same as we do with claude").
 */

import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { SoundAgentCopyKey } from 'renderer/soundChat/SoundAgentCopy';
import { noteSoundAgentDoor } from 'renderer/soundChat/soundAgentStore';

jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string) => key,
  }),
}));

const copied: string[] = [];

beforeAll(() => {
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        getSoundAgentDoor: () => Promise.resolve({ open: false }),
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

const ALBUM = {
  kind: 'album' as const,
  name: 'Discovery - Daft Punk',
  id: 'x41',
};

it('is not there while Use your own AI is off', async () => {
  render(<SoundAgentCopyKey pin={ALBUM} />);
  await act(async () => undefined);
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});

it('copies what Tune with AI would ask, for the record it stands beside', async () => {
  act(() => noteSoundAgentDoor({ open: true }));
  render(<SoundAgentCopyKey pin={ALBUM} />);
  await act(async () => {
    fireEvent.click(
      screen.getByRole('button', { name: /soundChat.own.copyFor/ }),
    );
  });
  expect(copied).toEqual([
    '@album "Discovery - Daft Punk" id:x41\n\nsoundChat.start.album soundChat.own.prompt.tools',
  ]);
  // Copied, it says so to a screen reader; the words on the key stay.
  expect(screen.getByRole('status')).toHaveTextContent(
    'soundChat.own.copiedFor',
  );
  // With nothing playing, the sound as it is.
  copied.length = 0;
  render(<SoundAgentCopyKey pin={undefined} />);
  await act(async () => {
    fireEvent.click(screen.getAllByRole('button')[1]);
  });
  expect(copied).toEqual(['soundChat.own.prompt.sound']);
});
