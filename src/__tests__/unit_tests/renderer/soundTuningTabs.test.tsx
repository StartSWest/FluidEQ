/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Tunings side by side in the pane (Ivan, 2026-12-16: "it needs to show and
 * work parallel for different albums"): a tab per record, each draft kept
 * for the record of the tuning that made it, and a tuning waiting for the
 * output saying so, with Stop waiting.
 */

import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { SOUND_CHAT_KEY } from 'common/soundChat/soundChat';
import { soundChatKeyOf } from 'common/soundChat/soundChatKeys';
import { withPins, type ISoundPin } from 'common/soundChat/soundPins';
import type { IStudioChat } from 'common/studioChat';
import SoundOutputWait from 'renderer/soundChat/SoundOutputWait';
import { recordOfAsk } from 'renderer/soundChat/soundAskRecord';
import {
  SOUND_TABS_MOST,
  closeSoundTuning,
  readSoundChat,
  setSoundOutputTurn,
  showSoundTuning,
  soundTuningFor,
} from 'renderer/soundChat/soundChatStore';
import { albumPinOf } from 'renderer/soundChat/soundChatOpen';

jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string, values?: Record<string, string>) =>
      values ? `${key} ${JSON.stringify(values)}` : key,
  }),
}));

/** The conversation the pane shows, as the Studio chat's store holds it. */
let shownChat: IStudioChat | undefined;
jest.mock('renderer/studio/chat/studioChatStore', () => ({
  readStudioChat: () => shownChat,
}));

const cancel = jest.fn(async () => undefined);
beforeAll(() => {
  (window as unknown as { electron: unknown }).electron = {
    ipcRenderer: { soundChatCancel: cancel },
  };
});

const album = (n: number): ISoundPin =>
  albumPinOf({
    key: `album ${n}\u001fartist`,
    title: `Album ${n}`,
    artist: 'Artist',
  });
const keyOf = (pin: ISoundPin) => soundChatKeyOf({ kind: 'album', id: pin.id });

describe('a tab per record', () => {
  it('opens one tab for a record, and the same one when asked again', () => {
    const key = soundTuningFor(album(1));
    expect(key).toBe(keyOf(album(1)));
    soundTuningFor(album(1));
    expect(readSoundChat().tabs.map((tab) => tab.key)).toEqual([
      SOUND_CHAT_KEY,
      key,
    ]);
  });

  it('keeps a pin that names no record in the general tuning', () => {
    const before = readSoundChat().tabs.length;
    expect(soundTuningFor({ kind: 'genre', name: 'House' })).toBe(
      SOUND_CHAT_KEY,
    );
    expect(readSoundChat().tabs).toHaveLength(before);
  });

  it('shows a tab with its record on the box, and closing it shows the general one', () => {
    const key = keyOf(album(1));
    showSoundTuning(key);
    expect(readSoundChat().front).toBe(key);
    expect(readSoundChat().pins).toEqual([album(1)]);
    closeSoundTuning(key);
    expect(readSoundChat().front).toBe(SOUND_CHAT_KEY);
    expect(readSoundChat().tabs.map((tab) => tab.key)).toEqual([
      SOUND_CHAT_KEY,
    ]);
  });

  it('lets the oldest idle tab go past the most, never one at work', () => {
    const busy = keyOf(album(10));
    for (let n = 10; n < 10 + SOUND_TABS_MOST; n += 1) {
      soundTuningFor(album(n));
    }
    // Positive control: full, and nothing went yet.
    expect(readSoundChat().tabs).toHaveLength(SOUND_TABS_MOST + 1);
    soundTuningFor(album(99), (key) => key === busy);
    const keys = readSoundChat().tabs.map((tab) => tab.key);
    expect(keys).toHaveLength(SOUND_TABS_MOST + 1);
    // The oldest is at work and stays; the next oldest went.
    expect(keys).toContain(busy);
    expect(keys).not.toContain(keyOf(album(11)));
    expect(keys).toContain(keyOf(album(99)));
  });
});

describe('a draft is kept for the tuning that made it', () => {
  const albumA = album(20);
  const albumB = album(21);

  beforeAll(() => {
    soundTuningFor(albumA);
    soundTuningFor(albumB);
    // The pane shows A, whose reply runs on A's message.
    showSoundTuning(keyOf(albumA));
    shownChat = {
      projectId: keyOf(albumA),
      busy: true,
      entries: [{ kind: 'me', id: '1', text: withPins([albumA], 'Tune it') }],
    } as unknown as IStudioChat;
  });

  it("keeps B's draft for B while A is shown", () => {
    expect(recordOfAsk({ chat: keyOf(albumB) })).toMatchObject({
      kind: 'album',
      name: albumB.name,
    });
  });

  it("keeps A's own for A (control: the record is read per tuning)", () => {
    expect(recordOfAsk({ chat: keyOf(albumA) })).toMatchObject({
      kind: 'album',
      name: albumA.name,
    });
  });
});

describe('waiting for the output', () => {
  const holderPin = album(30);
  const waiterPin = album(31);
  const holder = {
    key: keyOf(holderPin),
    name: 'x',
    why: 'listening' as const,
  };

  beforeAll(() => {
    soundTuningFor(holderPin);
    soundTuningFor(waiterPin);
  });

  it('says who has the output in the waiting tuning, and stops waiting on a press', () => {
    act(() =>
      setSoundOutputTurn({
        holder,
        waiting: [{ key: keyOf(waiterPin), name: 'y', holder }],
      }),
    );
    render(<SoundOutputWait chat={keyOf(waiterPin)} />);
    expect(screen.getByRole('status')).toHaveTextContent(
      `soundChat.output.waitListen {"name":"${holderPin.name}"}`,
    );
    fireEvent.click(screen.getByText('soundChat.output.stop'));
    expect(cancel).toHaveBeenCalledWith(keyOf(waiterPin));
  });

  it('says nothing in a tuning that is not waiting', () => {
    render(<SoundOutputWait chat={keyOf(holderPin)} />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
