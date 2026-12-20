/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The meter's reply line, read the way the Processes list reads it.
 *
 * The lines below are the shape `FluidEQ-Meter.exe` wrote on 2026-11-30 for
 * the processes then running (`native/process-meter/src/main.cpp`): change
 * the line there and here together. A figure read from the wrong column does
 * not fail — it shows somebody else's number — so each column is pinned.
 */

import {
  METER_LINE_VERSION,
  parseMeterReply,
} from '../../../main/processMeter';

const GRAPHICS =
  '21632 66192 437411840 969555968 5305000000 5091735440 107636789 101982208 45146112 ' +
  'luid_0x00000000_0x0001866E_phys_0_eng_0_engtype_3D=494129063,' +
  'luid_0x00000000_0x0001866E_phys_0_eng_4_engtype_Copy=1737288 electron.exe';
const CONSOLE_HOST = '64188 68324 868352 8003584 156250 0 0 - - - conhost.exe';
const AUDIO_SERVICE =
  '19340 26760 23568384 55693312 78102500000 8908919888 296297951 - - - audiodg.exe';

describe('the meter reply', () => {
  it('reads every column of an entry', () => {
    const readings = parseMeterReply(`v2;${GRAPHICS}\n`);
    expect(readings?.get(21632)).toEqual({
      parentPid: 66192,
      privateBytes: 437411840,
      workingSetBytes: 969555968,
      cpuSeconds: 530.5,
      ioReadBytes: 5091735440,
      ioWriteBytes: 107636789,
      gpuDedicatedBytes: 101982208,
      gpuSharedBytes: 45146112,
      gpuEngines: {
        luid_0x00000000_0x0001866E_phys_0_eng_0_engtype_3D: 49.4129063,
        luid_0x00000000_0x0001866E_phys_0_eng_4_engtype_Copy: 0.1737288,
      },
      executable: 'electron.exe',
    });
  });

  it('reads a dash as a figure nobody could read, never as zero', () => {
    const readings = parseMeterReply(`v2;${CONSOLE_HOST};${AUDIO_SERVICE}`);
    const host = readings?.get(64188);
    expect(host?.gpuDedicatedBytes).toBeUndefined();
    expect(host?.gpuSharedBytes).toBeUndefined();
    expect(host?.gpuEngines).toBeUndefined();
    // The control: a real zero stays a zero.
    expect(host?.ioReadBytes).toBe(0);
    expect(readings?.get(19340)?.parentPid).toBe(26760);
  });

  it('keeps a file name with spaces whole, to the end of its entry', () => {
    const readings = parseMeterReply(
      'v2;77 1 100 200 10000000 0 0 - - - My Helper (x64).exe;78 1 1 1 1 1 1 - - - b.exe',
    );
    expect(readings?.get(77)?.executable).toBe('My Helper (x64).exe');
    expect(readings?.get(78)?.executable).toBe('b.exe');
  });

  it('answers a process it could not open with dashes and no name', () => {
    const readings = parseMeterReply('v2;55 4 - - - - - - - - -');
    expect(readings?.get(55)).toEqual({
      parentPid: 4,
      privateBytes: undefined,
      workingSetBytes: undefined,
      cpuSeconds: undefined,
      ioReadBytes: undefined,
      ioWriteBytes: undefined,
      gpuDedicatedBytes: undefined,
      gpuSharedBytes: undefined,
    });
  });

  it('skips a malformed entry and keeps the rest of the line', () => {
    const readings = parseMeterReply(
      `v2;${CONSOLE_HOST};garbage;0 1 2 3 4 5 6 - - - zero.exe;12 3 4;x 1 2 3 4 5 6 - - - y.exe;${AUDIO_SERVICE}`,
    );
    // pid 0 is no process, a short entry has no name, a pid must be digits.
    expect([...(readings?.keys() ?? [])]).toEqual([64188, 19340]);
  });

  it('keeps only the engines whose time it can read', () => {
    const readings = parseMeterReply(
      'v2;9 1 1 1 1 1 1 0 0 good_engtype_3D=20000000,=5,bad=,nokey,x_engtype_Copy=abc a.exe',
    );
    expect(readings?.get(9)?.gpuEngines).toEqual({ good_engtype_3D: 2 });
  });

  it('refuses a line from an older meter rather than misread its columns', () => {
    // What the meter before this one wrote: four figures, then the name.
    expect(
      parseMeterReply('36444 1090109440 1203245056 5312500000 electron.exe'),
    ).toBeUndefined();
    expect(parseMeterReply('v1;36444 1 2 3 4 5 6 - - - a.exe')).toBeUndefined();
    // The control: the same entry under this version reads.
    expect(
      parseMeterReply(`${METER_LINE_VERSION};36444 1 2 3 4 5 6 - - - a.exe`)
        ?.size,
    ).toBe(1);
  });

  it('reads an answer about nothing as nothing', () => {
    expect(parseMeterReply('v2\n')?.size).toBe(0);
  });
});
