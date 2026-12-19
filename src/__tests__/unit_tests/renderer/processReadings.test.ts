/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Processes list's figures, asked for once per painted frame.
 *
 * Windows charges CPU time in 15.6 ms scheduler ticks, so a percentage taken
 * from two totals a moment apart flicks between neighbouring values on a
 * steady process, and a working set wanders by a few hundred kilobytes. What
 * is held here is that a steady process reads steady, a real change still
 * shows at once, and the table is only redrawn when a figure moved.
 */

import type { IAppProcess } from '../../../main/ipc/processes';
import {
  CPU_FIT_SPAN_MS,
  createProcessReadings,
} from '../../../renderer/utils/processReadings';

const TICK_S = 0.0156;
const FRAME_MS = 1000 / 60;

/** A process's CPU total as Windows reports it: whole scheduler ticks. */
const quantised = (seconds: number) => Math.floor(seconds / TICK_S) * TICK_S;

const row = (over: Partial<IAppProcess> = {}): IAppProcess => ({
  pid: 7,
  role: 'window',
  memoryMb: 300,
  cpuSeconds: 0,
  ...over,
});

/** Feeds `frames` answers of a process using `share` of a core. */
const run = (
  readings: ReturnType<typeof createProcessReadings>,
  {
    share,
    frames,
    from = 0,
    memory = () => 300,
  }: {
    share: number;
    frames: number;
    from?: number;
    memory?: (frame: number) => number;
  },
) => {
  const shown: Array<IAppProcess[] | undefined> = [];
  for (let frame = 0; frame < frames; frame += 1) {
    const at = from + frame * FRAME_MS;
    shown.push(
      readings.take(
        [
          row({
            cpuSeconds: quantised((at / 1000) * share),
            memoryMb: memory(frame),
          }),
        ],
        at,
      ),
    );
  }
  return shown;
};

describe('the CPU figure', () => {
  it('waits for a whole span of history before showing one', () => {
    const readings = createProcessReadings(1);
    const shown = run(readings, {
      share: 0.036,
      frames: Math.floor(CPU_FIT_SPAN_MS / FRAME_MS),
    });
    expect(shown[0]?.[0].cpuPercent).toBeUndefined();
    const last = shown.filter(Boolean).pop();
    expect(last?.[0].cpuPercent).toBeUndefined();
  });

  it('reads a steady process steadily, where the plain difference flicked', () => {
    const readings = createProcessReadings(1);
    const shown = run(readings, { share: 0.036, frames: 60 * 6 });
    const figures = new Set(
      shown
        .flatMap((rows) => rows ?? [])
        .map((entry) => entry.cpuPercent)
        .filter((value): value is number => value !== undefined),
    );
    // One figure, near the true 3.6%, from the moment it appears.
    expect(figures.size).toBe(1);
    expect([...figures][0]).toBeCloseTo(3.6, 0);

    // The control: the difference of totals one frame apart, which is what a
    // percentage over a frame is, jumps between nothing and a whole tick.
    const perFrame = new Set(
      Array.from({ length: 60 }, (_, frame) => {
        const before = quantised((frame * FRAME_MS * 0.036) / 1000);
        const after = quantised(((frame + 1) * FRAME_MS * 0.036) / 1000);
        return Math.round(((after - before) / (FRAME_MS / 1000)) * 100);
      }),
    );
    expect([...perFrame].sort((x, y) => x - y)).toEqual([0, 94]);
  });

  it('follows a process that gets busy', () => {
    const readings = createProcessReadings(1);
    run(readings, { share: 0.02, frames: 60 * 3 });
    const busy = run(readings, {
      share: 0.5,
      frames: 60 * 3,
      from: 3000,
    })
      .flatMap((rows) => rows ?? [])
      .pop();
    expect(busy?.cpuPercent).toBeGreaterThan(40);
  });

  it('starts measuring again when a pid comes back as a different process', () => {
    const readings = createProcessReadings(1);
    run(readings, { share: 0.5, frames: 60 * 3 });
    // The total went backwards: not the process that was measured.
    const reused = readings.take([row({ cpuSeconds: 0.01 })], 3100);
    expect(reused?.[0].cpuPercent).toBeUndefined();
  });

  it('keeps the percentage a row brought when it has no running total', () => {
    const readings = createProcessReadings(1);
    const shown = readings.take(
      [{ pid: 99, role: 'engine', memoryMb: 64, cpuPercent: 1.3 }],
      0,
    );
    expect(shown?.[0].cpuPercent).toBe(1.3);
  });
});

