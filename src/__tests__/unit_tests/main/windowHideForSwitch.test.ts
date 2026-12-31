/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The window taken off the screen by main for a switch asked in the tray's
 * menu while it was out of sight. Opening it is part of the switch and shows
 * nothing; a listener who restores it again is asking to see it.
 */
import { EventEmitter } from 'events';
import type { BrowserWindow } from 'electron';
import { WINDOW_REVEAL_CHANNEL } from 'common/windowMode';
import { registerWindowIpc } from 'main/ipc/window';
import type { TWindowModes } from 'main/windowMode';

const handlers = new Map<string, (...args: unknown[]) => unknown>();
const cloak = jest.fn((_win: unknown, _reason: string, isOn: boolean) => isOn);
jest.mock('electron', () => ({
  ipcMain: {
    handle: (name: string, handler: (...args: unknown[]) => unknown) =>
      handlers.set(name, handler),
    on: (name: string, handler: (...args: unknown[]) => unknown) =>
      handlers.set(name, handler),
    removeListener: jest.fn(),
  },
}));
jest.mock('main/tray', () => ({ setTrayLocale: jest.fn() }));
jest.mock('main/outsideOrnaments', () => ({
  createOutsideOrnaments: () => ({ place: jest.fn(), wear: jest.fn() }),
}));
jest.mock('main/windowBackdrop', () => ({ setWindowFloor: jest.fn() }));
jest.mock('main/processPriority', () => jest.fn());
jest.mock('main/pageSweep', () => jest.fn());
jest.mock('main/windowCloak', () => ({
  cloakWindow: (win: unknown, reason: string, isOn: boolean) =>
    cloak(win, reason, isOn),
  isWindowCloaked: () => false,
  watchWindowCloak: jest.fn(),
}));

const setMode = jest.fn(async (_win: unknown, mode: string) => mode);
const setUp = (isMinimized: boolean) => {
  handlers.clear();
  cloak.mockClear();
  const contents = new EventEmitter();
  const win = Object.assign(new EventEmitter(), {
    webContents: contents,
    isDestroyed: () => false,
    isMinimized: () => isMinimized,
  });
  const ipc = registerWindowIpc({
    getMainWindow: () => win as unknown as BrowserWindow,
    sendWindowState: jest.fn(),
    getWindowState: jest.fn(),
    windowModes: { mode: () => 'app', setMode } as unknown as TWindowModes,
  });
  return { win, contents, ...ipc };
};
const shown = () => cloak.mock.calls.filter(([, , isOn]) => !isOn).length;

describe('the window off the screen for a switch asked outside it', () => {
  it('stays off through the restore that opens it, and shows at the next', () => {
    const { win, hideForSwitch } = setUp(true);
    hideForSwitch();
    win.emit('restore');
    expect(shown()).toBe(0);
    win.emit('restore');
    expect(shown()).toBe(1);
  });

  it('shows at the first restore when it was not minimised', () => {
    const { win, hideForSwitch } = setUp(false);
    hideForSwitch();
    win.emit('restore');
    expect(shown()).toBe(1);
  });

  it('is shown by its page, and by no other', () => {
    const { contents, hideForSwitch } = setUp(true);
    hideForSwitch();
    const reveal = handlers.get(WINDOW_REVEAL_CHANNEL);
    reveal?.({ sender: new EventEmitter() });
    expect(shown()).toBe(0);
    reveal?.({ sender: contents });
    expect(shown()).toBe(1);
  });

  it('says when the switch has given the window its size', async () => {
    const { nextSwitch } = setUp(false);
    const switched = nextSwitch();
    await expect(handlers.get('window-set-mode')?.({}, 'player')).resolves.toBe(
      'player',
    );
    await expect(switched).resolves.toBeUndefined();
  });
});
