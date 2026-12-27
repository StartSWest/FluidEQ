/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import log from 'electron-log';
import {
  findSoundCore,
  ISoundCoreLink,
  ISoundCoreParts,
  startSoundCoreProcess,
} from './coreProcess';
import { soundCoreKey } from './coreWire';

export interface ISoundCoreOptions {
  userDataDir: string;
  /** The engine's line for it to hold. */
  ownerPipe: string;
  /** Where the program is: beside the app, or in the development build. */
  find?: () => string | undefined;
  parts?: ISoundCoreParts;
}

/**
 * The sound core on Windows, running; undefined where it cannot run, which
 * leaves the engine's line to main (`engineOwnerPipe.ts`). Awaited before
 * the window, as the engine's line always was: nothing writes an engine
 * configuration before the line is held.
 */
export const startSoundCore = async ({
  userDataDir,
  ownerPipe,
  find = findSoundCore,
  parts,
}: ISoundCoreOptions): Promise<ISoundCoreLink | undefined> => {
  if (process.platform !== 'win32') {
    return undefined;
  }
  const executable = find();
  if (!executable) {
    log.warn(
      'The sound core is not beside the app; this process holds the engine line.',
    );
    return undefined;
  }
  const core = await startSoundCoreProcess(
    {
      executable,
      key: soundCoreKey(userDataDir),
      mainPid: process.pid,
      ownerPipe,
    },
    parts,
  );
  if (core) {
    log.info(
      `The sound core is running (pid ${core.pid})${
        core.holdsEngineLine
          ? ''
          : '; another FluidEQ holds the engine, and it takes over when that one ends'
      }.`,
    );
  }
  return core;
};