describe('the table', () => {
  it('holds a memory figure through a wobble, and shows a real move', () => {
    const readings = createProcessReadings(1);
    const shown = run(readings, {
      share: 0,
      frames: 30,
      memory: (frame) => 300 + (frame % 2),
    });
    // The first answer draws the table; the one-megabyte wobble never does.
    expect(shown[0]?.[0].memoryMb).toBe(300);
    expect(shown.slice(1).every((rows) => rows === undefined)).toBe(true);

    const grown = readings.take([row({ cpuSeconds: 0, memoryMb: 305 })], 1000);
    expect(grown?.[0].memoryMb).toBe(305);
  });

  it('lets a process that went idle show zero at once', () => {
    const readings = createProcessReadings(1);
    const first = readings.take(
      [{ pid: 99, role: 'engine', memoryMb: 300, cpuPercent: 0.3 }],
      10,
    );
    expect(first?.[0].cpuPercent).toBe(0.3);
    // The control: a move inside the band to anything but zero is held.
    expect(
      readings.take(
        [{ pid: 99, role: 'engine', memoryMb: 300, cpuPercent: 0.2 }],
        15,
      ),
    ).toBeUndefined();
    const idle = readings.take(
      [{ pid: 99, role: 'engine', memoryMb: 300, cpuPercent: 0 }],
      20,
    );
    // Inside the band, but zero is let through.
    expect(idle?.[0].cpuPercent).toBe(0);
  });

  it('redraws when a process comes or goes', () => {
    const readings = createProcessReadings(1);
    readings.take([row()], 0);
    expect(readings.take([row()], 10)).toBeUndefined();
    expect(
      readings.take([row(), row({ pid: 8, role: 'graphics' })], 20),
    ).toHaveLength(2);
    expect(readings.take([row()], 30)).toHaveLength(1);
  });
});

