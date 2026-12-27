/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import path from 'path';
import { app, globalShortcut, ipcMain, type BrowserWindow } from 'electron';
import log from 'electron-log';
import {
  ENGINE_KEY_GET,
  ENGINE_KEY_SET,
  engineKeyProblem,
  hotKeyOf,
  TEngineKeyAnswer,
} from '../common/engineKey';
import { scheduleWrite } from './asyncWriter';
import type { ISoundCoreLink } from './soundCore/coreProcess';

/** Electron's `globalShortcut`, as much of it as the key uses. */
export interface IShortcuts {
  register: (accelerator: string, callback: () => void) => boolean;
  unregister: (accelerator: string) => void;
}

/** Whoever holds the key system-wide for FluidEQ. */
export interface IKeyHolder {
  /**
   * Holds `accelerator` in place of whatever was held; '' holds none.
   * Whether it is so now: false when another program has the key.
   */
  hold: (accelerator: string) => Promise<boolean>;
}

/** The name the sound core holds the on/off key under (`keys.h`). */
const CORE_KEY_NAME = 'power';

/**
 * The key held by the sound core, for as long as FluidEQ runs and whatever
 * its window is doing (`native/core`). The core is given the key in Windows'
 * own numbers, and says each press.
 */
export const coreKeyHolder = (
  core: Pick<ISoundCoreLink, 'holdKey' | 'onKeyPressed'>,
  onPress: () => void,
): IKeyHolder => {
  core.onKeyPressed((name) => {
    if (name === CORE_KEY_NAME) {
      onPress();
    }
  });
  return {
    hold: async (accelerator) => {
      if (accelerator === '') {
        await core.holdKey(CORE_KEY_NAME, undefined);
        return true;
      }
      return core.holdKey(CORE_KEY_NAME, hotKeyOf(accelerator));
    },
  };
};

/**
 * The key held by this process, through Electron: wherever the sound core
 * does not run (another system, a copy run beside the one in use), and from
 * the moment a core is lost.
 */
export const electronKeyHolder = (
  shortcuts: IShortcuts,
  onPress: () => void,
): IKeyHolder => {
  let held = '';
  return {
    hold: async (accelerator) => {
      if (held !== '') {
        shortcuts.unregister(held);
        held = '';
      }
      if (accelerator === '') {
        return true;
      }
      let isTaken = false;
      try {
        isTaken = !shortcuts.register(accelerator, onPress);
      } catch (error) {
        log.warn('The on/off key could not be held', accelerator, error);
        isTaken = true;
      }
      if (!isTaken) {
        held = accelerator;
      }
      return !isTaken;
    },
  };
};

const FILE = 'engine-key.json';

/**
 * The on/off key held system-wide (`common/engineKey.ts`), and kept in a file
 * of its own so it is held again from the next launch. This only holds the
 * key and says it was pressed: what a press does is the power switch's
 * (`powerSwitch.ts`), so there is one switch and not two.
 */
