/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { clipboard, ipcMain, type BrowserWindow } from 'electron';
import {
  WINDOW_CAPTURE_DROP,
  WINDOW_CAPTURE_PREVIEW,
  WINDOW_CAPTURE_TAKE,
} from '../../../common/windowCapture';
import registerWindowCaptureIpc from '../../../main/ipc/windowCapture';

/**
 * The window's picture in two answers: that it is taken, at once, which is
 * what the window flashes on, and then the picture itself.
 */
jest.mock('electron', () => ({
  ipcMain: { handle: jest.fn(), removeHandler: jest.fn() },
  clipboard: { writeImage: jest.fn() },
}));

const picture = {
  isEmpty: jest.fn(() => false),
  getSize: () => ({ width: 2560, height: 1392 }),
  resize: jest.fn(() => ({ toDataURL: () => 'data:small' })),
  toDataURL: () => 'data:large',
};
const contents = {
  mainFrame: {},
  capturePage: jest.fn(() => Promise.resolve(picture)),
};
const window = {
  isDestroyed: () => false,
  webContents: contents,
} as unknown as BrowserWindow;
const own = { sender: contents, senderFrame: contents.mainFrame };

const answer = (channel: string, event: unknown = own) => {
  const found = jest
    .mocked(ipcMain.handle)
    .mock.calls.find(([name]) => name === channel);
  if (!found) {
    throw new Error(`nothing answers ${channel}`);
  }
  return found[1](event as Parameters<(typeof found)[1]>[0]);
};

beforeEach(() => {
  jest.clearAllMocks();
  picture.isEmpty.mockReturnValue(false);
  registerWindowCaptureIpc(() => window);
});

it('answers that it is taken before anything is done with it', async () => {
  expect(await answer(WINDOW_CAPTURE_TAKE)).toBe(true);
  expect(clipboard.writeImage).not.toHaveBeenCalled();
  expect(picture.resize).not.toHaveBeenCalled();

  expect(await answer(WINDOW_CAPTURE_PREVIEW)).toEqual({
    preview: 'data:small',
    width: 2560,
    height: 1392,
  });
  expect(clipboard.writeImage).toHaveBeenCalledWith(picture);
});

it('has no picture to show for one that is empty, was never taken, or was let go', async () => {
  expect(await answer(WINDOW_CAPTURE_PREVIEW)).toBe(false);
  picture.isEmpty.mockReturnValue(true);
  expect(await answer(WINDOW_CAPTURE_TAKE)).toBe(false);
  expect(await answer(WINDOW_CAPTURE_PREVIEW)).toBe(false);
  picture.isEmpty.mockReturnValue(false);
  await answer(WINDOW_CAPTURE_TAKE);
  await answer(WINDOW_CAPTURE_DROP);
  expect(await answer(WINDOW_CAPTURE_PREVIEW)).toBe(false);
});

it('answers the app’s own page alone', async () => {
  const other = { sender: {}, senderFrame: {} };
  expect(await answer(WINDOW_CAPTURE_TAKE, other)).toBe(false);
  await answer(WINDOW_CAPTURE_TAKE);
  expect(await answer(WINDOW_CAPTURE_PREVIEW, other)).toBe(false);
});
