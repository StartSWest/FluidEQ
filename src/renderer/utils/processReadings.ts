/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IAppProcess, IProcessPart } from '../../main/ipc/processes';

/**
 * How much history one rate is fitted over: CPU, reads and writes, and each
 * GPU engine, all over the same span of the same answers.
 *
 * A span of measurement, not a schedule: nothing waits for it. The list asks
 * for new figures a few times a second, and Windows charges CPU time in
 * scheduler ticks of 15.6 ms — so the plain difference of two totals a second
 * apart is off by up to 1.6 points either way, and read every frame it
 * flicked a steady 3.6% process between 1.5, 3.1 and 4.6 several times a
 * second in the harness. A least-squares slope through every sample of the
 * span averages that quantisation away (about 0.1 point of noise at 60
 * frames a second over two seconds), and still moves the moment the load
 * does. Reads, writes and GPU running time are exact counts with no tick, so
 * the same fit reads them as they are; fitting them the same way is what
 * makes all three describe the same two seconds.
 */
export const CPU_FIT_SPAN_MS = 2_000;

/**
 * How far a figure has to move before the table shows the new one.
 *
 * A working set wanders by a few hundred kilobytes and the fitted CPU by a
 * tenth of a core, and a number redrawn on every wobble cannot be read —
 * which is what the old one-second refresh was for. A leak climbing, a
 * spike, a process going quiet all move past these. The CPU band is in the
 * column's own unit, a share of the whole machine: on the 32 threads this was
 * measured on, a tenth of a core is 0.003 of it. The GPU band is a share of
 * one engine, which a scene drawing at a steady rate holds to within a few
 * tenths; the reads and writes band is fifty kilobytes a second.
 */
const MEMORY_BAND_MB = 2;
const CPU_BAND_PERCENT = 0.2;
const GPU_BAND_PERCENT = 0.3;
const IO_BAND_MB_PER_SECOND = 0.05;

const MEGABYTE = 1024 * 1024;

interface IPoint {
  at: number;
  cpu?: number;
  io?: number;
  gpu?: Readonly<Record<string, number>>;
}

/** What FluidEQ itself costs: the rows it owns, added the way each adds. */
export interface IProcessTotal {
  memoryMb: number;
  cpuPercent: number;
  /** Undefined while no row has a GPU figure yet. */
  gpuPercent?: number;
  gpuEngine?: string;
  ioMbPerSecond?: number;
  gpuMemoryMb?: number;
  gpuSharedMb?: number;
}

export interface IProcessReadings {
  /**
   * Folds in one answer from main and returns the rows to show, or undefined
   * when nothing visible changed — so a frame that moved no figure past its
   * band does not re-render the table.
   */
  take(rows: readonly IAppProcess[], at: number): IAppProcess[] | undefined;
  /** The total of the rows `take` last returned. */
  total(): IProcessTotal;
}

const settle = (
  shown: number | undefined,
  next: number | undefined,
  band: number,
  round: (value: number) => number,
): number | undefined => {
  if (next === undefined) {
    return undefined;
  }
  const rounded = round(next);
  // Zero is let through inside the band: a process that has gone idle must
  // not keep showing the 0.3% it had on the way down.
  if (
    shown === undefined ||
    Math.abs(next - shown) >= band ||
    (rounded === 0 && shown !== 0)
  ) {
    return rounded;
  }
  return shown;
};

const tenths = (value: number) => Math.round(value * 10) / 10;
const hundredths = (value: number) => Math.round(value * 100) / 100;

/**
 * The slope of one running total against wall time, per millisecond, through
 * every point that has it. Totals only grow, but a fit through quantised
 * steps can dip a hair below zero.
 */
