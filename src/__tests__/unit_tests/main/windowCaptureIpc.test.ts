/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { clipboard, ipcMain, type BrowserWindow } from 'electron';
import log from 'electron-log';
import {
  WINDOW_CAPTURE_COPY,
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
  clipboard: { write: jest.fn(() => Promise.resolve()) },
  ClipboardItem: jest.fn((items: Record<string, Blob>) => ({ items })),
}));
jest.mock('electron-log', () => ({
  __esModule: true,
  default: { warn: jest.fn() },
}));

const picture = {
  isEmpty: jest.fn(() => false),
  getSize: () => ({ width: 2560, height: 1392 }),
  resize: jest.fn(() => ({ toDataURL: () => 'data:small' })),
  toDataURL: () => 'data:large',
  toPNG: () => Buffer.from('the png'),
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

/** What was last put on the clipboard, by its kind and what is in it. */
const copied = async () => {
  const [items] = jest.mocked(clipboard.write).mock.calls[0] as unknown as [
    { items: Record<string, Blob> }[],
  ];
  const [[kind, blob]] = Object.entries(items[0].items);
  const text = Buffer.from(await blob.arrayBuffer()).toString();
  return `${kind}: ${text}`;
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(clipboard.write).mockResolvedValue(undefined);
  picture.isEmpty.mockReturnValue(false);
  registerWindowCaptureIpc(() => window);
});

it('answers that it is taken before anything is done with it', async () => {
  expect(await answer(WINDOW_CAPTURE_TAKE)).toBe(true);
  expect(clipboard.write).not.toHaveBeenCalled();
  expect(picture.resize).not.toHaveBeenCalled();

  expect(await answer(WINDOW_CAPTURE_PREVIEW)).toEqual({
    preview: 'data:small',
    width: 2560,
    height: 1392,
  });
  expect(await copied()).toBe('image/png: the png');
});

it('puts the picture on the clipboard again when it is asked to', async () => {
  await answer(WINDOW_CAPTURE_TAKE);
  expect(clipboard.write).not.toHaveBeenCalled();
  expect(await answer(WINDOW_CAPTURE_COPY)).toBe(true);
  expect(await copied()).toBe('image/png: the png');
});

it('shows the picture when the clipboard is refused, and says that it was not copied', async () => {
  await answer(WINDOW_CAPTURE_TAKE);
  jest.mocked(clipboard.write).mockRejectedValue(new Error('held'));
  expect(await answer(WINDOW_CAPTURE_PREVIEW)).toMatchObject({
    preview: 'data:small',
  });
  expect(await answer(WINDOW_CAPTURE_COPY)).toBe(false);
  expect(log.warn).toHaveBeenCalledTimes(2);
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
