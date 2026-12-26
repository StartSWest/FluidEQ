/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IAppProcess, IProcessPart } from '../../main/ipc/processes';

/**
 * The span every rate describes: CPU, reads and writes, and each GPU engine,
 * all between the same two answers.
 *
 * A span of measurement, not a schedule: nothing waits for it. Each rate is
 * what a running total grew by over the span, divided by the span, which is
 * exactly the share the column's head promises and what Task Manager works
 * out. A line fitted through eight answers of the span stood here before, to
 * calm a CPU column that was a share of one core; it weighs the middle of the
 * span over its ends, and beside the exact share on the running app
 * (2026-12-25, 25 s of it) it was off by up to 1.5 points of the GPU's 12,
 * and by 23 MB/s when the core wrote a file in one go.
 *
 * Two seconds, because Windows charges CPU time in ticks of 15.6 ms: over
 * this span one tick is 0.2 points on a PC of four processors and 0.02 on one
 * of 32.
 */
export const RATE_SPAN_MS = 2_000;

const MEGABYTE = 1024 * 1024;

interface IPoint {
  at: number;
  cpu?: number;
  io?: number;
  gpu?: Readonly<Record<string, number>>;
}

/** What FluidEQ itself costs: the rows it owns, added the way each adds. */
export interface IProcessTotal {
  memoryMb?: number;
  cpuPercent?: number;
  /** Undefined while no row has a GPU figure yet. */
  gpuPercent?: number;
  gpuEngine?: string;
  ioMbPerSecond?: number;
  gpuMemoryMb?: number;
  gpuSharedMb?: number;
}

export interface IProcessAnswer {
  rows: IAppProcess[];
  total: IProcessTotal;
}

export interface IProcessReadings {
  /** Folds in one answer from main and returns the rows and total to show. */
  take(rows: readonly IAppProcess[], at: number): IProcessAnswer;
}

/** What a running total grew by between two points, per second. */
const perSecond = (from: number, to: number, spanMs: number) =>
  ((to - from) * 1000) / spanMs;

/** Seconds of work a second, as a percentage of one core, or of one engine. */
const PERCENT = 100;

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

/**
 * The busiest engine of a set of per-engine shares, Task Manager's GPU figure,
 * and its type: only while it did something, since "3D" beside a 0% is a
 * guess about the past.
 */
const busiest = (
  engines: ReadonlyMap<string, number>,
): { gpuPercent: number; gpuEngine?: string } => {
  let percent = 0;
  let engine: string | undefined;
  engines.forEach((share, key) => {
    if (share > percent) {
      percent = share;
      engine = engineType(key);
    }
  });
  return { gpuPercent: percent, ...(engine ? { gpuEngine: engine } : {}) };
};

const addEngines = (
  into: Map<string, number>,
  from: ReadonlyMap<string, number>,
) =>
  from.forEach((percent, key) => into.set(key, (into.get(key) ?? 0) + percent));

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
 *
 * Nothing is rounded here: the table writes one decimal, and a total added up
 * from rounded rows was off by as much as every row's rounding together.
 */
