/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Processes list's side of `FluidEQ-Meter.exe`
 * (`native/process-meter/src/main.cpp`): the private working set, CPU time,
 * reads and writes and graphics card figures of each process the list shows,
 * and what each process started, none of which Node has a way to read.
 *
 * The meter is started by the first question and stopped when the list says
 * it closed, the window reloads, or the app quits — its input closing is what
 * ends it, so FluidEQ ending any other way ends it too.
 *
 * Every question is answered with a measurement taken after it was asked.
 * The first version handed back the previous answer and asked for the next,
 * which is invisible to a list asking every frame and wrong for anyone else:
 * two questions a minute apart were answered with one reading from before the
 * first, and a CPU figure worked out from them described nothing. Questions
 * that arrive while one is being measured share its answer.
 */

import { spawn, type ChildProcessWithoutNullStreams } from 'child_process';
import { existsSync } from 'fs';
import path from 'path';
import log from 'electron-log';
import { startHelper } from './helperSpawn';

const PROCESS_METER_EXECUTABLES: Partial<Record<NodeJS.Platform, string>> = {
  win32: 'FluidEQ-Meter.exe',
  // `native/mac-process-meter`, speaking the same lines.
  darwin: 'FluidEQ-Meter',
};

export const PROCESS_METER_EXECUTABLE =
  PROCESS_METER_EXECUTABLES[process.platform];

export interface IMeterReading {
  /** The process that started it, when Windows still says. */
  parentPid?: number;
  /** Task Manager's Memory column: what this process alone holds in RAM. */
  privateBytes?: number;
  workingSetBytes?: number;
  cpuSeconds?: number;
  /**
   * Every byte read and written since the process started: Task Manager's
   * "I/O read bytes" and "I/O write bytes", which count pipes as well as
   * files (`native/process-meter/src/main.cpp` says why not its Disk column).
   */
  ioReadBytes?: number;
  ioWriteBytes?: number;
  /** Task Manager's "Dedicated GPU memory" and "Shared GPU memory". */
  gpuDedicatedBytes?: number;
  gpuSharedBytes?: number;
  /**
   * How long each GPU engine has run this process's work, in seconds, keyed
   * by the counters' own engine name (adapter, engine number and type). Only
   * engines that ran anything; one missing has run nothing yet.
   */
  gpuEngines?: Readonly<Record<string, number>>;
  /** The executable's file name, when it could be read. */
  executable?: string;
}

/** The meter's line version this app reads (`v2` at the head of each line). */
export const METER_LINE_VERSION = 'v2';

const figure = (text: string | undefined): number | undefined => {
  if (text === undefined || !/^\d+$/.test(text)) {
    return undefined;
  }
  const value = Number(text);
  return Number.isSafeInteger(value) ? value : undefined;
};

/** `key=ticks,key=ticks` as seconds per engine; `-` or nothing readable is none. */
const engines = (
  text: string | undefined,
): Readonly<Record<string, number>> | undefined => {
  if (text === undefined || text === '-') {
    return undefined;
  }
  const read: Record<string, number> = {};
  text.split(',').forEach((pair) => {
    const at = pair.lastIndexOf('=');
    const ticks = at > 0 ? figure(pair.slice(at + 1)) : undefined;
    if (ticks !== undefined) {
      read[pair.slice(0, at)] = ticks / 1e7;
    }
  });
  return Object.keys(read).length > 0 ? read : undefined;
};

/** Fields before the name: pid parent private working cpu read write dedicated shared gpu. */
const FIGURES = 10;

/**
 * One reply line, `v2;pid parent private working cpu read write dedicated
 * shared gpu name;...`, as readings by pid.
 *
 * Undefined for a line without the version this app reads: an older meter
 * (one `pnpm dev` has not rebuilt yet) writes four figures where this reads
 * ten, and every column would be somebody else's figure. The caller then
 * keeps Electron's own, which is what it does with no meter at all.
 *
 * The name runs to the end of its entry, because a file name can hold spaces.
 * A malformed entry is skipped rather than failing the line: the rest of the
 * list is still true, and a dash for one process is the honest answer.
 */
export const parseMeterReply = (
  line: string,
): Map<number, IMeterReading> | undefined => {
  const [version, ...entries] = line.trim().split(';');
  if (version !== METER_LINE_VERSION) {
    return undefined;
  }
  const readings = new Map<number, IMeterReading>();
  entries.forEach((entry) => {
    const fields = entry.trim().split(' ');
    if (fields.length <= FIGURES) {
      return;
    }
    const [
      pidText,
      parentText,
      privateText,
      workingText,
      cpuText,
      readText,
      writeText,
      dedicatedText,
      sharedText,
      gpuText,
    ] = fields;
    const pid = figure(pidText);
    if (pid === undefined || pid === 0) {
      return;
    }
    const cpuTicks = figure(cpuText);
    const name = fields.slice(FIGURES).join(' ');
    const gpu = engines(gpuText);
    const parentPid = figure(parentText);
    readings.set(pid, {
      ...(parentPid === undefined ? {} : { parentPid }),
      privateBytes: figure(privateText),
      workingSetBytes: figure(workingText),
      cpuSeconds: cpuTicks === undefined ? undefined : cpuTicks / 1e7,
      ioReadBytes: figure(readText),
      ioWriteBytes: figure(writeText),
      gpuDedicatedBytes: figure(dedicatedText),
      gpuSharedBytes: figure(sharedText),
      ...(gpu ? { gpuEngines: gpu } : {}),
      ...(name && name !== '-' ? { executable: name } : {}),
    });
  });
  return readings;
};

