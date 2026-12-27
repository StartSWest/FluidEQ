/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import path from 'path';

/** The right to end a process, and no other (`PROCESS_TERMINATE`). */
const PROCESS_TERMINATE = 0x0001;

type TEndProcess = (pid: number) => void;

let endWithZero: TEndProcess | undefined;

const bind = (): TEndProcess => {
  // A native dependency, external to webpack and loaded only on Windows.
  // eslint-disable-next-line global-require, @typescript-eslint/no-require-imports
  const koffi = require('koffi') as typeof import('koffi');
  const kernel = koffi.load(
    path.join(
      process.env.SystemRoot || 'C:\\Windows',
      'System32',
      'kernel32.dll',
    ),
  );
  const openProcess = kernel.func(
    'void *__stdcall OpenProcess(uint32_t access, int inherit, uint32_t pid)',
  );
  const terminateProcess = kernel.func(
    'int __stdcall TerminateProcess(void *process, uint32_t code)',
  );
  const closeHandle = kernel.func('int __stdcall CloseHandle(void *handle)');
  return (pid) => {
    const handle: unknown = openProcess(PROCESS_TERMINATE, 0, pid);
    if (!handle) {
      throw new Error(`Windows gives no hold on process ${pid}`);
    }
    try {
      if (!terminateProcess(handle, 0)) {
        throw new Error(`Windows did not end process ${pid}`);
      }
    } finally {
      closeHandle(handle);
    }
  };
};

/**
 * Ends one of FluidEQ's own processes on Windows WITH THE EXIT CODE OF WORK
 * THAT IS DONE. `process.kill` ends it with 1, which whoever started it reads
 * as a crash; with 0 it reads a process that finished (`graphicsRest.ts`,
 * where that is the whole difference). Throws where it could not be ended.
 */
const endProcessAsDone = (pid: number): void => {
  endWithZero ??= bind();
  endWithZero(pid);
};

export default endProcessAsDone;
