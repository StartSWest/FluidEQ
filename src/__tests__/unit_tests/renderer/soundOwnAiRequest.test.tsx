/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * @jest-environment jsdom
 */

/**
 * The request the member copies into an AI of their own names the song and
 * never carries the id FluidEQ knows it by in another player.
 */

import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';
import { SoundAgentRequest } from 'renderer/soundChat/SoundAgentHowTo';
import { buildSongIdentity } from 'common/songIdentity';
import { playingPinOf } from 'common/soundChat/soundPlaying';

jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string, vars?: Record<string, string>) => vars?.text ?? key,
  }),
}));

const NOTE = `song-${'a'.repeat(24)}`;

const pinOf = (source: 'karaoke' | 'media', key: string) => {
  const identity = buildSongIdentity(source, key, 'A Song', 'A Singer');
  if (!identity) {
    throw new Error('no identity');
  }
  return playingPinOf(identity);
};

const withMain = (soundRequestForAi?: (text: string) => Promise<string>) =>
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: { ipcRenderer: { soundRequestForAi } },
  });

const request = () => screen.getByRole('button');

it('names a song another program played, with no id', () => {
  withMain();
  render(
    <SoundAgentRequest pin={pinOf('media', 'https://example.com/watch')} />,
  );
  expect(request()).toHaveTextContent('@playing "A Song - A Singer"');
  expect(request()).not.toHaveTextContent('id:');
  expect(request()).toBeEnabled();
});

it('has main’s note for a Karaoke song, and is not to be copied before', async () => {
  const pin = pinOf('karaoke', 'a song-1-2');
  let answer: ((text: string) => void) | undefined;
  const asked: string[] = [];
  withMain((text) => {
    asked.push(text);
    return new Promise((resolve) => {
      answer = resolve;
    });
  });
  render(<SoundAgentRequest pin={pin} />);
  expect(request()).toBeDisabled();
  expect(document.body.innerHTML).not.toContain(pin.id);
  expect(asked).toHaveLength(1);
  expect(asked[0]).toContain(pin.id);
  await act(async () => answer?.(asked[0].replace(pin.id ?? '', NOTE)));
  expect(request()).toBeEnabled();
  expect(request()).toHaveTextContent(`id:${NOTE}`);
  expect(document.body.innerHTML).not.toContain(pin.id);
});

it('names a Karaoke song alone where main gives no note', async () => {
  const pin = pinOf('karaoke', 'a song-1-2');
  withMain();
  render(<SoundAgentRequest pin={pin} />);
  await act(async () => undefined);
  expect(request()).toBeEnabled();
  expect(request()).toHaveTextContent('@karaoke "A Song - A Singer"');
  expect(request()).not.toHaveTextContent('id:');
});

it('keeps the id of a Library song, which says nothing', () => {
  withMain();
  render(
    <SoundAgentRequest
      pin={{ kind: 'library', name: 'A Song', id: '0123456789abcdef' }}
    />,
  );
  expect(request()).toHaveTextContent('id:0123456789abcdef');
});
