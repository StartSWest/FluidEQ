/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Which processes the Processes list gives a row, and which it counts in the
 * row of the process that started them.
 *
 * The tree is the one Ivan's machine ran on 2026-11-30: every console helper
 * with the console host Windows starts beside it, Chromium's crash reporter
 * as an unlisted copy of the app, plus a Studio chat running tools. A process
 * left out of every row is memory missing from the total; one given a row of
 * its own is a line of `conhost.exe` nobody asked about.
 */

import type { IMeterReading } from '../../../main/processMeter';
import type { IAppProcess } from '../../../main/processRoles';
import rowsFromReadings from '../../../main/processRows';

const MB = 1024 * 1024;
const MAIN = 100;

const reading = (
  parentPid: number,
  executable: string,
  over: Partial<IMeterReading> = {},
): IMeterReading => ({
  parentPid,
  executable,
  privateBytes: 10 * MB,
  workingSetBytes: 30 * MB,
  cpuSeconds: 1,
  ioReadBytes: 100,
  ioWriteBytes: 50,
  ...over,
});

/** What Electron and the engines listed before the meter answered. */
const LISTED: IAppProcess[] = [
  { pid: MAIN, role: 'core', memoryMb: 400 },
  { pid: 101, role: 'window', memoryMb: 900 },
  {
    pid: 102,
    role: 'graphics',
    memoryMb: 500,
  },
  { pid: 103, role: 'engine', memoryMb: 30 },
];

const tree = (): Map<number, IMeterReading> =>
  new Map([
    [MAIN, reading(1, 'FluidEQ.exe')],
    [101, reading(MAIN, 'FluidEQ.exe')],
    [
      102,
      reading(MAIN, 'FluidEQ.exe', {
        gpuDedicatedBytes: 132 * MB,
        gpuSharedBytes: 45 * MB,
        gpuEngines: { eng_0_engtype_3D: 50 },
      }),
    ],
    [103, reading(MAIN, 'FluidEQ-DSP.exe', { privateBytes: 9 * MB })],
    [104, reading(103, 'conhost.exe', { privateBytes: 1 * MB })],
    [105, reading(MAIN, 'FluidEQ-Volume.exe', { privateBytes: 2 * MB })],
    [106, reading(105, 'conhost.exe', { privateBytes: 1 * MB })],
    [107, reading(MAIN, 'FluidEQ.exe', { privateBytes: 5 * MB })],
    [108, reading(MAIN, 'claude.exe', { privateBytes: 200 * MB })],
    [109, reading(108, 'node.exe', { privateBytes: 60 * MB, cpuSeconds: 4 })],
    [110, reading(109, 'powershell.exe', { privateBytes: 40 * MB })],
    [111, reading(108, 'claude.exe', { privateBytes: 30 * MB })],
  ]);

const byPid = (rows: readonly IAppProcess[]) =>
  new Map(rows.map((row) => [row.pid, row]));

describe('the rows the meter answers for', () => {
  it('gives the app’s own programs and a chat rows, and counts the rest in them', () => {
    const rows = byPid(rowsFromReadings(LISTED, tree(), 'FluidEQ.exe'));
    expect([...rows.keys()].sort((a, b) => a - b)).toEqual([
      MAIN,
      101,
      102,
      103,
      105,
      107,
      108,
    ]);
    expect(rows.get(105)?.role).toBe('volume');
    expect(rows.get(107)?.role).toBe('crashReporter');
    expect(rows.get(108)?.role).toBe('studioChat');
  });

  it('counts a console host in the helper that started it', () => {
    const rows = byPid(rowsFromReadings(LISTED, tree(), 'FluidEQ.exe'));
    const engine = rows.get(103);
    expect(engine?.parts?.map((part) => part.pid)).toEqual([103, 104]);
    expect(engine?.parts?.[1]?.executable).toBe('conhost.exe');
    // 9 MB of its own and 1 MB of its console host.
    expect(engine?.memoryMb).toBe(10);
    expect(rows.get(105)?.memoryMb).toBe(3);
  });

  it('keeps everything a chat runs in the chat, a PowerShell included', () => {
    const rows = byPid(rowsFromReadings(LISTED, tree(), 'FluidEQ.exe'));
    const chat = rows.get(108);
    expect(chat?.parts?.map((part) => part.pid).sort()).toEqual([
      108, 109, 110, 111,
    ]);
    expect(chat?.memoryMb).toBe(330);
    // On its own, a PowerShell the app started is the media watcher's: the
    // control that the rule above is what kept this one in the chat.
    const alone = new Map([
      [MAIN, reading(1, 'FluidEQ.exe')],
      [120, reading(MAIN, 'powershell.exe')],
    ]);
    expect(
      byPid(rowsFromReadings([LISTED[0]], alone, 'FluidEQ.exe')).get(120)?.role,
    ).toBe('mediaWatch');
  });

  it('carries each part’s running totals for the window to work out rates', () => {
    const rows = byPid(rowsFromReadings(LISTED, tree(), 'FluidEQ.exe'));
    expect(rows.get(102)?.parts).toEqual([
      {
        pid: 102,
        executable: 'FluidEQ.exe',
        cpuSeconds: 1,
        ioBytes: 150,
        gpuEngines: { eng_0_engtype_3D: 50 },
      },
    ]);
    expect(rows.get(102)?.gpuMemoryMb).toBe(132);
    expect(rows.get(102)?.gpuSharedMb).toBe(45);
  });

  it('reads no GPU memory as zero where the counters exist, and as unknown where they do not', () => {
    const counted = byPid(rowsFromReadings(LISTED, tree(), 'FluidEQ.exe'));
    expect(counted.get(101)?.gpuMemoryMb).toBe(0);
    const withoutCounters = tree();
    withoutCounters.set(102, reading(MAIN, 'FluidEQ.exe'));
    const uncounted = byPid(
      rowsFromReadings(LISTED, withoutCounters, 'FluidEQ.exe'),
    );
    expect(uncounted.get(101)?.gpuMemoryMb).toBeUndefined();
    expect(uncounted.get(102)?.gpuMemoryMb).toBeUndefined();
  });

  it('shows dashes for a row the meter did not answer for', () => {
    const readings = tree();
    readings.delete(101);
    const rows = byPid(rowsFromReadings(LISTED, readings, 'FluidEQ.exe'));
    expect(rows.get(101)?.memoryMb).toBeUndefined();
    expect(rows.get(101)?.parts).toBeUndefined();
  });

  it('keeps the working set where Windows has no private figure', () => {
    const readings = tree();
    readings.set(
      101,
      reading(MAIN, 'FluidEQ.exe', { privateBytes: undefined }),
    );
    const rows = byPid(rowsFromReadings(LISTED, readings, 'FluidEQ.exe'));
    expect(rows.get(101)?.memoryMb).toBe(30);
  });

  it('follows no loop of parents for ever', () => {
    const readings = new Map([
      [MAIN, reading(1, 'FluidEQ.exe')],
      [130, reading(131, 'a.exe')],
      [131, reading(130, 'b.exe')],
    ]);
    const rows = rowsFromReadings([LISTED[0]], readings, 'FluidEQ.exe');
    expect(rows.map((row) => row.pid)).toEqual([MAIN]);
  });
});
