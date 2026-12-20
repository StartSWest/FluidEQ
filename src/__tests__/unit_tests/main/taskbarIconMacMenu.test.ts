/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Tint app icon on a Mac reaches the menu FluidEQ draws on its menu bar icon
 * as well as the Dock (Ivan, 2026-12-20: "icon not tinted in the menu"). The
 * menu's mark is handed the drawings; the menu bar icon itself is handed no
 * file, because it stays the template macOS colours for its own bar.
 */
import type { BrowserWindow, IpcMainInvokeEvent } from 'electron';
import { TASKBAR_ICON_CHANNEL, TASKBAR_ICON_SIZES } from 'common/taskbarIcon';
import { registerTaskbarIconIpc } from 'main/taskbarIcon';

type THandler = (event: IpcMainInvokeEvent, request: unknown) => unknown;
const mockHandlers = new Map<string, THandler>();
const mockShowDockIcon = jest.fn();

jest.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, handler: THandler) =>
      mockHandlers.set(channel, handler),
    removeHandler: (channel: string) => mockHandlers.delete(channel),
  },
}));
jest.mock('main/dockIcon', () => ({
  showDockIcon: (request: unknown) => mockShowDockIcon(request),
}));

const drawings = TASKBAR_ICON_SIZES.map((size) => ({
  size,
  rgba: new Uint8Array(size * size * 4).fill(200),
}));

describe('a tinted icon on a Mac', () => {
  const realPlatform = process.platform;
  const contents = { mainFrame: {} };
  const window = {
    webContents: contents,
    isDestroyed: () => false,
    setIcon: jest.fn(),
  } as unknown as BrowserWindow;
  const onIcon = jest.fn();
  let dispose: () => void;

  const ask = (request: unknown) =>
    mockHandlers.get(TASKBAR_ICON_CHANNEL)?.(
      {
        sender: contents,
        senderFrame: contents.mainFrame,
      } as unknown as IpcMainInvokeEvent,
      request,
    );

  beforeEach(() => {
    jest.clearAllMocks();
    ({ dispose } = registerTaskbarIconIpc({
      userDataDir: '/nowhere',
      stockIconPath: '/nowhere/icon.png',
      getWindow: () => window,
      logger: { error: jest.fn() },
      onIcon,
    }));
  });
  afterEach(() => {
    dispose();
    Object.defineProperty(process, 'platform', { value: realPlatform });
  });

  it('gives the menu the drawings and the menu bar icon no file', async () => {
    Object.defineProperty(process, 'platform', { value: 'darwin' });
    await ask({ kind: 'drawn', images: drawings });
    expect(mockShowDockIcon).toHaveBeenCalledTimes(1);
    expect(onIcon).toHaveBeenCalledTimes(1);
    const [[handed]] = onIcon.mock.calls as [[{ file?: string }]];
    expect(handed).toEqual({ drawings });
    expect(handed.file).toBeUndefined();
    // Windows' window icon is not a Mac's to set.
    expect(window.setIcon).not.toHaveBeenCalled();
  });

  it('gives the menu its own mark back when the tint is switched off', async () => {
    Object.defineProperty(process, 'platform', { value: 'darwin' });
    await ask({ kind: 'stock' });
    expect(onIcon).toHaveBeenCalledWith(undefined);
  });

  // The control: a platform with neither a Dock nor this menu is told nothing.
  it('says nothing where there is no Dock', async () => {
    Object.defineProperty(process, 'platform', { value: 'linux' });
    await ask({ kind: 'drawn', images: drawings });
    expect(mockShowDockIcon).not.toHaveBeenCalled();
    expect(onIcon).not.toHaveBeenCalled();
  });
});
