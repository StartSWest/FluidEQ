/**
 * @jest-environment node
 */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The question between the window that asks it and the card on the desktop
 * (`main/ipc/outOfSight.ts`): only the app's own window asks or takes it
 * back, with the figure of its own page, and the answer goes to that window.
 */

import type { BrowserWindow, WebContents } from 'electron';
import {
  OUT_OF_SIGHT_ANSWER_CHANNEL,
  OUT_OF_SIGHT_ASK_CHANNEL,
  OUT_OF_SIGHT_CLOSE_CHANNEL,
} from '../../../common/outOfSight';

const mockMessages = new Map<string, (...args: unknown[]) => unknown>();
const mockAsk = jest.fn();
const mockClose = jest.fn();
let mockAnswer: (player: string, answer: string) => void = () => {};

jest.mock('../../../main/ipc/windowMessages', () => ({
  __esModule: true,
  default: (channel: string, listener: (...args: unknown[]) => unknown) => {
    mockMessages.set(channel, listener);
    return () => mockMessages.delete(channel);
  },
}));
jest.mock('../../../main/awayCard', () => ({
  createAwayCard: ({
    onAnswer,
  }: {
    onAnswer: (player: string, answer: string) => void;
  }) => {
    mockAnswer = onAnswer;
    return { ask: mockAsk, close: mockClose };
  },
}));

// eslint-disable-next-line import/first -- the boundaries are installed first
import { registerOutOfSightIpc } from '../../../main/ipc/outOfSight';

const CARD = {
  player: 'video',
  what: 'Online Media · FluidEQ is out of sight',
  title: 'The video keeps playing',
  detail: 'The window stays in memory: {mb} MB.',
  keep: 'Keep playing',
  free: 'Stop and free {mb} MB',
  always: 'Don’t ask me again',
  foot: 'Change it any time in the menu.',
  close: 'Close',
};

const setUp = () => {
  mockMessages.clear();
  mockAsk.mockClear();
  mockClose.mockClear();
  const page = { send: jest.fn(), isDestroyed: () => false };
  let window: BrowserWindow | null = {
    webContents: page,
    isDestroyed: () => false,
  } as unknown as BrowserWindow;
  const megabytesOf = jest.fn((_page: WebContents) => 640);
  registerOutOfSightIpc({
    getMainWindow: () => window,
    megabytesOf,
    colours: () => ({ accent: '#00e5cf' }),
  });
  return {
    page,
    megabytesOf,
    closeWindow: () => {
      window = null;
    },
    ask: (sender: unknown, said: unknown) =>
      mockMessages.get(OUT_OF_SIGHT_ASK_CHANNEL)?.({ sender }, [said]),
    takeBack: (sender: unknown) =>
      mockMessages.get(OUT_OF_SIGHT_CLOSE_CHANNEL)?.({ sender }, []),
  };
};

it('draws the question the app’s window asks, with its page’s figure and its colours', () => {
  const { page, megabytesOf, ask } = setUp();
  ask(page, CARD);
  expect(megabytesOf).toHaveBeenCalledWith(page);
  expect(mockAsk.mock.calls).toEqual([
    [{ card: CARD, megabytes: 640, colours: { accent: '#00e5cf' } }],
  ]);
});

it('draws nothing for another page, nor for what is not a question', () => {
  const { page, ask } = setUp();
  ask({}, CARD);
  ask(page, { ...CARD, player: 'library' });
  ask(page, 'keep playing?');
  expect(mockAsk).not.toHaveBeenCalled();
  // Control: the same window, the whole question.
  ask(page, CARD);
  expect(mockAsk).toHaveBeenCalledTimes(1);
});

it('takes the card away when the app’s window takes the question back, and for nobody else', () => {
  const { page, takeBack } = setUp();
  takeBack({});
  expect(mockClose).not.toHaveBeenCalled();
  takeBack(page);
  expect(mockClose).toHaveBeenCalledTimes(1);
});

it('gives the answer to the app’s window, and to nobody once it is gone', () => {
  const { page, closeWindow } = setUp();
  mockAnswer('video', 'free');
  expect(page.send.mock.calls).toEqual([
    [OUT_OF_SIGHT_ANSWER_CHANNEL, 'video', 'free'],
  ]);
  closeWindow();
  mockAnswer('video', 'keep');
  expect(page.send).toHaveBeenCalledTimes(1);
});
