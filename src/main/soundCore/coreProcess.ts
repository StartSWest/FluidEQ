/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { spawn } from 'child_process';
import { existsSync } from 'fs';
import net from 'net';
import path from 'path';
import log from 'electron-log';
import type { IHotKey } from '../../common/engineKey';
import {
  IQuitRecipe,
  keyLine,
  readCoreLine,
  recipeLine,
  soundCorePipe,
} from './coreWire';

/**
 * The sound core, started and spoken to: what FluidEQ's sound depends on for
 * as long as FluidEQ runs, in a program of its own (`native/core`), so none
 * of it lives in a window or changes hands when one is put away. It is
 * started detached, not in the job that ends main's children with main,
 * because part of what it is for is the moment main is gone: a crash or End
 * task then still leaves no EQ on any output.
 */

export const SOUND_CORE_EXECUTABLE = 'FluidEQ-Core.exe';

const resourcesPath = (): string => {
  const { resourcesPath: found } = process as NodeJS.Process & {
    resourcesPath?: string;
  };
  return typeof found === 'string' ? found : '';
};

/** Packaged beside the other helpers, or where `pnpm dev` built it. */
export const findSoundCore = (): string | undefined =>
  [
    path.join(resourcesPath(), 'native', SOUND_CORE_EXECUTABLE),
    path.join(__dirname, '../../../native/.build/bin', SOUND_CORE_EXECUTABLE),
    path.join(__dirname, '../../native/.build/bin', SOUND_CORE_EXECUTABLE),
  ].find((candidate) => existsSync(candidate));

/** Only what is used of the child, so a test can hand in its own. */
export interface ISoundCoreChild {
  stdout: NodeJS.ReadableStream & { destroy: () => void };
  on(event: 'error', listener: (error: Error) => void): unknown;
  unref(): void;
}

/** Only what is used of the connection, likewise. */
export interface ISoundCoreSocket {
  write(text: string): unknown;
  destroy(): void;
  on(event: 'data', listener: (bytes: Buffer) => void): unknown;
  on(event: 'error', listener: (error: Error) => void): unknown;
  on(event: 'close', listener: () => void): unknown;
}

export interface ISoundCoreParts {
  start: (executable: string, args: string[]) => ISoundCoreChild;
  connect: (pipe: string) => ISoundCoreSocket;
}

const SYSTEM_PARTS: ISoundCoreParts = {
  start: (executable, args) =>
    spawn(executable, args, {
      detached: true,
      stdio: ['ignore', 'pipe', 'ignore'],
      windowsHide: true,
    }),
  connect: (pipe) => net.connect(pipe),
};

/** The core's lines are a few dozen bytes; anything this long is not one. */
const MAX_LINE = 64 * 1024;

export interface ISoundCoreLink {
  pid: number;
  /**
   * Whether it holds the engine's line. When not, another FluidEQ does
   * (somebody signed in beside this person), and `onEngineLineTaken` says
   * when the core has taken it up.
   */
  holdsEngineLine: boolean;
  /** Sent at once and whenever it changes. */
  setRecipe: (recipe: IQuitRecipe | undefined) => void;
  onEngineLineTaken: (listener: () => void) => void;
  /**
   * Whether this core holds keys. One built before it could does not answer
   * an ask for one, so it is never asked: the key is then held as it was
   * before the core could (`engineKey.ts`).
   */
  holdsKeys: boolean;
  /**
   * Holds a key system-wide under a name, in place of whatever that name
   * held; none lets it go. Whether it is held now: false when another
   * program has the key, and once the core has gone.
   */
  holdKey: (name: string, hotKey: IHotKey | undefined) => Promise<boolean>;
  /** Each press of a held key, by its name. */
  onKeyPressed: (listener: (name: string) => void) => void;
  /** The core ended while main did not; heard once. */
  onLost: (listener: () => void) => void;
}

/** The core's first line, `ready`; false once its output ends without it. */
const readyFrom = (child: ISoundCoreChild): Promise<boolean> =>
  new Promise((resolve) => {
    let said = '';
    child.stdout.on('data', (bytes: Buffer) => {
      said += bytes.toString('utf8');
      const end = said.indexOf('\n');
      if (end >= 0) {
        resolve(said.slice(0, end).trim() === 'ready');
      }
    });
    // Its output ending is the core having ended, whatever its exit says:
    // `exit` can come before the last of the output has been read.
    child.stdout.on('end', () => resolve(false));
    child.stdout.on('error', () => resolve(false));
    child.on('error', (error) => {
      log.warn(`The sound core could not be started: ${error.message}`);
      resolve(false);
    });
  });