const slope = (
  points: readonly IPoint[],
  read: (point: IPoint) => number | undefined,
): number => {
  const known = points.flatMap((point) => {
    const value = read(point);
    return value === undefined ? [] : [{ at: point.at, value }];
  });
  if (known.length < 2) {
    return 0;
  }
  const meanAt = known.reduce((sum, p) => sum + p.at, 0) / known.length;
  const meanValue = known.reduce((sum, p) => sum + p.value, 0) / known.length;
  let covariance = 0;
  let variance = 0;
  known.forEach((p) => {
    covariance += (p.at - meanAt) * (p.value - meanValue);
    variance += (p.at - meanAt) ** 2;
  });
  return variance === 0 ? 0 : Math.max(0, covariance / variance);
};

/** Seconds per millisecond as a percentage of one core, or of one engine. */
const PERCENT = 1e5;

/** A part's rates over the span, or undefined until the span is covered. */
interface IPartRates {
  cpu?: number;
  io?: number;
  gpu: Map<string, number>;
}

/**
 * The engine's type from the counters' name — what follows `engtype_` — as
 * Task Manager writes it: `VideoDecode` as "Video Decode". Some drivers name
 * no type at all (Intel's spare engines), which is no type rather than a
 * blank.
 */
export const engineType = (key: string): string | undefined => {
  const at = key.lastIndexOf('engtype_');
  const type = at < 0 ? '' : key.slice(at + 'engtype_'.length);
  return type
    ? type
        .replace(/_/g, ' ')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .trim() || undefined
    : undefined;
};

/** The busiest engine of a set of per-engine shares, Task Manager's GPU figure. */
const busiest = (
  engines: ReadonlyMap<string, number>,
): { percent: number; engine?: string } | undefined => {
  let best: { percent: number; engine?: string } | undefined;
  engines.forEach((percent, key) => {
    if (best === undefined || percent > best.percent) {
      best = { percent, engine: engineType(key) };
    }
  });
  return best;
};

const addEngines = (
  into: Map<string, number>,
  from: ReadonlyMap<string, number>,
) =>
  from.forEach((percent, key) => into.set(key, (into.get(key) ?? 0) + percent));

/** The same pid, role and figures — anything else is a row worth redrawing. */
const sameRow = (a: IAppProcess, b: IAppProcess) =>
  a.pid === b.pid &&
  a.role === b.role &&
  a.detail === b.detail &&
  a.isShared === b.isShared &&
  a.memoryMb === b.memoryMb &&
  a.cpuPercent === b.cpuPercent &&
  a.gpuPercent === b.gpuPercent &&
  a.gpuEngine === b.gpuEngine &&
  a.gpuMemoryMb === b.gpuMemoryMb &&
  a.gpuSharedMb === b.gpuSharedMb &&
  a.ioMbPerSecond === b.ioMbPerSecond &&
  (a.parts?.length ?? 0) === (b.parts?.length ?? 0);

const sameTotal = (a: IProcessTotal, b: IProcessTotal) =>
  a.memoryMb === b.memoryMb &&
  a.cpuPercent === b.cpuPercent &&
  a.gpuPercent === b.gpuPercent &&
  a.gpuEngine === b.gpuEngine &&
  a.ioMbPerSecond === b.ioMbPerSecond &&
  a.gpuMemoryMb === b.gpuMemoryMb &&
  a.gpuSharedMb === b.gpuSharedMb;

/** A sum over the values that are there; undefined if none is. */
const sumKnown = (values: readonly (number | undefined)[]) =>
  values.reduce<number | undefined>(
    (sum, value) => (value === undefined ? sum : (sum ?? 0) + value),
    undefined,
  );

/**
 * `cores` is how many logical processors the machine has. Every CPU figure
 * that arrives is a share of one of them, and the column shows a share of
 * all of them — Task Manager's unit, and the only one in which the rows add
 * up to a total that means something: a GPU process read 117% against one
 * core, which is a true number nobody could place.
 */