export interface IProcessMeter {
  /**
   * A measurement of `pids`, and of every process each of `childrenOf`
   * started and every process those started, taken now. Undefined when there is no meter on this machine, or it went away
   * mid-measurement, so the caller keeps Electron's own figures instead of
   * showing dashes forever.
   */
  read: (
    pids: readonly number[],
    childrenOf?: readonly number[],
  ) => Promise<ReadonlyMap<number, IMeterReading> | undefined>;
  stop: () => void;
}

const resourcesPath = (): string => {
  const { resourcesPath: found } = process as NodeJS.Process & {
    resourcesPath?: string;
  };
  return typeof found === 'string' ? found : '';
};

export const findProcessMeterExecutable = (): string | undefined => {
  if (!PROCESS_METER_EXECUTABLE) {
    return undefined;
  }
  return [
    path.join(resourcesPath(), 'native', PROCESS_METER_EXECUTABLE),
    path.join(__dirname, '../../native/.build/bin', PROCESS_METER_EXECUTABLE),
    path.join(
      __dirname,
      '../../../native/.build/bin',
      PROCESS_METER_EXECUTABLE,
    ),
  ].find((candidate) => existsSync(candidate));
};

export const createProcessMeter = (
  locate: () => string | undefined = findProcessMeterExecutable,
): IProcessMeter => {
  let child: ChildProcessWithoutNullStreams | undefined;
  /** The measurement being taken, which every question asked meanwhile shares. */
  let inFlight:
    | {
        promise: Promise<ReadonlyMap<number, IMeterReading> | undefined>;
        resolve: (
          readings: ReadonlyMap<number, IMeterReading> | undefined,
        ) => void;
      }
    | undefined;
  let buffered = '';
  // Set once a start failed, so a machine without the meter stops trying on
  // every frame; cleared by `stop`, so the next opening of the list tries again.
  let unavailable = false;
  // Said once per app run: an older meter answers every question the same way.
  let warnedVersion = false;

  const stop = () => {
    const running = child;
    child = undefined;
    buffered = '';
    // Whoever is waiting is answered, with nothing, rather than left hanging on
    // a process that will never reply.
    inFlight?.resolve(undefined);
    inFlight = undefined;
    // Closing its input is how it is told to exit; nothing needs killing.
    running?.stdin.end();
  };

  const start = (): ChildProcessWithoutNullStreams | undefined => {
    if (child || unavailable) {
      return child;
    }
    const executable = locate();
    if (!executable) {
      unavailable = true;
      return undefined;
    }
    const started = startHelper(
      'Process meter',
      () => spawn(executable, [], { windowsHide: true }),
      'it is tried again the next time it is needed',
    );
    if (!started) {
      unavailable = true;
      return undefined;
    }
    started.stdout.setEncoding('utf8');
    started.stdout.on('data', (chunk: string) => {
      if (started !== child) {
        return;
      }
      buffered += chunk;
      const end = buffered.indexOf('\n');
      if (end < 0) {
        return;
      }
      const readings = parseMeterReply(buffered.slice(0, end));
      if (!readings && !warnedVersion) {
        warnedVersion = true;
        log.warn(
          `The process meter at ${executable} answers in a format this app does not read; the list keeps Electron's own figures until it is rebuilt.`,
        );
      }
      buffered = buffered.slice(end + 1);
      const answered = inFlight;
      inFlight = undefined;
      answered?.resolve(readings);
    });
    // An error on the stream is the process going away, which `exit` reports.
    started.stdin.on('error', () => undefined);
    started.on('error', (error) => {
      log.warn(`The process meter could not run: ${error.message}`);
      if (started === child) {
        unavailable = true;
        stop();
      }
    });
    started.on('exit', () => {
      if (started === child) {
        stop();
      }
    });
    child = started;
    return child;
  };

  return {
    read: (pids, childrenOf) => {
      if (inFlight) {
        return inFlight.promise;
      }
      const running = start();
      const asked = [
        ...pids.map(String),
        ...(childrenOf ?? []).map((parent) => `c${parent}`),
      ];
      if (!running || asked.length === 0) {
        return Promise.resolve(undefined);
      }
      let answer: (
        readings: ReadonlyMap<number, IMeterReading> | undefined,
      ) => void = () => undefined;
      const promise = new Promise<
        ReadonlyMap<number, IMeterReading> | undefined
      >((resolve) => {
        answer = resolve;
      });
      inFlight = { promise, resolve: answer };
      running.stdin.write(`${asked.join(' ')}\n`);
      return promise;
    },
    stop: () => {
      unavailable = false;
      stop();
    },
  };
};