/** Connected and greeted, or undefined when the line ends first. */
const linkTo = (
  socket: ISoundCoreSocket,
): Promise<ISoundCoreLink | undefined> =>
  new Promise((resolve) => {
    const takenListeners: (() => void)[] = [];
    const pressListeners: ((name: string) => void)[] = [];
    const lostListeners: (() => void)[] = [];
    // The asks not answered yet, by name: the core answers each name's in
    // the order they were made.
    const keyAsks = new Map<string, ((held: boolean) => void)[]>();
    let link: ISoundCoreLink | undefined;
    let ended = false;
    let pending = '';
    const greeted = (
      pid: number,
      holdsEngineLine: boolean,
      holdsKeys: boolean,
    ): ISoundCoreLink => ({
      pid,
      holdsEngineLine,
      holdsKeys,
      setRecipe: (recipe) => {
        if (!ended) {
          socket.write(recipeLine(recipe));
        }
      },
      onEngineLineTaken: (listener) => takenListeners.push(listener),
      holdKey: (name, hotKey) =>
        new Promise<boolean>((resolve) => {
          if (ended) {
            resolve(false);
            return;
          }
          keyAsks.set(name, [...(keyAsks.get(name) ?? []), resolve]);
          socket.write(keyLine(name, hotKey));
        }),
      onKeyPressed: (listener) => pressListeners.push(listener),
      onLost: (listener) => lostListeners.push(listener),
    });
    socket.on('data', (bytes: Buffer) => {
      pending += bytes.toString('utf8');
      let end = pending.indexOf('\n');
      while (end >= 0) {
        const event = readCoreLine(pending.slice(0, end));
        pending = pending.slice(end + 1);
        if (event?.type === 'hello' && !link) {
          link = greeted(event.pid, event.ownerPipe, event.keys);
          resolve(link);
        } else if (event?.type === 'owner' && link) {
          link.holdsEngineLine = true;
          takenListeners.forEach((listener) => listener());
        } else if (event?.type === 'key') {
          keyAsks.get(event.name)?.shift()?.(event.held);
        } else if (event?.type === 'pressed') {
          const { name } = event;
          pressListeners.forEach((listener) => listener(name));
        }
        end = pending.indexOf('\n');
      }
      if (pending.length > MAX_LINE) {
        socket.destroy();
      }
    });
    // `close` follows every error; this only keeps it from being thrown.
    socket.on('error', (error) => {
      log.warn(`The sound core's line failed: ${error.message}`);
    });
    socket.on('close', () => {
      if (ended) {
        return;
      }
      ended = true;
      // A core that has gone holds no key: nobody is left waiting on it.
      keyAsks.forEach((asks) => asks.forEach((answer) => answer(false)));
      keyAsks.clear();
      if (!link) {
        resolve(undefined);
      } else {
        lostListeners.forEach((listener) => listener());
      }
    });
  });

/**
 * The sound core for this data folder, started and connected; undefined
 * wherever it cannot be, which leaves the engine's line to main
 * (`engineOwnerPipe.ts`) as before it existed. Never rejects.
 */
export const startSoundCoreProcess = async (
  {
    executable,
    key,
    mainPid,
    ownerPipe,
  }: { executable: string; key: string; mainPid: number; ownerPipe?: string },
  parts: ISoundCoreParts = SYSTEM_PARTS,
): Promise<ISoundCoreLink | undefined> => {
  let child: ISoundCoreChild;
  try {
    child = parts.start(executable, [
      '--key',
      key,
      '--main',
      String(mainPid),
      ...(ownerPipe ? ['--owner-pipe', ownerPipe] : []),
    ]);
  } catch (error) {
    log.warn('The sound core could not be started', error);
    return undefined;
  }
  if (!(await readyFrom(child))) {
    log.warn('The sound core ended before it was ready.');
    return undefined;
  }
  // It says nothing more on its output, and it outlives this process by the
  // moment it takes to undo what a quit undoes.
  child.stdout.destroy();
  child.unref();
  const link = await linkTo(parts.connect(soundCorePipe(key)));
  if (!link) {
    log.warn('The sound core was ready, and its line ended before it spoke.');
  }
  return link;
};
