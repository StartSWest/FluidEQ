/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Processes list's figures, from one answer a second.
 *
 * Every rate is a share of the last two seconds, to be set beside Task
 * Manager's, so what is held here is that it is exactly that share, whatever
 * the work did inside the span, and that rows and total are added up from the
 * same unrounded figures.
 */

import type { IAppProcess } from '../../../main/ipc/processes';
import {
  RATE_SPAN_MS,
  createProcessReadings,
} from '../../../renderer/utils/processReadings';

const row = (over: Partial<IAppProcess> = {}): IAppProcess => ({
  pid: 7,
  role: 'window',
  memoryMb: 300,
  cpuSeconds: 0,
  ...over,
});

describe('the CPU figure', () => {
  it('waits for a whole span of history before showing one', () => {
    const readings = createProcessReadings(1);
    readings.take([row({ cpuSeconds: 0 })], 0);
    const early = readings.take([row({ cpuSeconds: 0.05 })], RATE_SPAN_MS - 1);
    expect(early.rows[0].cpuPercent).toBeUndefined();
    const late = readings.take([row({ cpuSeconds: 0.1 })], RATE_SPAN_MS);
    expect(late.rows[0].cpuPercent).toBeCloseTo(5);
  });

  it('is the exact share of the last two seconds, wherever in them the work was', () => {
    // A quarter of a second of work in the first quarter, and none after.
    const readings = createProcessReadings(1);
    const last = [0, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25]
      .map((cpuSeconds, quarter) =>
        readings.take([row({ cpuSeconds })], quarter * 250),
      )
      .pop();
    // An eighth of the span. The line the list used to fit through these nine
    // answers, which weighs the middle of the span over its ends, said 6.7.
    expect(last?.rows[0].cpuPercent).toBeCloseTo(12.5);
  });

  it('forgets what is older than the span', () => {
    const readings = createProcessReadings(1);
    // Busy for a second, then idle: gone from the figure two seconds later.
    const shares = [0, 1, 1, 1, 1].map(
      (cpuSeconds, second) =>
        readings.take([row({ cpuSeconds })], second * 1000).rows[0].cpuPercent,
    );
    expect(shares).toEqual([undefined, undefined, 50, 0, 0]);
  });

  it('is a share of the whole machine', () => {
    const readings = createProcessReadings(32);
    readings.take([row({ cpuSeconds: 0 })], 0);
    const { rows } = readings.take([row({ cpuSeconds: 0.64 })], 2000);
    // 0.32 s of work a second is a third of one of 32 processors.
    expect(rows[0].cpuPercent).toBeCloseTo(1);
  });

  it('starts measuring again when a pid comes back as a different process', () => {
    const readings = createProcessReadings(1);
    readings.take([row({ cpuSeconds: 10 })], 0);
    // The control: the same process a span later has its figure.
    expect(
      readings.take([row({ cpuSeconds: 11 })], 2000).rows[0].cpuPercent,
    ).toBeCloseTo(50);
    // The total went backwards: not the process that was measured.
    expect(
      readings.take([row({ cpuSeconds: 0.01 })], 3000).rows[0].cpuPercent,
    ).toBeUndefined();
  });

  it('keeps the percentage a row brought when it has no running total', () => {
    const readings = createProcessReadings(2);
    const { rows } = readings.take(
      [{ pid: 99, role: 'engine', memoryMb: 64, cpuPercent: 1.3 }],
      0,
    );
    expect(rows[0].cpuPercent).toBeCloseTo(0.65);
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

  /** Three answers, one a second: the last covers one whole span. */
  const feed = (rowsAt: (at: number) => IAppProcess[]) => {
    const readings = createProcessReadings(32);
    readings.take(rowsAt(0), 0);
    readings.take(rowsAt(1000), 1000);
    return readings.take(rowsAt(2000), 2000);
  };

  it('shows the busiest engine, as Task Manager’s GPU column does, and names it', () => {
    const { rows } = feed((at) => [
      metered(1, at, [
        { pid: 1, engines: { [ENGINE_3D]: 18, [ENGINE_COPY]: 3 } },
      ]),
    ]);
    expect(rows[0].gpuPercent).toBeCloseTo(18);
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
    expect(rows[0].gpuPercent).toBeCloseTo(16);
    expect(rows[0].gpuEngine).toBe('3D');
  });

  it('reads an engine that first ran mid-span as having been at zero before', () => {
    // The meter leaves an engine at zero out of its answer; this one starts
    // after the first answer and has run 0.4 s by the third.
    const { rows } = feed((at) => [
      metered(1, at, [
        { pid: 1, ...(at < 1000 ? {} : { engines: { [ENGINE_DECODE]: 20 } }) },
      ]),
    ]);
    expect(rows[0].gpuPercent).toBeCloseTo(20);
    expect(rows[0].gpuEngine).toBe('Video Decode');
  });

  it('works out reads and writes over the same span as CPU', () => {
    const { rows } = feed((at) => [
      metered(1, at, [
        { pid: 1, ioMbPerSecond: 6.3 },
        { pid: 2, ioMbPerSecond: 0.2 },
      ]),
    ]);
    expect(rows[0].ioMbPerSecond).toBeCloseTo(6.5);
  });

  it('claims no GPU figure where the counters gave none', () => {
    const { rows } = feed((at) => [
      metered(1, at, [{ pid: 1 }], { gpuMemoryMb: undefined }),
      // The control: the same row with the counters there reads zero, and
      // names no engine for it.
      metered(2, at, [{ pid: 2 }]),
    ]);
    expect(rows[0].gpuPercent).toBeUndefined();
    expect(rows[1].gpuPercent).toBe(0);
    expect(rows[1].gpuEngine).toBeUndefined();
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
    expect(total.gpuPercent).toBeCloseTo(20);
    expect(total.gpuEngine).toBe('3D');
    expect(total.memoryMb).toBe(200);
    expect(total.gpuMemoryMb).toBe(100);
  });

  it('adds the rows up before anything is rounded', () => {
    const { total } = feed((at) =>
      [1, 2, 3, 4].map((pid) =>
        metered(pid, at, [{ pid, ioMbPerSecond: 0.04 }], { memoryMb: 0.4 }),
      ),
    );
    // Four helpers of 0.4 MB are 1.6, where four rounded rows were none.
    expect(total.memoryMb).toBeCloseTo(1.6);
    expect(total.ioMbPerSecond).toBeCloseTo(0.16);
  });

  it('has no total before the first answer measured anything', () => {
    const { total } = createProcessReadings(1).take(
      [row({ memoryMb: undefined })],
      0,
    );
    expect(total.memoryMb).toBeUndefined();
    expect(total.cpuPercent).toBeUndefined();
  });
});
