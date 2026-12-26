/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Reading what the FluidEQ Engine writes about each output. The text below is
 * the engine's own, as `native/system-apo/tests/status_test.cpp` pins it: a
 * field one side names differently fails as "the engine is not running" on a
 * machine where it is.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import type { IEngineHealth } from 'common/engineHealth';
import {
  createEngineHealthMonitor,
  isProcessAlive,
  parseEngineStatus,
  readEngineHealth,
} from 'main/engineHealth';
import folderIsWatched from '../../utils/folderIsWatched';

const ENGINE_TEXT =
  '{"version":1,"endpoint":"{947B0242-A1CF-4483-A44E-B72DA462C901}",' +
  '"pid":4242,"locked":true,"processing":true,"owner":true,' +
  '"reason":"","problems":[],"channels":2,"room":"off",' +
  '"at":"2026-09-11T12:00:00.000Z"}\r\n';

const status = (fields: Record<string, unknown>) =>
  `${JSON.stringify({
    version: 1,
    endpoint: '{AAAA}',
    pid: 7,
    locked: true,
    processing: true,
    owner: true,
    reason: '',
    problems: [],
    at: 't',
    ...fields,
  })}\r\n`;

let root: string;

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-engine-health-'));
});

afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
  jest.restoreAllMocks();
});