export const createProcessReadings = (cores: number): IProcessReadings => {
  const machine = Math.max(1, Math.round(cores));
  const series = new Map<number, IPoint[]>();

  /**
   * Adds a point to a process's series and measures the span it now covers.
   *
   * No rates until the series spans a whole `RATE_SPAN_MS` — a dash, which
   * the foot of the list explains, rather than a first figure that is mostly
   * the list being opened. A total that went backwards means the pid now
   * belongs to a different process, so the old series is dropped and
   * measuring starts again.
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
    const now: IPoint = {
      at,
      ...(part.cpuSeconds === undefined ? {} : { cpu: part.cpuSeconds }),
      ...(part.ioBytes === undefined ? {} : { io: part.ioBytes }),
      ...(part.gpuEngines ? { gpu: part.gpuEngines } : {}),
    };
    const points = wentBack ? [now] : [...known, now];
    // One point as old as the span is kept, and nothing older than it.
    const firstInSpan = points.findIndex((p) => p.at > at - RATE_SPAN_MS);
    const trimmed = firstInSpan > 1 ? points.slice(firstInSpan - 1) : points;
    series.set(part.pid, trimmed);
    const [from] = trimmed;
    const span = at - from.at;
    if (span < RATE_SPAN_MS) {
      return undefined;
    }
    return {
      ...(now.cpu === undefined || from.cpu === undefined
        ? {}
        : { cpu: (perSecond(from.cpu, now.cpu, span) * PERCENT) / machine }),
      ...(now.io === undefined || from.io === undefined
        ? {}
        : { io: perSecond(from.io, now.io, span) / MEGABYTE }),
      gpu: new Map(
        Object.entries(now.gpu ?? {}).map(([key, seconds]) => [
          key,
          Math.max(0, perSecond(from.gpu?.[key] ?? 0, seconds, span)) * PERCENT,
        ]),
      ),
    };
  };

  return {
    take: (answered, at) => {
      // Per engine, summed over every row FluidEQ owns, for the total: the
      // app's busiest engine, never the sum of each row's busiest, which can
      // add up past what any one engine did.
      const ownedEngines = new Map<string, number>();
      const rows = answered.map((row): IAppProcess => {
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
        let cpuPercent: number | undefined;
        if (parts.length === 0) {
          cpuPercent =
            row.cpuPercent === undefined ? undefined : row.cpuPercent / machine;
        } else if (own?.cpu !== undefined) {
          cpuPercent = sumKnown(rates.map((r) => r?.cpu));
        }
        const engines = new Map<string, number>();
        if (own) {
          rates.forEach((r) => {
            if (r) {
              addEngines(engines, r.gpu);
            }
          });
        }
        if (!row.isShared) {
          addEngines(ownedEngines, engines);
        }
        return {
          pid: row.pid,
          role: row.role,
          detail: row.detail,
          ...(row.isShared ? { isShared: true } : {}),
          ...(row.parts ? { parts: row.parts } : {}),
          memoryMb: row.memoryMb,
          cpuPercent,
          // Only the meter reads the GPU, and only where Windows has the
          // counters, which its GPU memory figure says (`processRows.ts`); a
          // zero anywhere else would claim a measurement nobody made.
          ...(row.parts && row.gpuMemoryMb !== undefined && own
            ? busiest(engines)
            : {}),
          gpuMemoryMb: row.gpuMemoryMb,
          gpuSharedMb: row.gpuSharedMb,
          ioMbPerSecond:
            own?.io === undefined
              ? undefined
              : sumKnown(rates.map((r) => r?.io)),
        };
      });

      // A process that has gone takes its history with it.
      const present = new Set(
        answered.flatMap((row) =>
          row.parts ? row.parts.map((part) => part.pid) : [row.pid],
        ),
      );
      [...series.keys()]
        .filter((pid) => !present.has(pid))
        .forEach((pid) => series.delete(pid));

      // What FluidEQ itself costs. The Windows audio service the engine runs
      // inside is shown but not added: most of what it holds and spends is
      // Windows' and the sound card's, not FluidEQ's.
      const owned = rows.filter((row) => !row.isShared);
      const sumOf = (read: (row: IAppProcess) => number | undefined) =>
        sumKnown(owned.map(read));
      return {
        rows,
        total: {
          memoryMb: sumOf((row) => row.memoryMb),
          cpuPercent: sumOf((row) => row.cpuPercent),
          ...(owned.some((row) => row.gpuPercent !== undefined)
            ? busiest(ownedEngines)
            : {}),
          ioMbPerSecond: sumOf((row) => row.ioMbPerSecond),
          gpuMemoryMb: sumOf((row) => row.gpuMemoryMb),
          gpuSharedMb: sumOf((row) => row.gpuSharedMb),
        },
      };
    },
  };
};
