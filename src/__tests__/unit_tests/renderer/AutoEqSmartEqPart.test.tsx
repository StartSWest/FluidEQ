/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { useNowPlayingIdentity } from 'renderer/audio/nowPlayingIdentity';
import AutoEqSmartEqPart from 'renderer/eq/autoEq/AutoEqSmartEqPart';
import { readSmartEq, setSmartRun } from 'renderer/soundChat/smartEqStore';
import {
  closeSoundChat,
  readSoundChat,
} from 'renderer/soundChat/soundChatStore';
import { endTuneDust, tuneDustOnGraph } from 'renderer/soundChat/tuneDust';

/**
 * Smart EQ's part of Auto EQ's panel: it names the Library song that plays
 * and makes a preset for it, watched on the graph where one is out and in
 * the pane where none is. With no Library song there is nothing to measure.
 */

jest.mock('electron-log/renderer', () => ({ error: jest.fn() }));
jest.mock('renderer/audio/nowPlayingIdentity');
jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const mockNow = useNowPlayingIdentity as jest.Mock;

const LIBRARY_SONG = {
  isPlaying: true,
  identity: {
    key: 'library:t7',
    title: 'Boogie Wonderland',
    artist: 'Earth, Wind & Fire',
    source: 'library',
    albumKey: 'i am|earth, wind & fire',
  },
};

const key = (name: string) => screen.getByRole('button', { name });

afterEach(() => {
  cleanup();
  act(() => {
    setSmartRun(undefined);
    closeSoundChat();
    endTuneDust();
  });
});

it('names the Library song that plays, and its keys are on', () => {
  mockNow.mockReturnValue(LIBRARY_SONG);
  render(<AutoEqSmartEqPart onLeave={jest.fn()} />);
  expect(screen.getByText('Boogie Wonderland')).toBeInTheDocument();
  expect(screen.getByText('Earth, Wind & Fire')).toBeInTheDocument();
  expect(key('smartPreset.auto.make')).toBeEnabled();
  expect(key('smartPreset.auto.album')).toBeEnabled();
  expect(key('soundChat.title')).toBeEnabled();
});

it.each([
  ['nothing plays', { isPlaying: false, identity: undefined }],
  ['the song is paused', { ...LIBRARY_SONG, isPlaying: false }],
  [
    'another program plays the song',
    {
      isPlaying: true,
      identity: { key: 'smtc:x', title: 'Elsewhere', source: 'system' },
    },
  ],
])('has nothing to measure while %s, and says what would', (_name, now) => {
  mockNow.mockReturnValue(now);
  render(<AutoEqSmartEqPart onLeave={jest.fn()} />);
  expect(screen.getByText('smartPreset.empty.playingNone')).toBeInTheDocument();
  expect(key('smartPreset.auto.make')).toBeDisabled();
  expect(key('smartPreset.auto.album')).toBeDisabled();
  // The chat needs no file.
  expect(key('soundChat.title')).toBeEnabled();
});

it('makes the preset in the pane at once where no graph is out to watch it on', () => {
  mockNow.mockReturnValue(LIBRARY_SONG);
  const onLeave = jest.fn();
  render(<AutoEqSmartEqPart onLeave={onLeave} />);
  const { asked } = readSmartEq();
  act(() => {
    fireEvent.click(key('smartPreset.auto.make'));
  });
  expect(onLeave).toHaveBeenCalledTimes(1);
  expect(readSmartEq().asked).toBe(asked + 1);
  expect(readSmartEq().ask).toEqual({
    what: 'new',
    subject: {
      reference: { kind: 'song', id: 't7' },
      name: 'Boogie Wonderland - Earth, Wind & Fire',
    },
  });
  expect(readSoundChat().open).toBe(true);
});

it('leaves the pane shut over a graph that draws the measuring', () => {
  mockNow.mockReturnValue(LIBRARY_SONG);
  const off = tuneDustOnGraph.subscribe(() => undefined);
  render(<AutoEqSmartEqPart onLeave={jest.fn()} />);
  act(() => {
    fireEvent.click(key('smartPreset.auto.make'));
  });
  expect(readSmartEq().ask).toMatchObject({ what: 'new', land: true });
  expect(readSoundChat().open).toBe(false);
  off();
});

it('opens the chat on its own side for Tune with AI', () => {
  mockNow.mockReturnValue({ isPlaying: false, identity: undefined });
  render(<AutoEqSmartEqPart onLeave={jest.fn()} />);
  act(() => {
    fireEvent.click(key('soundChat.title'));
  });
  expect(readSmartEq().mode).toBe('ai');
  expect(readSoundChat().open).toBe(true);
});