describe('parseEngineStatus', () => {
  it('reads the channel count and the room state, and leaves out what it does not know', () => {
    expect(parseEngineStatus(ENGINE_TEXT)).toEqual(
      expect.objectContaining({ channels: 2, room: 'off' }),
    );
    expect(parseEngineStatus(status({ channels: 8, room: '7.1' }))).toEqual(
      expect.objectContaining({ channels: 8, room: '7.1' }),
    );
    // An engine from before the room says neither; a newer engine's word
    // this app does not know is not guessed at.
    const older = parseEngineStatus(status({}));
    expect(older).not.toHaveProperty('channels');
    expect(older).not.toHaveProperty('room');
    expect(parseEngineStatus(status({ room: 'atmos', channels: -1 }))).toEqual(
      expect.not.objectContaining({ room: 'atmos' }),
    );
    expect(parseEngineStatus(status({ channels: -1 }))).not.toHaveProperty(
      'channels',
    );
  });

  it('reads whether sound has reached the engine, and tells silence from an older engine', () => {
    // The field the bypassed-engine card stands on. False has to survive the
    // read: it is the one thing that tells an engine Windows is playing
    // around from one that is working, and every other field agrees with the
    // working one.
    expect(parseEngineStatus(status({ carried: false }))).toEqual(
      expect.objectContaining({ carried: false }),
    );
    expect(parseEngineStatus(status({ carried: true }))).toEqual(
      expect.objectContaining({ carried: true }),
    );
    // An engine from before the field says nothing, which is not false: read
    // as false it would put the card on every output of every machine whose
    // engine has not been updated.
    expect(parseEngineStatus(status({}))).not.toHaveProperty('carried');
    expect(parseEngineStatus(status({ carried: 'yes' }))).not.toHaveProperty(
      'carried',
    );
  });

  it('reads the phase fallback written by the native engine', () => {
    expect(
      parseEngineStatus(status({ problems: ['eq-phase'] }))?.problems,
    ).toEqual(['eq-phase']);
    expect(parseEngineStatus(status({ problems: [] }))?.problems).toEqual([]);
  });
  it('reads the text the engine writes', () => {
    expect(parseEngineStatus(ENGINE_TEXT)).toEqual({
      endpoint: '{947B0242-A1CF-4483-A44E-B72DA462C901}',
      pid: 4242,
      locked: true,
      processing: true,
      owner: true,
      problems: [],
      channels: 2,
      room: 'off',
    });
  });

  it('reads the finished song the engine writes', () => {
    // `a_finished_song` in status_test.cpp, byte for byte.
    const text =
      '{"version":1,"endpoint":"{AAAA}","pid":7,"locked":true,' +
      '"processing":true,"owner":true,"reason":"","problems":[],' +
      '"lastSong":{"id":"00000000000a11ce","level":-11.84,' +
      '"peak":-0.63,"seconds":184.25},"at":"t"}\r\n';
    expect(parseEngineStatus(text)?.lastSong).toEqual({
      id: '00000000000a11ce',
      levelLufs: -11.84,
      peakDb: -0.63,
      seconds: 184.25,
    });
    // Positive control for the field being optional.
    expect(parseEngineStatus(ENGINE_TEXT)).not.toHaveProperty('lastSong');
  });

  it.each([
    [
      'an id that is not sixteen hex digits',
      { id: 'a11ce', level: -12, peak: -1, seconds: 60 },
    ],
    [
      'an upper-case id the engine never writes',
      { id: '00000000000A11CE', level: -12, peak: -1, seconds: 60 },
    ],
    [
      'a level that is not a number',
      { id: '00000000000a11ce', level: '-12', peak: -1, seconds: 60 },
    ],
    ['no seconds', { id: '00000000000a11ce', level: -12, peak: -1 }],
  ])(
    'drops a finished song with %s, and keeps the status',
    (_label, lastSong) => {
      const parsed = parseEngineStatus(status({ lastSong }));
      expect(parsed?.locked).toBe(true);
      expect(parsed).not.toHaveProperty('lastSong');
    },
  );

  /**
   * A second output played from another output's engine, as
   * `a_second_output` in status_test.cpp writes it once its own graph reports
   * 20 ms: a field renamed on one side reads as an output playing nothing on
   * a machine where it plays.
   */
  it('reads a second output played from another output’s engine', () => {
    const text =
      '{"version":1,"endpoint":"{BBBB}","pid":7,"locked":true,' +
      '"processing":false,"carried":false,"owner":true,' +
      '"reason":"","problems":[],"channels":0,"room":"off",' +
      '"rate":0,"latency":0,"latencyParts":{},"latencyActive":[],' +
      '"gameMode":false,"split":{"from":' +
      '"{0a0a0a0a-1111-2222-3333-444455556666}","state":"playing",' +
      '"lagMs":12.74,"sourceDspMs":0.00,"outputEqMs":20.00,' +
      '"underruns":2},"at":"t"}\r\n';
    expect(parseEngineStatus(text)?.split).toEqual({
      from: '{0A0A0A0A-1111-2222-3333-444455556666}',
      state: 'playing',
      lagMs: 12.74,
      underruns: 2,
      sourceDspMs: 0,
      outputEqMs: 20,
    });
    // Positive control for the field being optional.
    expect(parseEngineStatus(ENGINE_TEXT)).not.toHaveProperty('split');
  });

  it.each([
    ['a source that is not an endpoint', { from: 'main', state: 'playing' }],
    ['a state the engine never writes', { state: 'paused' }],
    ['a negative lag', { lagMs: -1 }],
    ['a fractional underrun count', { underruns: 1.5 }],
  ])('drops a second output with %s, and keeps the status', (_label, bad) => {
    const split = {
      from: '{0a0a0a0a-1111-2222-3333-444455556666}',
      state: 'playing',
      lagMs: 12.74,
      underruns: 2,
      ...bad,
    };
    const parsed = parseEngineStatus(status({ split }));
    expect(parsed?.locked).toBe(true);
    expect(parsed).not.toHaveProperty('split');
  });

  /**
   * How long the engine's blocks take, as `how_long_blocks_take` in
   * status_test.cpp writes it — the reading a bug report needs to say whether
   * the engine was too slow for the machine (GitHub issue 30).
   */
  it('reads how long the engine’s blocks take', () => {
    const text =
      '{"version":1,"endpoint":"{CCCC}","pid":7,"locked":true,' +
      '"processing":true,"carried":false,"owner":true,' +
      '"reason":"","problems":[],"channels":0,"room":"off",' +
      '"rate":0,"latency":0,"latencyParts":{},"latencyActive":[],' +
      '"gameMode":false,"load":{"blocks":102,"overHalf":1,' +
      '"slowestMs":6.05,"periodMs":11.00},"at":"t"}\r\n';
    expect(parseEngineStatus(text)?.load).toEqual({
      blocks: 102,
      overHalf: 1,
      slowestMs: 6.05,
      periodMs: 11,
    });
    // Positive control for the field being optional.
    expect(parseEngineStatus(ENGINE_TEXT)).not.toHaveProperty('load');
  });

  /**
   * A mic's load, with its voice cleaner's late blocks and hops, exactly as
   * status_test.cpp writes it; an output's load has neither.
   */
  it('reads how often the voice cleaner was late, where one runs', () => {
    const text =
      '{"version":1,"endpoint":"{CCCC}","pid":7,"locked":true,' +
      '"processing":true,"carried":false,"owner":true,' +
      '"reason":"","problems":[],"channels":0,"room":"off",' +
      '"rate":0,"latency":0,"latencyParts":{},"latencyActive":[],' +
      '"gameMode":false,"load":{"blocks":102,"overHalf":1,' +
      '"slowestMs":6.05,"periodMs":11.00,"voiceLate":3,"voiceHops":1},' +
      '"at":"t"}\r\n';
    expect(parseEngineStatus(text)?.load).toEqual({
      blocks: 102,
      overHalf: 1,
      slowestMs: 6.05,
      periodMs: 11,
      voiceLate: 3,
      voiceHops: 1,
    });
  });

  it.each([
    ['a late count with no hops', { voiceLate: 3 }],
    ['hops with no late count', { voiceHops: 1 }],
    ['a fractional late count', { voiceLate: 1.5, voiceHops: 1 }],
    ['no hops at all', { voiceLate: 0, voiceHops: 0 }],
  ])('drops a voice load with %s, and keeps the status', (_label, bad) => {
    const load = {
      blocks: 102,
      overHalf: 1,
      slowestMs: 6.05,
      periodMs: 11,
      ...bad,
    };
    const parsed = parseEngineStatus(status({ load }));
    expect(parsed?.locked).toBe(true);
    expect(parsed).not.toHaveProperty('load');
  });

  it.each([
    ['a fractional block count', { blocks: 1.5 }],
    ['more blocks over half than blocks', { overHalf: 103 }],
    ['a negative slowest block', { slowestMs: -1 }],
    ['a block that lasts no time', { periodMs: 0 }],
    ['a period that is not a number', { periodMs: '11' }],
  ])('drops a load with %s, and keeps the status', (_label, bad) => {
    const load = {
      blocks: 102,
      overHalf: 1,
      slowestMs: 6.05,
      periodMs: 11,
      ...bad,
    };
    const parsed = parseEngineStatus(status({ load }));
    expect(parsed?.locked).toBe(true);
    expect(parsed).not.toHaveProperty('load');
  });

  /** The source analysis block as `status_json.cpp` writes it. */
  it('reads the source analysis the engine reports', () => {
    const sourceAnalysis = {
      version: 2,
      kind: 'library',
      owner: 'engine',
      source: '0123456789abcdef',
      epoch: 3,
      revision: 1730000000123,
      ready: true,
      voiceReady: false,
    };
    expect(
      parseEngineStatus(status({ sourceAnalysis }))?.sourceAnalysis,
    ).toEqual({
      version: 2,
      kind: 'library',
      owner: 'engine',
      epoch: 3,
      revision: 1730000000123,
      ready: true,
      voiceReady: false,
    });
    // The old engine cannot promise the new foreground policy. Keep the
    // overall engine status, but do not grant it analysed-source ownership.
    const old = parseEngineStatus(
      status({ sourceAnalysis: { ...sourceAnalysis, version: 1 } }),
    );
    expect(old?.locked).toBe(true);
    expect(old).not.toHaveProperty('sourceAnalysis');
    // An owner the app does not know is not half read.
    expect(
      parseEngineStatus(
        status({ sourceAnalysis: { ...sourceAnalysis, owner: 'player' } }),
      ),
    ).not.toHaveProperty('sourceAnalysis');
  });

  it('keeps problem codes it does not know, for an engine newer than the app', () => {
    expect(
      parseEngineStatus(
        status({ problems: ['convolution', 'from-the-future'] }),
      )?.problems,
    ).toEqual(['convolution', 'from-the-future']);
  });

  it('ignores fields it does not know', () => {
    expect(parseEngineStatus(status({ extra: 1 }))?.locked).toBe(true);
  });

  it("keeps the engine's own reason for passing an output through", () => {
    // Written by every engine since status files existed and thrown away
    // until 1.7.1 — the one line that says which of five failures it is.
    expect(
      parseEngineStatus(status({ reason: 'FluidEQ is not running' }))?.reason,
    ).toBe('FluidEQ is not running');
    // Empty means it is processing, and is left out rather than carried.
    expect(parseEngineStatus(status({ reason: '' }))?.reason).toBeUndefined();
    expect(parseEngineStatus(status({ reason: 7 }))?.reason).toBeUndefined();
  });

  it('bounds a reason from an engine newer than this app', () => {
    const long = 'x'.repeat(500);
    expect(parseEngineStatus(status({ reason: long }))?.reason).toHaveLength(
      200,
    );
  });

  it.each([
    ['not JSON', 'status'],
    ['an array', '[]'],
    ['another version', status({ version: 2 })],
    ['no owner field, from before it existed', status({ owner: undefined })],
    ['a pid that is not a whole number', status({ pid: 1.5 })],
    ['a problem that is not a string', status({ problems: [3] })],
    ['a lock that is not a boolean', status({ locked: 'yes' })],
  ])('refuses %s', (_label, text) => {
    expect(parseEngineStatus(text)).toBeUndefined();
  });

  it('spells every endpoint the same way', () => {
    expect(parseEngineStatus(status({ endpoint: '{abcd-ef}' }))?.endpoint).toBe(
      '{ABCD-EF}',
    );
  });
});

