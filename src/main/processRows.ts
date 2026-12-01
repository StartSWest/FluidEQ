/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Processes list's rows once the meter has answered: which processes get
 * a row, which join the row of the process that started them, and every row
 * measured the one way that adds up.
 *
 * Pure, so it can be tested without Electron or the meter; the IPC that asks
 * is `ipc/processes.ts`.
 */
import type { IMeterReading } from './processMeter';
import {
  type IAppProcess,
  type IProcessPart,
  type TProcessRole,
  megabytes,
  roleForExecutable,
} from './processRoles';

/** How far up a chain of parents is followed: further is a loop. */
const MAX_DEPTH = 64;

/**
 * The nearest process up `pid`'s chain of parents that `isOwner` accepts,
 * looking only among the processes the meter answered for — every one of
 * them is a process the app started, or one of those started, so the chain
 * runs inside the answer until it reaches a row.
 */
const ownerOf = (
  pid: number,
  readings: ReadonlyMap<number, IMeterReading>,
  isOwner: (candidate: number) => boolean,
): number | undefined => {
  let at = readings.get(pid)?.parentPid;
  for (let depth = 0; at !== undefined && depth < MAX_DEPTH; depth += 1) {
    if (isOwner(at)) {
      return at;
    }
    at = readings.get(at)?.parentPid;
  }
  return undefined;
};

const partOf = (pid: number, reading: IMeterReading): IProcessPart => {
  const { ioReadBytes, ioWriteBytes } = reading;
  return {
    pid,
    ...(reading.executable ? { executable: reading.executable } : {}),
    ...(reading.cpuSeconds === undefined
      ? {}
      : { cpuSeconds: reading.cpuSeconds }),
    ...(ioReadBytes === undefined || ioWriteBytes === undefined
      ? {}
      : { ioBytes: ioReadBytes + ioWriteBytes }),
    ...(reading.gpuEngines ? { gpuEngines: reading.gpuEngines } : {}),
  };
};

/** A sum over the readings that have the figure; undefined if none does. */
const sumOf = (
  readings: readonly IMeterReading[],
  read: (reading: IMeterReading) => number | undefined,
): number | undefined =>
  readings.reduce<number | undefined>((sum, reading) => {
    const value = read(reading);
    return value === undefined ? sum : (sum ?? 0) + value;
  }, undefined);

/**
 * The list's rows, measured.
 *
 * `listed` are the rows every other source knew about (Electron, the
 * engines, the chat relay); `readings` the meter's answer for them and for
 * everything the app started.
 *
 * A process the app started gets a row of its own when its executable has a
 * role — each monitor's desktop visualizer helper, the audio sharing
 * capture, the meter itself, a chat's Claude Code. Anything else — the
 * console host Windows starts beside every console helper, the tools a chat
 * runs — joins the row of the nearest process above it that has one: those
 * are part of what that process costs, and a row each would be a column of
 * names nobody asked about. Everything under a chat stays the chat's, even a
 * PowerShell, which on its own would read as the media watcher's.
 *
 * Memory is the private working set: Electron's working set counts
 * Chromium's shared DLL pages once per process, and summed over the list
 * that overstated the app by 800 MB of 2.8 GB. The meter's private working
 * set counts each page once and is Task Manager's own Memory column; its CPU
 * time comes from one call for every process, where Electron's is estimated
 * from CPU cycles and read ten percent above Windows' own figure. A row the
 * meter did not answer for — a process that started after the question was
 * asked — shows a dash rather than a working set measured the other way,
 * which would jump when the next answer arrives. A reading without a private
 * figure — Windows 10 before 21H2 cannot give one — keeps the working set,
 * which is the best that machine can say.
 */
const rowsFromReadings = (
  listed: readonly IAppProcess[],
  readings: ReadonlyMap<number, IMeterReading>,
  appExecutable: string,
): IAppProcess[] => {
  const roles = new Map<number, TProcessRole>(
    listed.map((row) => [row.pid, row.role]),
  );
  const added: IAppProcess[] = [];
  const roleOf = (pid: number) =>
    roleForExecutable(readings.get(pid)?.executable, appExecutable);

  // A chat first, so nothing under it is given a row by its executable. A
  // Claude Code under another one is that chat's own helper, not a chat.
  readings.forEach((_reading, pid) => {
    if (
      !roles.has(pid) &&
      roleOf(pid) === 'studioChat' &&
      ownerOf(pid, readings, (up) => roleOf(up) === 'studioChat') === undefined
    ) {
      roles.set(pid, 'studioChat');
      added.push({ pid, role: 'studioChat' });
    }
  });
  const chats = new Set(added.map((row) => row.pid));
  readings.forEach((_reading, pid) => {
    const role = roleOf(pid);
    if (
      roles.has(pid) ||
      role === undefined ||
      ownerOf(pid, readings, (up) => chats.has(up)) !== undefined
    ) {
      return;
    }
    roles.set(pid, role);
    added.push({ pid, role });
  });

  const gpuCounted = [...readings.values()].some(
    (reading) => reading.gpuDedicatedBytes !== undefined,
  );

  const folded = new Map<number, number[]>();
  readings.forEach((_reading, pid) => {
    if (roles.has(pid)) {
      return;
    }
    const owner = ownerOf(pid, readings, (up) => roles.has(up));
    if (owner !== undefined) {
      folded.set(owner, [...(folded.get(owner) ?? []), pid]);
    }
  });

  return [...listed, ...added].map((row): IAppProcess => {
    const own = readings.get(row.pid);
    if (!own) {
      return {
        ...row,
        memoryMb: undefined,
        cpuPercent: undefined,
        cpuSeconds: undefined,
      };
    }
    const members = [row.pid, ...(folded.get(row.pid) ?? [])].flatMap((pid) => {
      const reading = readings.get(pid);
      return reading ? [{ pid, reading }] : [];
    });
    const memberReadings = members.map(({ reading }) => reading);
    const bytes = sumOf(
      memberReadings,
      (reading) => reading.privateBytes ?? reading.workingSetBytes,
    );
    // A process with no GPU memory counter has opened no graphics adapter:
    // it holds none, which is a zero, not a figure nobody measured. That is
    // only true where the counters exist at all (a WDDM 2.0 driver), which
    // any answer holding one figure proves — the GPU process always has one.
    const dedicated =
      sumOf(memberReadings, (r) => r.gpuDedicatedBytes) ??
      (gpuCounted ? 0 : undefined);
    const shared =
      sumOf(memberReadings, (r) => r.gpuSharedBytes) ??
      (gpuCounted ? 0 : undefined);
    return {
      ...row,
      memoryMb: bytes === undefined ? row.memoryMb : megabytes(bytes),
      cpuSeconds: own.cpuSeconds ?? row.cpuSeconds,
      parts: members.map(({ pid, reading }) => partOf(pid, reading)),
      ...(dedicated === undefined ? {} : { gpuMemoryMb: megabytes(dedicated) }),
      ...(shared === undefined ? {} : { gpuSharedMb: megabytes(shared) }),
    };
  });
};

export default rowsFromReadings;
