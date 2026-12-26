/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { constants, setPriority } from 'os';
import log from 'electron-log';

/**
 * Windows only: raising a process elsewhere needs privileges a user's app
 * does not have.
 */
export interface IPriorityDeps {
  platform: NodeJS.Platform;
  setPriority(pid: number, priority: number): void;
}

const systemDeps: IPriorityDeps = {
  platform: process.platform,
  setPriority,
};

/** Raises one of FluidEQ's own processes to above normal; says so if refused. */
const raiseAboveNormal = (
  pid: number | undefined,
  name: string,
  deps: IPriorityDeps = systemDeps,
): void => {
  if (deps.platform !== 'win32' || pid === undefined || pid <= 0) {
    return;
  }
  try {
    deps.setPriority(pid, constants.priority.PRIORITY_ABOVE_NORMAL);
  } catch (error: unknown) {
    log.warn(`${name} (pid ${pid}) stays at normal priority: ${String(error)}`);
  }
};

export default raiseAboveNormal;
