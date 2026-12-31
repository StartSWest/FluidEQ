/**
 * @jest-environment node
 */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A process of FluidEQ's own ended with the exit code of work that is done
 * (`main/endProcess.ts`), against Windows itself: whoever started it has to
 * read 0, where `process.kill` has it read a process that was killed.
 */

import { spawn, type ChildProcess } from 'child_process';
import { once } from 'events';
import endProcessAsDone from '../../../main/endProcess';

const onWindows = process.platform === 'win32' ? describe : describe.skip;

/** A process with nothing to do, up and waiting on what it reads. */
const idle = async (): Promise<ChildProcess> => {
  const child = spawn(
    process.execPath,
    ['-e', "process.stdin.resume(); process.stdout.write('up')"],
    { stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true },
  );
  if (!child.stdout) {
    throw new Error('no output to hear it by');
  }
  await once(child.stdout, 'data');
  return child;
};

const pidOf = ({ pid }: ChildProcess): number => {
  if (pid === undefined) {
    throw new Error('it never started');
  }
  return pid;
};

onWindows('a process ended as one whose work is done', () => {
  it('is read as one that finished, by whoever started it', async () => {
    const child = await idle();
    const exit = once(child, 'exit');
    endProcessAsDone(pidOf(child));
    expect(await exit).toEqual([0, null]);
  });

  it('is not what `process.kill` makes of it', async () => {
    const child = await idle();
    const exit = once(child, 'exit');
    process.kill(pidOf(child));
    expect(await exit).not.toEqual([0, null]);
  });

  it('is said when Windows gives no hold on it', () => {
    // Its own idle process, which nobody is ever given.
    expect(() => endProcessAsDone(0)).toThrow('no hold on process 0');
  });

  it('is said when there is none to end', async () => {
    const child = await idle();
    const pid = pidOf(child);
    const exit = once(child, 'exit');
    endProcessAsDone(pid);
    await exit;
    expect(() => endProcessAsDone(pid)).toThrow(String(pid));
  });
});