export const createProcessReadings = (cores: number): IProcessReadings => {
  const machine = Math.max(1, Math.round(cores));
  const series = new Map<number, IPoint[]>();
  let shown: IAppProcess[] = [];
  let shownTotal: IProcessTotal = { memoryMb: 0, cpuPercent: 0 };

  /**
   * Adds a point to a process's series and fits the span it now covers.
   *
   * No rates until the series spans a whole `CPU_FIT_SPAN_MS` — a dash, which
   * the footnote already explains, rather than a first figure fitted through
   * a handful of ticks. A total that went backwards means the pid now belongs
   * to a different process, so the old series is dropped and measuring
   * starts again.
   *
   * A GPU engine missing from a point has run nothing yet: an engine's
   * running time starts at zero, and the meter leaves engines at zero out.
   */
  const ratesFor = (part: IProcessPart, at: number): IPartRates | undefined => {
    const known = series.get(part.pid) ?? [];
    const last = known[known.length - 1];
    const wentBack =
      last !== undefined &&
      ((part.cpuSeconds !== undefined &&
        last.cpu !== undefined &&
        part.cpuSeconds < last.cpu) ||
        (part.ioBytes !== undefined &&
          last.io !== undefined &&
          part.ioBytes < last.io));
    const points = wentBack ? [] : known;
    points.push({
      at,
      ...(part.cpuSeconds === undefined ? {} : { cpu: part.cpuSeconds }),
      ...(part.ioBytes === undefined ? {} : { io: part.ioBytes }),
      ...(part.gpuEngines ? { gpu: part.gpuEngines } : {}),
    });
    // One point older than the span is kept, so the fit always covers the
    // whole of it; everything before that is spent.
    const firstInSpan = points.findIndex((p) => p.at > at - CPU_FIT_SPAN_MS);
    const trimmed = firstInSpan > 1 ? points.slice(firstInSpan - 1) : points;
    series.set(part.pid, trimmed);
    if (at - trimmed[0].at < CPU_FIT_SPAN_MS) {
      return undefined;
    }
    const engines = new Set(trimmed.flatMap((p) => Object.keys(p.gpu ?? {})));
    const gpu = new Map<string, number>();
    engines.forEach((key) =>
      gpu.set(key, slope(trimmed, (p) => p.gpu?.[key] ?? 0) * PERCENT),
    );
    return {
      ...(part.cpuSeconds === undefined
        ? {}
        : { cpu: (slope(trimmed, (p) => p.cpu) * PERCENT) / machine }),
      ...(part.ioBytes === undefined
        ? {}
        : { io: (slope(trimmed, (p) => p.io) * 1000) / MEGABYTE }),
      gpu,
    };
  };

  return {
    take: (rows, at) => {
      const previous = new Map(shown.map((row) => [row.pid, row]));
      // Per engine, summed over every row FluidEQ owns, for the total: the
      // app's busiest engine, never the sum of each row's busiest, which can
      // add up past what any one engine did.
      const ownedEngines = new Map<string, number>();
      let ownedIo: number | undefined;
      const next = rows.map((row): IAppProcess => {
        const last = previous.get(row.pid);
        // Without the meter a row is its own one part, with whatever running
        // total its source gave; one with none keeps the percentage it
        // arrived with.
        const parts: readonly IProcessPart[] =
          row.parts ??
          (row.cpuSeconds === undefined
            ? []
            : [{ pid: row.pid, cpuSeconds: row.cpuSeconds }]);
        const rates = parts.map((part) => ratesFor(part, at));
        // The row's own process decides whether it has figures yet; a tool a
        // chat started a moment ago adds its share once its own span is full.
        const own = rates[0];
        let cpu: number | undefined;
        if (parts.length === 0) {
          cpu =
            row.cpuPercent === undefined ? undefined : row.cpuPercent / machine;
        } else if (own?.cpu !== undefined) {
          cpu = sumKnown(rates.map((r) => r?.cpu));
        }
        const io =
          own?.io === undefined ? undefined : sumKnown(rates.map((r) => r?.io));
        const engines = new Map<string, number>();
        if (own) {
          rates.forEach((r) => {
            if (r) {
              addEngines(engines, r.gpu);
            }
          });
        }
        const top = busiest(engines);
        if (!row.isShared) {
          addEngines(ownedEngines, engines);
          if (io !== undefined) {
            ownedIo = (ownedIo ?? 0) + io;
          }
        }
        // Only the meter reads the GPU, and only where Windows has the
        // counters, which its GPU memory figure says (`processRows.ts`); a
        // zero anywhere else would claim a measurement nobody made.
        const gpuPercent =
          row.parts && row.gpuMemoryMb !== undefined && own
            ? settle(
                last?.gpuPercent,
                top?.percent ?? 0,
                GPU_BAND_PERCENT,
                tenths,
              )
            : undefined;
        return {
          pid: row.pid,
          role: row.role,
          detail: row.detail,
          ...(row.isShared ? { isShared: true } : {}),
          ...(row.parts ? { parts: row.parts } : {}),
          memoryMb: settle(
            last?.memoryMb,
            row.memoryMb,
            MEMORY_BAND_MB,
            Math.round,
          ),
          cpuPercent: settle(last?.cpuPercent, cpu, CPU_BAND_PERCENT, tenths),
          gpuPercent,
          // The engine named only while the figure says it is doing
          // something: "3D" beside a 0% is a guess about the past.
          gpuEngine:
            gpuPercent !== undefined && gpuPercent > 0
              ? (top?.engine ?? last?.gpuEngine)
              : undefined,
          gpuMemoryMb: settle(
            last?.gpuMemoryMb,
            row.gpuMemoryMb,
            MEMORY_BAND_MB,
            Math.round,
          ),
          gpuSharedMb: settle(
            last?.gpuSharedMb,
            row.gpuSharedMb,
            MEMORY_BAND_MB,
            Math.round,
          ),
          ioMbPerSecond: settle(
            last?.ioMbPerSecond,
            io,
            IO_BAND_MB_PER_SECOND,
            hundredths,
          ),
        };
      });

      // A process that has gone takes its history with it.
      const present = new Set(
        rows.flatMap((row) =>
          row.parts ? row.parts.map((part) => part.pid) : [row.pid],
        ),
      );
      [...series.keys()]
        .filter((pid) => !present.has(pid))
        .forEach((pid) => series.delete(pid));

      // What FluidEQ itself costs. The Windows audio service the engine runs
      // inside is shown but not added: most of what it holds and spends is
      // Windows' and the sound card's, not FluidEQ's.
      const owned = next.filter((row) => !row.isShared);
      const top = busiest(ownedEngines);
      const anyGpu = owned.some((row) => row.gpuPercent !== undefined);
      const gpuMemory = sumKnown(owned.map((row) => row.gpuMemoryMb));
      const gpuShared = sumKnown(owned.map((row) => row.gpuSharedMb));
      const gpuPercent = anyGpu
        ? settle(
            shownTotal.gpuPercent,
            top?.percent ?? 0,
            GPU_BAND_PERCENT,
            tenths,
          )
        : undefined;
      const ioTotal = settle(
        shownTotal.ioMbPerSecond,
        ownedIo,
        IO_BAND_MB_PER_SECOND,
        hundredths,
      );
      const total: IProcessTotal = {
        memoryMb: owned.reduce((sum, row) => sum + (row.memoryMb ?? 0), 0),
        cpuPercent: tenths(
          owned.reduce((sum, row) => sum + (row.cpuPercent ?? 0), 0),
        ),
        ...(gpuPercent === undefined ? {} : { gpuPercent }),
        ...(gpuPercent !== undefined && gpuPercent > 0 && top?.engine
          ? { gpuEngine: top.engine }
          : {}),
        ...(ioTotal === undefined ? {} : { ioMbPerSecond: ioTotal }),
        ...(gpuMemory === undefined ? {} : { gpuMemoryMb: gpuMemory }),
        ...(gpuShared === undefined ? {} : { gpuSharedMb: gpuShared }),
      };

      const changed =
        next.length !== shown.length ||
        next.some((row, index) => !sameRow(row, shown[index])) ||
        !sameTotal(total, shownTotal);
      shown = next;
      shownTotal = total;
      return changed ? next : undefined;
    },
    total: () => shownTotal,
  };
};