export const createEngineKey = (filePath: string, holder: IKeyHolder) => {
  let current = holder;
  let held = '';
  // One change at a time, in the order they were asked for: holding a key is
  // an answer waited on, and a second ask must not read `held` halfway
  // through the first.
  let last: Promise<unknown> = Promise.resolve();
  const inTurn = <T>(work: () => Promise<T>): Promise<T> => {
    const mine = last.then(work, work);
    last = mine.catch(() => undefined);
    return mine;
  };

  /** Holds `accelerator` in place of whatever is held; '' holds none. */
  const hold = async (accelerator: string): Promise<boolean> => {
    const isHeld = await current.hold(accelerator);
    held = isHeld ? accelerator : '';
    return isHeld;
  };

  const saved = (): string => {
    try {
      const parsed: unknown = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      const accelerator =
        typeof parsed === 'object' && parsed !== null
          ? (parsed as Record<string, unknown>).accelerator
          : undefined;
      return typeof accelerator === 'string' &&
        engineKeyProblem(accelerator) === undefined
        ? accelerator
        : '';
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        log.warn('Could not read the on/off key', error);
      }
      return '';
    }
  };

  return {
    /**
     * The key held now; '' for none, or one another program took first.
     * Answered once every change asked for before it has been made.
     */
    current: (): Promise<string> => inTurn(() => Promise.resolve(held)),

    /** The saved key held again, as FluidEQ starts. */
    start: (): Promise<void> =>
      inTurn(async () => {
        const accelerator = saved();
        if (accelerator !== '' && !(await hold(accelerator))) {
          log.warn('Another program holds the on/off key', accelerator);
        }
      }),

    /** A new key held and kept, or none; the old one kept when it fails. */
    set: (accelerator: unknown): Promise<TEngineKeyAnswer> =>
      inTurn(async (): Promise<TEngineKeyAnswer> => {
        if (typeof accelerator !== 'string') {
          return { ok: false, problem: 'invalid' };
        }
        const problem =
          accelerator === '' ? undefined : engineKeyProblem(accelerator);
        if (problem) {
          return { ok: false, problem };
        }
        const before = held;
        if (!(await hold(accelerator))) {
          await hold(before);
          return { ok: false, problem: 'taken' };
        }
        await scheduleWrite(filePath, JSON.stringify({ accelerator }, null, 2));
        return { ok: true, accelerator };
      }),

    /**
     * Another holder from here on, with the same key held by it: the sound
     * core was lost while FluidEQ runs.
     */
    moveTo: (next: IKeyHolder): Promise<void> =>
      inTurn(async () => {
        const accelerator = held;
        current = next;
        held = '';
        if (accelerator !== '' && !(await hold(accelerator))) {
          log.warn('The on/off key could not be held again', accelerator);
        }
      }),
  };
};

let currentKey: ReturnType<typeof createEngineKey> | undefined;

/** Forget the shortcut choice, without changing the engine's power or sound. */
export const resetEngineKey = async (): Promise<void> => {
  const result = await currentKey?.set('');
  if (result && !result.ok) {
    throw new Error('The engine on/off key could not be reset');
  }
};

export interface IEngineKeyDeps {
  /** The app's window, whose page alone asks about the key and picks it. */
  getWindow: () => BrowserWindow | null;
  /** The sound core, where it runs (`soundCore/engineLine.ts`). */
  core: ISoundCoreLink | undefined;
  /** The key was pressed, wherever the listener was. */
  onPress: () => void;
  isQuitting: () => boolean;
}

/**
 * The key for this FluidEQ, held from the saved choice as it starts and for
 * as long as it runs. It was a window's: held when one opened and let go
 * when it closed, so it went with the window.
 */
const installEngineKey = ({
  getWindow,
  core,
  onPress,
  isQuitting,
}: IEngineKeyDeps): void => {
  const here = () => electronKeyHolder(globalShortcut, onPress);
  const key = createEngineKey(
    path.join(app.getPath('userData'), FILE),
    core?.holdsKeys ? coreKeyHolder(core, onPress) : here(),
  );
  // A core lost while FluidEQ runs is a fault, and what it held is held
  // here from then on (`engineLine.ts`). On the way out it is no fault: the
  // core ends because main does, and takes its key with it.
  core?.onLost(() => {
    if (isQuitting()) {
      return;
    }
    key
      .moveTo(here())
      .catch((error: unknown) =>
        log.warn('The on/off key could not be taken over', error),
      );
  });
  key
    .start()
    .catch((error: unknown) =>
      log.warn('The on/off key could not be held', error),
    );
  currentKey = key;
  const fromWindow = (event: Electron.IpcMainInvokeEvent) => {
    const window = getWindow();
    return (
      window !== null &&
      !window.isDestroyed() &&
      event.sender === window.webContents &&
      event.senderFrame === window.webContents.mainFrame
    );
  };
  ipcMain.handle(ENGINE_KEY_GET, (event) =>
    fromWindow(event) ? key.current() : '',
  );
  ipcMain.handle(ENGINE_KEY_SET, (event, accelerator: unknown) =>
    fromWindow(event)
      ? key.set(accelerator)
      : { ok: false, problem: 'invalid' },
  );
};

export default installEngineKey;
