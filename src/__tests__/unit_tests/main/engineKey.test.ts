/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The on/off key: FluidEQ's for as long as FluidEQ runs, held by the sound
 * core where it runs and by this process where it does not, and held again
 * by this process the moment a core is lost. It was a window's, held when
 * one opened and let go when it closed.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { globalShortcut, type BrowserWindow } from 'electron';
import {
  ENGINE_KEY_GET,
  ENGINE_KEY_SET,
  type IHotKey,
} from '../../../common/engineKey';
import installEngineKey, { resetEngineKey } from '../../../main/engineKey';
import type { ISoundCoreLink } from '../../../main/soundCore/coreProcess';

let mockFolder: string;
const mockHandlers = new Map<string, (...args: unknown[]) => unknown>();

jest.mock('electron', () => ({
  app: { getPath: () => mockFolder },
  globalShortcut: { register: jest.fn(() => true), unregister: jest.fn() },
  ipcMain: {
    handle: (channel: string, handler: (...args: unknown[]) => unknown) =>
      mockHandlers.set(channel, handler),
    removeHandler: (channel: string) => mockHandlers.delete(channel),
  },
}));

const createWindow = () => ({
  isDestroyed: () => false,
  webContents: { mainFrame: {}, isDestroyed: () => false },
});

/** The sound core as main sees it: asked for keys, and saying presses. */
const aCore = (taken: IHotKey[] = [], holdsKeys = true) => {
  const asked: [string, IHotKey | undefined][] = [];
  const pressListeners: ((name: string) => void)[] = [];
  const lostListeners: (() => void)[] = [];
  const link: ISoundCoreLink = {
    pid: 9,
    holdsEngineLine: true,
    holdsKeys,
    setRecipe: () => undefined,
    onEngineLineTaken: () => undefined,
    holdKey: async (name, hotKey) => {
      asked.push([name, hotKey]);
      return (
        hotKey !== undefined &&
        !taken.some(
          (each) =>
            each.key === hotKey.key && each.modifiers === hotKey.modifiers,
        )
      );
    },
    onKeyPressed: (listener) => pressListeners.push(listener),
    onLost: (listener) => lostListeners.push(listener),
  };
  return {
    link,
    asked,
    press: (name: string) => pressListeners.forEach((each) => each(name)),
    lose: () => lostListeners.forEach((each) => each()),
  };
};

const saved = () => path.join(mockFolder, 'engine-key.json');
const F13: IHotKey = { modifiers: 0, key: 0x7c };
const CONTROL_SHIFT_E: IHotKey = { modifiers: 6, key: 0x45 };

/** What the window's page asks, as the window's own page. */
const fromWindow = (window: ReturnType<typeof createWindow>) => ({
  sender: window.webContents,
  senderFrame: window.webContents.mainFrame,
});

const install = (core?: ReturnType<typeof aCore>, isQuitting = false) => {
  const window = createWindow();
  const onPress = jest.fn();
  installEngineKey({
    getWindow: () => window as unknown as BrowserWindow,
    core: core?.link,
    onPress,
    isQuitting: () => isQuitting,
  });
  const ask = (channel: string, ...args: unknown[]) =>
    mockHandlers.get(channel)?.(fromWindow(window), ...args);
  return { window, onPress, ask };
};

beforeEach(() => {
  mockFolder = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-key-'));
  fs.writeFileSync(saved(), JSON.stringify({ accelerator: 'F13' }));
  jest.mocked(globalShortcut.register).mockClear();
  jest.mocked(globalShortcut.register).mockImplementation(() => true);
  jest.mocked(globalShortcut.unregister).mockClear();
  mockHandlers.clear();
});

afterEach(() => {
  fs.rmSync(mockFolder, { recursive: true, force: true });
});

