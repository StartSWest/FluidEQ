/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Compact player opens down from its header when it appears, and from
 * the full app it appears out of a window that was cloaked while it changed
 * size. The opening is held while the document says the window cannot be
 * seen (`data-window-hidden`); played from the moment the column mounted, it
 * was over behind the cloak before anybody saw it.
 */

import {
  WINDOW_HIDE_FOR_SWITCH_CHANNEL,
  WINDOW_REVEAL_CHANNEL,
  WINDOW_SWITCH_CHANNEL,
} from 'common/windowMode';
import { renderHook } from '@testing-library/react';
import { setWindowMode, useWindowMode } from 'renderer/player/windowModeStore';

const root = document.documentElement;
const isMarked = () => root.hasAttribute('data-window-hidden');

let answer: { resolve: (mode: string) => void; reject: (error: Error) => void };
const sent: { channel: string; isMarked: boolean }[] = [];
let sweep: (() => Promise<boolean>) | undefined;
const heard = new Map<string, (...args: unknown[]) => void>();

beforeEach(() => {
  heard.clear();
  sent.length = 0;
  sweep = undefined;
  root.removeAttribute('data-window-hidden');
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      platform: 'win32',
      ipcRenderer: {
        sendMessage: (channel: string) =>
          sent.push({ channel, isMarked: isMarked() }),
        setWindowMode: () =>
          new Promise<string>((resolve, reject) => {
            answer = { resolve, reject };
          }),
        // A main from before `contentSize` gives nothing to wait on.
        getWindowState: () =>
          Promise.resolve({ mode: 'player', isPinned: false }),
        on: (channel: string, listener: (...args: unknown[]) => void) => {
          heard.set(channel, listener);
          return () => heard.delete(channel);
        },
        get sweepWindowPage() {
          return sweep;
        },
      },
    },
  });
});

describe('the window marked hidden for a switch', () => {
  it('is marked from before the cloak until the reveal has been asked', async () => {
    const switching = setWindowMode('player');
    expect(sent[0]).toEqual({
      channel: WINDOW_HIDE_FOR_SWITCH_CHANNEL,
      isMarked: true,
    });
    answer.resolve('player');
    // The switch resolves only once the reveal has been asked for.
    await switching;
    const reveal = sent.find((one) => one.channel === WINDOW_REVEAL_CHANNEL);
    expect(reveal?.isMarked).toBe(true);
    expect(isMarked()).toBe(false);
  });

  it("makes the tray menu's switch as its own: off the screen first", async () => {
    const { unmount } = renderHook(() => useWindowMode());
    const ask = heard.get(WINDOW_SWITCH_CHANNEL);
    ask?.('elsewhere');
    expect(sent).toEqual([]);
    ask?.('player');
    expect(sent).toEqual([
      { channel: WINDOW_HIDE_FOR_SWITCH_CHANNEL, isMarked: true },
    ]);
    unmount();
    expect(heard.size).toBe(0);
  });

  it('has what the app let go of collected before the player is shown', async () => {
    let collected: (isDone: boolean) => void = () => undefined;
    let isAsked: () => void = () => undefined;
    const asked = new Promise<void>((resolve) => {
      isAsked = resolve;
    });
    sweep = () => {
      sent.push({ channel: 'sweep', isMarked: isMarked() });
      isAsked();
      return new Promise((resolve) => {
        collected = resolve;
      });
    };
    const switching = setWindowMode('player');
    answer.resolve('player');
    await asked;
    // Asked with the window off the screen, and still off it until answered.
    expect(sent.map(({ channel }) => channel)).toEqual([
      WINDOW_HIDE_FOR_SWITCH_CHANNEL,
      'sweep',
    ]);
    expect(isMarked()).toBe(true);
    collected(true);
    await switching;
    expect(sent.map(({ channel }) => channel)).toEqual([
      WINDOW_HIDE_FOR_SWITCH_CHANNEL,
      'sweep',
      WINDOW_REVEAL_CHANNEL,
    ]);
  });

  it('shows the player all the same when nothing could be collected', async () => {
    sweep = () => Promise.reject(new Error('no such handler'));
    const switching = setWindowMode('player');
    answer.resolve('player');
    await switching;
    expect(sent.map(({ channel }) => channel)).toContain(WINDOW_REVEAL_CHANNEL);
  });

  it('asks for nothing on the way back to the app', async () => {
    const asked = jest.fn(() => Promise.resolve(true));
    sweep = asked;
    const switching = setWindowMode('app');
    answer.resolve('app');
    await switching;
    expect(asked).not.toHaveBeenCalled();
  });

  it('lets go of the mark when the switch is refused', async () => {
    const switching = setWindowMode('player');
    answer.reject(new Error('full screen'));
    await expect(switching).rejects.toThrow('full screen');
    expect(isMarked()).toBe(false);
  });
});
