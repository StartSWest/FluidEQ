/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { clipboard, ipcMain, type BrowserWindow } from 'electron';
import {
  CLIPBOARD_HAS_TEXT,
  CLIPBOARD_READ_TEXT,
} from '../../../common/clipboardText';
import registerClipboardTextIpc from '../../../main/ipc/clipboardText';

/**
 * The Paste buttons' two questions: whether there is text, by its kinds
 * alone, and the text itself, on a press. Both to the app's own page only.
 */
jest.mock('electron', () => ({
  ipcMain: { handle: jest.fn(), removeHandler: jest.fn() },
  clipboard: { has: jest.fn(), readText: jest.fn() },
}));

const contents = { mainFrame: {} };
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
  jest.mocked(clipboard.has).mockResolvedValue(true);
  jest.mocked(clipboard.readText).mockResolvedValue('copied');
  registerClipboardTextIpc(() => window);
});

it('says whether there is text without reading any', async () => {
  expect(await answer(CLIPBOARD_HAS_TEXT)).toBe(true);
  expect(clipboard.has).toHaveBeenCalledWith('text/plain');
  expect(clipboard.readText).not.toHaveBeenCalled();
  jest.mocked(clipboard.has).mockResolvedValue(false);
  expect(await answer(CLIPBOARD_HAS_TEXT)).toBe(false);
});

it('reads the text on a press', async () => {
  expect(await answer(CLIPBOARD_READ_TEXT)).toBe('copied');
});

it('reads a clipboard that refuses as an empty one', async () => {
  jest.mocked(clipboard.has).mockRejectedValue(new Error('held'));
  jest.mocked(clipboard.readText).mockRejectedValue(new Error('held'));
  expect(await answer(CLIPBOARD_HAS_TEXT)).toBe(false);
  expect(await answer(CLIPBOARD_READ_TEXT)).toBe('');
});

it('answers the app’s own page alone, and asks nothing for another', async () => {
  const other = { sender: {}, senderFrame: {} };
  const framed = { sender: contents, senderFrame: {} };
  expect(await answer(CLIPBOARD_HAS_TEXT, other)).toBe(false);
  expect(await answer(CLIPBOARD_READ_TEXT, other)).toBe('');
  expect(await answer(CLIPBOARD_READ_TEXT, framed)).toBe('');
  expect(clipboard.has).not.toHaveBeenCalled();
  expect(clipboard.readText).not.toHaveBeenCalled();
});