describe('the on/off key with the sound core', () => {
  it('is held by the core from the saved choice, and never by this process', async () => {
    const core = aCore();
    const { ask } = install(core);

    expect(await ask(ENGINE_KEY_GET)).toBe('F13');
    expect(core.asked).toEqual([['power', F13]]);
    expect(globalShortcut.register).not.toHaveBeenCalled();
  });

  it('is pressed when the core says its key was, and only its key', async () => {
    const core = aCore();
    const { ask, onPress } = install(core);
    await ask(ENGINE_KEY_GET);

    core.press('other');
    expect(onPress).not.toHaveBeenCalled();
    core.press('power');
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('holds a new key through the core, and keeps it for the next launch', async () => {
    const core = aCore();
    const { ask } = install(core);

    expect(await ask(ENGINE_KEY_SET, 'Control+Shift+E')).toEqual({
      ok: true,
      accelerator: 'Control+Shift+E',
    });

    expect(core.asked).toEqual([
      ['power', F13],
      ['power', CONTROL_SHIFT_E],
    ]);
    expect(await ask(ENGINE_KEY_GET)).toBe('Control+Shift+E');
    expect(JSON.parse(fs.readFileSync(saved(), 'utf8'))).toEqual({
      accelerator: 'Control+Shift+E',
    });
  });

  it('keeps the old key, held again, when another program has the new one', async () => {
    const core = aCore([CONTROL_SHIFT_E]);
    const { ask } = install(core);

    expect(await ask(ENGINE_KEY_SET, 'Control+Shift+E')).toEqual({
      ok: false,
      problem: 'taken',
    });

    // Asking for the new one let the old one go: it is asked for again.
    expect(core.asked).toEqual([
      ['power', F13],
      ['power', CONTROL_SHIFT_E],
      ['power', F13],
    ]);
    expect(await ask(ENGINE_KEY_GET)).toBe('F13');
    expect(JSON.parse(fs.readFileSync(saved(), 'utf8'))).toEqual({
      accelerator: 'F13',
    });
  });

  it('never sends the core a key that cannot be the on/off key', async () => {
    const core = aCore();
    const { ask } = install(core);

    expect(await ask(ENGINE_KEY_SET, 'E')).toEqual({
      ok: false,
      problem: 'modifier',
    });
    expect(await ask(ENGINE_KEY_SET, 42)).toEqual({
      ok: false,
      problem: 'invalid',
    });
    expect(core.asked).toEqual([['power', F13]]);
  });

  it('is held by this process, the same key, from the moment the core is lost', async () => {
    const core = aCore();
    const { ask, onPress } = install(core);
    await ask(ENGINE_KEY_GET);

    core.lose();

    expect(await ask(ENGINE_KEY_GET)).toBe('F13');
    expect(globalShortcut.register).toHaveBeenCalledWith(
      'F13',
      expect.any(Function),
    );
    // And a press of it is still the press.
    const [[, pressed]] = jest.mocked(globalShortcut.register).mock.calls;
    pressed();
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('is held by this process with a core built before cores held keys', async () => {
    // Such a core never answers an ask for a key: asked, the key and the
    // window's question about it would wait for ever.
    const core = aCore([], false);
    const { ask } = install(core);

    expect(await ask(ENGINE_KEY_GET)).toBe('F13');
    expect(core.asked).toEqual([]);
    expect(globalShortcut.register).toHaveBeenCalledWith(
      'F13',
      expect.any(Function),
    );
  });

  it('takes nothing over when the core goes because FluidEQ is quitting', async () => {
    const core = aCore();
    const { ask } = install(core, true);
    await ask(ENGINE_KEY_GET);

    core.lose();

    await ask(ENGINE_KEY_GET);
    expect(globalShortcut.register).not.toHaveBeenCalled();
  });
});

describe('the on/off key where the sound core does not run', () => {
  it('is held by this process from the saved choice', async () => {
    const { ask, onPress } = install();

    expect(await ask(ENGINE_KEY_GET)).toBe('F13');
    expect(globalShortcut.register).toHaveBeenCalledWith(
      'F13',
      expect.any(Function),
    );
    const [[, pressed]] = jest.mocked(globalShortcut.register).mock.calls;
    pressed();
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('says a key another program holds is taken, and holds the old one again', async () => {
    const { ask } = install();
    await ask(ENGINE_KEY_GET);
    jest
      .mocked(globalShortcut.register)
      .mockImplementation((accelerator) => accelerator !== 'Control+Shift+E');

    expect(await ask(ENGINE_KEY_SET, 'Control+Shift+E')).toEqual({
      ok: false,
      problem: 'taken',
    });
    expect(await ask(ENGINE_KEY_GET)).toBe('F13');
  });

  it('answers only the app’s own window', async () => {
    install();
    const stranger = { sender: {}, senderFrame: {} };

    expect(await mockHandlers.get(ENGINE_KEY_GET)?.(stranger)).toBe('');
    expect(
      await mockHandlers.get(ENGINE_KEY_SET)?.(stranger, 'Control+Shift+E'),
    ).toEqual({ ok: false, problem: 'invalid' });
    expect(JSON.parse(fs.readFileSync(saved(), 'utf8'))).toEqual({
      accelerator: 'F13',
    });
  });
});

describe('resetting the engine shortcut preference', () => {
  it('releases the active key and persists no shortcut before answering', async () => {
    const { ask, onPress } = install();
    await ask(ENGINE_KEY_GET);

    await resetEngineKey();

    expect(globalShortcut.unregister).toHaveBeenCalledWith('F13');
    expect(JSON.parse(fs.readFileSync(saved(), 'utf8'))).toEqual({
      accelerator: '',
    });
    expect(await ask(ENGINE_KEY_GET)).toBe('');
    // Resetting a preference never presses the power switch.
    expect(onPress).not.toHaveBeenCalled();
  });

  it('lets the key go in the core, where the core holds it', async () => {
    const core = aCore();
    const { ask } = install(core);
    await ask(ENGINE_KEY_GET);

    await resetEngineKey();

    expect(core.asked).toEqual([
      ['power', F13],
      ['power', undefined],
    ]);
    expect(await ask(ENGINE_KEY_GET)).toBe('');
  });

  it('keeps the shortcut absent at the next launch', async () => {
    install();
    await resetEngineKey();
    jest.mocked(globalShortcut.register).mockClear();
    mockHandlers.clear();

    const { ask } = install();

    expect(await ask(ENGINE_KEY_GET)).toBe('');
    expect(globalShortcut.register).not.toHaveBeenCalled();
  });
});