describe('isProcessAlive', () => {
  it('finds this process', () => {
    expect(isProcessAlive(process.pid)).toBe(true);
  });

  it('counts a process it may not open as alive', () => {
    // The engine's audio process runs as LOCAL SERVICE: Windows refuses to
    // let this user open it, which is not the same as it being gone.
    jest.spyOn(process, 'kill').mockImplementation(() => {
      throw Object.assign(new Error('denied'), { code: 'EPERM' });
    });
    expect(isProcessAlive(1234)).toBe(true);
  });

  it('counts a process that is not there as gone', () => {
    jest.spyOn(process, 'kill').mockImplementation(() => {
      throw Object.assign(new Error('no such process'), { code: 'ESRCH' });
    });
    expect(isProcessAlive(1234)).toBe(false);
  });

  it('never asks about pids that cannot be a process', () => {
    const kill = jest.spyOn(process, 'kill');
    expect(isProcessAlive(0)).toBe(false);
    expect(isProcessAlive(-1)).toBe(false);
    expect(kill).not.toHaveBeenCalled();
  });
});

describe('readEngineHealth', () => {
  it('reads every output, and only the status files', async () => {
    fs.writeFileSync(
      path.join(root, 'status-{BBBB}.json'),
      status({ endpoint: '{BBBB}' }),
    );
    fs.writeFileSync(
      path.join(root, 'status-{AAAA}.json'),
      status({ problems: ['dsp-rack'] }),
    );
    // Beside them in the real root: the log, a temporary a write left, and
    // the configuration folder.
    fs.writeFileSync(path.join(root, 'engine.log'), 'log');
    fs.writeFileSync(path.join(root, 'status-{CCCC}.json.99.tmp'), status({}));
    fs.mkdirSync(path.join(root, 'config'));

    const health = await readEngineHealth(root, () => true);

    expect(health.outputs.map((output) => output.endpoint)).toEqual([
      '{AAAA}',
      '{BBBB}',
    ]);
    expect(health.outputs[0].problems).toEqual(['dsp-rack']);
  });

  it('takes the lock back from an audio process that is gone', async () => {
    fs.writeFileSync(
      path.join(root, 'status-{AAAA}.json'),
      status({ pid: 11 }),
    );
    fs.writeFileSync(
      path.join(root, 'status-{BBBB}.json'),
      status({ endpoint: '{BBBB}', pid: 22 }),
    );

    const health = await readEngineHealth(root, (pid) => pid === 22);

    // Positive control beside it: the live one keeps its lock.
    expect(health.outputs).toEqual([
      expect.objectContaining({ endpoint: '{AAAA}', locked: false }),
      expect.objectContaining({ endpoint: '{BBBB}', locked: true }),
    ]);
  });

  it('answers nothing for a machine that never had the engine', async () => {
    await expect(
      readEngineHealth(path.join(root, 'missing'), () => true),
    ).resolves.toEqual({ outputs: [] });
  });

  it('skips a file it cannot parse rather than failing the rest', async () => {
    fs.writeFileSync(path.join(root, 'status-{AAAA}.json'), 'garbage');
    fs.writeFileSync(
      path.join(root, 'status-{BBBB}.json'),
      status({ endpoint: '{BBBB}' }),
    );

    const health = await readEngineHealth(root, () => true);

    expect(health.outputs.map((output) => output.endpoint)).toEqual(['{BBBB}']);
  });
});

