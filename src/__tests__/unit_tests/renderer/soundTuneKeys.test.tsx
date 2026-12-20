/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The way back to Tune with AI beside the Library, and what it says of the
 * work going on behind it (Ivan, 2026-12-11: "a button next to up next for
 * opening it back", "a working indicator in the button"); and what was kept,
 * said only until the next thing is asked for.
 */

import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { IStudioChat } from 'common/studioChat';
import LibraryTuneChip from 'renderer/library/LibraryTuneChip';
import { setSmartMode, setSmartRun } from 'renderer/soundChat/smartEqStore';
import {
  closeSoundChat,
  forgetSoundSaved,
  noteSoundSaved,
  openSoundChat,
  readSoundChat,
} from 'renderer/soundChat/soundChatStore';
import useKeptSaid from 'renderer/soundChat/useKeptSaid';
import {
  resetStudioChatStore,
  watchStudioChat,
} from 'renderer/studio/chat/studioChatStore';

jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ locale: 'en', t: (key: string) => key }),
}));

let hearEntry: ((change: unknown) => void) | undefined;

beforeEach(() => {
  resetStudioChatStore();
  closeSoundChat();
  setSmartRun(undefined);
  setSmartMode('ai');
  forgetSoundSaved();
  (window as unknown as { electron: unknown }).electron = {
    ipcRenderer: {
      onStudioChatEntry: (listener: (change: unknown) => void) => {
        hearEntry = listener;
        return () => undefined;
      },
    },
  };
  watchStudioChat();
});

const chatSays = (busy: boolean) =>
  act(() =>
    hearEntry?.({
      projectId: 'fluideq:sound',
      busy,
      entry: {
        kind: 'claude',
        id: 'c1',
        text: '',
        steps: [],
        state: busy ? 'working' : 'done',
      },
    }),
  );

const key = () => screen.getByRole('button');

describe("the Library's key to tuning", () => {
  it('shuts the pane and brings it back', () => {
    openSoundChat();
    render(<LibraryTuneChip />);
    expect(key()).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(key());
    expect(readSoundChat().open).toBe(false);
    fireEvent.click(key());
    expect(readSoundChat().open).toBe(true);
  });

  it('says the chat is at work with the pane shut, then that it is done', () => {
    render(<LibraryTuneChip />);
    expect(key()).toHaveAccessibleName('soundChat.title');
    chatSays(true);
    expect(key()).toHaveAccessibleName(/soundChat\.key\.working/);
    expect(key().querySelector('.tune-mark')).toHaveClass('is-working');
    chatSays(false);
    expect(key()).toHaveAccessibleName(/soundChat\.key\.ready/);
  });

  it('says Smart EQ is at work, under its own name', () => {
    render(<LibraryTuneChip />);
    act(() => {
      setSmartMode('smart');
      setSmartRun({
        subject: { reference: { kind: 'song', id: 's' }, name: 'A song' },
        phase: 'measuring',
        retouch: {},
      });
    });
    expect(key()).toHaveAccessibleName(
      'smartPreset.title · soundChat.key.working',
    );
    act(() =>
      setSmartRun({
        subject: { reference: { kind: 'song', id: 's' }, name: 'A song' },
        phase: 'failed',
        retouch: {},
      }),
    );
    expect(key()).toHaveAccessibleName('smartPreset.title');
  });
});

function Kept({ chat }: { chat: IStudioChat | undefined }) {
  useKeptSaid(chat);
  return null;
}

const chatOf = (...ids: string[]) =>
  ({
    entries: ids.map((id) => ({ kind: 'me', id, text: id })),
  }) as unknown as IStudioChat;

describe('what a draft was kept as', () => {
  it('is said until the next message', () => {
    const { rerender } = render(<Kept chat={chatOf('m1')} />);
    act(() => noteSoundSaved('FROM ME TO YOU'));
    rerender(<Kept chat={chatOf('m1')} />);
    expect(readSoundChat().savedAs).toBe('FROM ME TO YOU');
    rerender(<Kept chat={chatOf('m1', 'm2')} />);
    expect(readSoundChat().savedAs).toBeUndefined();
  });

  it('goes with its conversation: a new one, or another come back to', () => {
    const { rerender } = render(<Kept chat={chatOf('m1')} />);
    act(() => noteSoundSaved('FROM ME TO YOU'));
    rerender(<Kept chat={chatOf()} />);
    expect(readSoundChat().savedAs).toBeUndefined();
  });

  it('stays as the pane comes back on the same conversation', () => {
    noteSoundSaved('FROM ME TO YOU');
    const { rerender } = render(<Kept chat={undefined} />);
    rerender(<Kept chat={chatOf('m1')} />);
    expect(readSoundChat().savedAs).toBe('FROM ME TO YOU');
  });
});