describe('the GPU, reads and writes, and the total', () => {
  const ENGINE_3D = 'luid_0x0_0x1_phys_0_eng_0_engtype_3D';
  const ENGINE_COPY = 'luid_0x0_0x1_phys_0_eng_4_engtype_Copy';
  const ENGINE_DECODE = 'luid_0x0_0x2_phys_0_eng_1_engtype_VideoDecode';

  /**
   * A row as main sends it with the meter running: its own part, and any it
   * counts besides, each with running totals that grew at the given rates
   * (shares of one engine, megabytes a second) since time zero.
   */
  const metered = (
    pid: number,
    at: number,
    parts: {
      pid: number;
      engines?: Record<string, number>;
      ioMbPerSecond?: number;
    }[],
    over: Partial<IAppProcess> = {},
  ): IAppProcess => ({
    pid,
    role: 'graphics',
    memoryMb: 100,
    gpuMemoryMb: 50,
    parts: parts.map((part) => ({
      pid: part.pid,
      cpuSeconds: 0,
      ioBytes: ((part.ioMbPerSecond ?? 0) * 1024 * 1024 * at) / 1000,
      ...(part.engines
        ? {
            gpuEngines: Object.fromEntries(
              Object.entries(part.engines).map(([key, share]) => [
                key,
                (share / 100) * (at / 1000),
              ]),
            ),
          }
        : {}),
    })),
    ...over,
  });

  const feed = (rowsAt: (at: number) => IAppProcess[], frames = 60 * 3) => {
    const readings = createProcessReadings(32);
    let last: IAppProcess[] | undefined;
    for (let frame = 0; frame <= frames; frame += 1) {
      last = readings.take(rowsAt(frame * FRAME_MS), frame * FRAME_MS) ?? last;
    }
    return { rows: last ?? [], total: readings.total() };
  };

  it('shows the busiest engine, as Task Manager’s GPU column does, and names it', () => {
    const { rows } = feed((at) => [
      metered(1, at, [
        { pid: 1, engines: { [ENGINE_3D]: 18, [ENGINE_COPY]: 3 } },
      ]),
    ]);
    expect(rows[0].gpuPercent).toBeCloseTo(18, 0);
    expect(rows[0].gpuEngine).toBe('3D');
  });

  it('adds a row’s parts engine by engine before choosing the busiest', () => {
    const { rows } = feed((at) => [
      metered(1, at, [
        { pid: 1, engines: { [ENGINE_3D]: 10, [ENGINE_COPY]: 12 } },
        { pid: 2, engines: { [ENGINE_3D]: 6 } },
      ]),
    ]);
    // 3D is 16 across the two, more than Copy's 12.
    expect(rows[0].gpuPercent).toBeCloseTo(16, 0);
    expect(rows[0].gpuEngine).toBe('3D');
  });

  it('reads an engine that first ran mid-span as having been at zero before', () => {
    // The meter leaves an engine at zero out of its answer; it starts to run
    // at one second and runs at 40% from then on.
    const { rows } = feed(
      (at) => [
        metered(1, at, [
          {
            pid: 1,
            ...(at < 1000
              ? {}
              : { engines: { [ENGINE_DECODE]: 40 * (1 - 1000 / at) } }),
          },
        ]),
      ],
      60 * 2,
    );
    // A straight line fitted through zeros for the first second and 40% for
    // the second: half of 40 over the two seconds. Read from the engine's
    // first appearance alone it would say the whole 40, and kept for a span
    // of its own it would say nothing yet.
    expect(rows[0].gpuPercent).toBeGreaterThan(15);
    expect(rows[0].gpuPercent).toBeLessThan(30);
    expect(rows[0].gpuEngine).toBe('Video Decode');
  });

  it('works out reads and writes over the same span as CPU', () => {
    const { rows } = feed((at) => [
      metered(1, at, [
        { pid: 1, ioMbPerSecond: 6.3 },
        { pid: 2, ioMbPerSecond: 0.2 },
      ]),
    ]);
    expect(rows[0].ioMbPerSecond).toBeCloseTo(6.5, 1);
  });

  it('claims no GPU figure where the counters gave none', () => {
    const { rows } = feed((at) => [
      metered(1, at, [{ pid: 1 }], { gpuMemoryMb: undefined }),
      // The control: the same row with the counters there reads zero.
      metered(2, at, [{ pid: 2 }]),
    ]);
    expect(rows[0].gpuPercent).toBeUndefined();
    expect(rows[1].gpuPercent).toBe(0);
  });

  it('totals the app’s engines, never the sum of each row’s busiest', () => {
    const { total } = feed((at) => [
      metered(1, at, [{ pid: 1, engines: { [ENGINE_3D]: 20 } }]),
      metered(2, at, [{ pid: 2, engines: { [ENGINE_COPY]: 15 } }]),
      metered(3, at, [{ pid: 3, engines: { [ENGINE_3D]: 10 } }], {
        isShared: true,
      }),
    ]);
    // 3D at 20 (the shared row is left out), Copy at 15: the busiest is 20,
    // where adding each row's busiest would have said 35.
    expect(total.gpuPercent).toBeCloseTo(20, 0);
    expect(total.gpuEngine).toBe('3D');
    expect(total.memoryMb).toBe(200);
    expect(total.gpuMemoryMb).toBe(100);
  });
});