describe('createEngineHealthMonitor', () => {
  it('shares one waiting read between requests that arrive together', async () => {
    const monitor = createEngineHealthMonitor(
      root,
      () => undefined,
      () => true,
    );
    const first = monitor.read();
    const second = monitor.read();
    expect(second).toBe(first);
    await first;
    // Once one has started, the next request gets a read of its own.
    expect(monitor.read()).not.toBe(first);
    monitor.close();
  });

  it('tells the listener only when what the engine says changes', async () => {
    const heard: IEngineHealth[] = [];
    const monitor = createEngineHealthMonitor(
      root,
      (health) => heard.push(health),
      () => true,
    );
    fs.writeFileSync(path.join(root, 'status-{AAAA}.json'), status({}));

    await monitor.read();
    await monitor.read();

    expect(heard).toHaveLength(1);
    monitor.close();
  });

  it('follows a status the engine renames into place', async () => {
    let resolveChange: (health: IEngineHealth) => void = () => undefined;
    const changed = new Promise<IEngineHealth>((resolve) => {
      resolveChange = resolve;
    });
    const monitor = createEngineHealthMonitor(
      root,
      (health) => {
        if (health.outputs.length > 0) {
          resolveChange(health);
        }
      },
      () => true,
    );
    await monitor.read();
    const stopLooking = await folderIsWatched(root);

    // The engine's own way of writing: aside, then renamed over.
    const aside = path.join(root, 'status-{AAAA}.json.7.tmp');
    fs.writeFileSync(aside, status({ problems: ['unwatched'] }));
    fs.renameSync(aside, path.join(root, 'status-{AAAA}.json'));

    const health = await changed;
    expect(health.outputs[0]).toEqual(
      expect.objectContaining({ endpoint: '{AAAA}', problems: ['unwatched'] }),
    );
    monitor.close();
    stopLooking();
  });

  it('starts watching a root that appears after the first read', async () => {
    const late = path.join(root, 'engine');
    let resolveChange: () => void = () => undefined;
    const changed = new Promise<void>((resolve) => {
      resolveChange = resolve;
    });
    const monitor = createEngineHealthMonitor(
      late,
      (health) => {
        if (health.outputs.length > 0) {
          resolveChange();
        }
      },
      () => true,
    );
    await expect(monitor.read()).resolves.toEqual({ outputs: [] });

    fs.mkdirSync(late);
    await monitor.read(); // The window asks again; now there is a root.
    const stopLooking = await folderIsWatched(late);
    fs.writeFileSync(path.join(late, 'status-{AAAA}.json'), status({}));

    await changed;
    monitor.close();
    stopLooking();
  });
});
