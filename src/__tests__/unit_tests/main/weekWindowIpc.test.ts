/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ipcMain, type BrowserWindow } from 'electron';
import {
  USUAL_WINDOW_KEEP,
  USUAL_WINDOW_READ,
  WEEK_WINDOW_DROP,
  WEEK_WINDOW_KEEP,
  WEEK_WINDOW_MAX_CHARS,
  WEEK_WINDOW_NOW,
  WEEK_WINDOW_READ,
} from '../../../common/weekWindow';
import registerWeekWindowIpc from '../../../main/ipc/weekWindow';

/** The window dressed in the free week, kept on this computer alone. */

jest.mock('electron', () => ({
  ipcMain: { handle: jest.fn(), removeHandler: jest.fn() },
}));

const ME = '11111111-2222-4333-8444-555555555555';
const OTHER = '99999999-2222-4333-8444-555555555555';
const handlers = new Map<
  string,
  (event: unknown, ...rest: unknown[]) => unknown
>();
const picture = (width: number, isEmpty = false) => ({
  isEmpty: () => isEmpty,
  getSize: () => ({ width, height: width / 2 }),
  resize: ({ width: to }: { width: number }) => picture(to),
  toJPEG: () => Buffer.from(`w${width}`),
});

let folder: string;
let file: string;
let page: { capturePage: jest.Mock; mainFrame: object };
let isMinimized = false;

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), 'week-window-'));
  file = path.join(folder, 'week-window.json');
  isMinimized = false;
  page = {
    capturePage: jest.fn(async () => picture(3000)),
    mainFrame: {},
  };
  jest.mocked(ipcMain.handle).mockImplementation((name, handler) => {
    handlers.set(name, handler as never);
  });
  registerWeekWindowIpc({
    getMainWindow: () =>
      ({
        isDestroyed: () => false,
        isMinimized: () => isMinimized,
        isVisible: () => true,
        webContents: page,
      }) as unknown as BrowserWindow,
    file,
    usualFile: path.join(folder, 'usual-window.json'),
    logger: { warn: jest.fn() },
  });
});

afterEach(() => rmSync(folder, { recursive: true, force: true }));

const ask = (name: string, ...rest: unknown[]) =>
  handlers.get(name)?.({ sender: page, senderFrame: page.mainFrame }, ...rest);

describe('the kept window', () => {
  it('is kept no wider than it is shown, and read back by its account', async () => {
    await expect(ask(WEEK_WINDOW_KEEP, ME)).resolves.toBe(true);
    await expect(ask(WEEK_WINDOW_READ, ME)).resolves.toEqual({
      picture: `data:image/jpeg;base64,${Buffer.from('w1520').toString('base64')}`,
      width: 1520,
      height: 760,
    });
  });

  it('is never another account’s', async () => {
    await ask(WEEK_WINDOW_KEEP, ME);
    await expect(ask(WEEK_WINDOW_READ, OTHER)).resolves.toBe(false);
  });

  it('keeps the last one when the window is put away', async () => {
    await ask(WEEK_WINDOW_KEEP, ME);
    const before = readFileSync(file, 'utf8');
    isMinimized = true;
    await expect(ask(WEEK_WINDOW_KEEP, ME)).resolves.toBe(false);
    expect(readFileSync(file, 'utf8')).toBe(before);
  });

  it('answers the app’s own page alone, for an account that reads as one', async () => {
    const stranger = { sender: {}, senderFrame: {} };
    await expect(handlers.get(WEEK_WINDOW_NOW)?.(stranger)).resolves.toBe(
      false,
    );
    await expect(ask(WEEK_WINDOW_KEEP, '../../x')).resolves.toBe(false);
    expect(page.capturePage).not.toHaveBeenCalled();
  });

  it('is gone once dropped', async () => {
    await ask(WEEK_WINDOW_KEEP, ME);
    await ask(WEEK_WINDOW_DROP);
    await expect(ask(WEEK_WINDOW_READ, ME)).resolves.toBe(false);
  });
});

describe('the window from before the week', () => {
  const USUAL = {
    picture: 'data:image/jpeg;base64,dXN1YWw=',
    width: 1240,
    height: 800,
  };

  it('is kept as the page hands it over, beside the other and apart from it', async () => {
    await ask(WEEK_WINDOW_KEEP, ME);
    expect(await ask(USUAL_WINDOW_KEEP, ME, USUAL)).toBe(true);
    await expect(ask(USUAL_WINDOW_READ, ME)).resolves.toEqual(USUAL);
    await expect(ask(WEEK_WINDOW_READ, ME)).resolves.toMatchObject({
      width: 1520,
    });
    await expect(ask(USUAL_WINDOW_READ, OTHER)).resolves.toBe(false);
  });

  it.each([
    ['nothing', undefined],
    ['another kind of file', { ...USUAL, picture: 'data:text/html,hi' }],
    ['a picture of no size', { ...USUAL, width: 0 }],
    [
      'more than a window weighs',
      {
        ...USUAL,
        picture: USUAL.picture.padEnd(WEEK_WINDOW_MAX_CHARS + 1, 'A'),
      },
    ],
  ])('is not kept from %s', async (_what, shown) => {
    expect(await ask(USUAL_WINDOW_KEEP, ME, shown)).toBe(false);
    await expect(ask(USUAL_WINDOW_READ, ME)).resolves.toBe(false);
  });

  it('is taken from the app’s own page alone', () => {
    const stranger = { sender: {}, senderFrame: {} };
    expect(handlers.get(USUAL_WINDOW_KEEP)?.(stranger, ME, USUAL)).toBe(false);
  });

  it('goes with the week', async () => {
    await ask(USUAL_WINDOW_KEEP, ME, USUAL);
    await ask(WEEK_WINDOW_DROP);
    await expect(ask(USUAL_WINDOW_READ, ME)).resolves.toBe(false);
  });
});
