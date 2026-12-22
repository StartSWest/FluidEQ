/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { once } from 'events';
import type { IBrowser, IProcessTime } from './browser';

/** What the page's own counters say (`Performance.getMetrics`). */
export type TPageCounters = Record<string, number>;

/** One process's memory: all of it that is its own, and what it is made of. */
export interface IProcessMemory {
  role: string;
  privateMb: number;
  parts: Record<string, number>;
}

const MB = 1024 * 1024;

/** A length of time is what is being measured here, so a clock ends it. */
export const spend = (seconds: number) =>
  once(AbortSignal.timeout(seconds * 1000), 'abort');

export const countersOf = async (window: IBrowser): Promise<TPageCounters> => {
  const { metrics } = await window.page<{
    metrics: { name: string; value: number }[];
  }>('Performance.getMetrics');
  return Object.fromEntries(metrics.map(({ name, value }) => [name, value]));
};

const cpuOf = async (window: IBrowser): Promise<Record<string, number>> => {
  const { processInfo } = await window.browser<{ processInfo: IProcessTime[] }>(
    'SystemInfo.getProcessInfo',
  );
  const byRole: Record<string, number> = {};
  processInfo.forEach(({ type, cpuTime }) => {
    byRole[type] = (byRole[type] ?? 0) + cpuTime;
  });
  return byRole;
};

export interface IWork {
  /** Percent of one core, by process. */
  cpu: Record<string, number>;
  /** Per second, in the page. */
  perSecond: {
    commits: number;
    layouts: number;
    styles: number;
    taskMs: number;
    scriptMs: number;
    layoutMs: number;
    styleMs: number;
  };
}

/** What the window spends while nobody touches it. */
export const readWork = async (
  window: IBrowser,
  seconds: number,
): Promise<IWork> => {
  const commits = () => window.evaluate<number>('windowCost.commits');
  const [cpuBefore, before, commitsBefore] = await Promise.all([
    cpuOf(window),
    countersOf(window),
    commits(),
  ]);
  await spend(seconds);
  const [cpuAfter, after, commitsAfter] = await Promise.all([
    cpuOf(window),
    countersOf(window),
    commits(),
  ]);
  const elapsed = after.Timestamp - before.Timestamp;
  const rate = (name: string, scale = 1) =>
    ((after[name] - before[name]) * scale) / elapsed;
  return {
    cpu: Object.fromEntries(
      Object.entries(cpuAfter).map(([role, spent]) => [
        role,
        (100 * (spent - (cpuBefore[role] ?? 0))) / elapsed,
      ]),
    ),
    perSecond: {
      commits: (commitsAfter - commitsBefore) / elapsed,
      layouts: rate('LayoutCount'),
      styles: rate('RecalcStyleCount'),
      taskMs: rate('TaskDuration', 1000),
      scriptMs: rate('ScriptDuration', 1000),
      layoutMs: rate('LayoutDuration', 1000),
      styleMs: rate('RecalcStyleDuration', 1000),
    },
  };
};

/** What moves by itself, and how often a second the page and the screen were drawn. */
export interface IMoving {
  /** Running CSS animations: name, and the class of what wears it. */
  animations: string[];
  /** Per second, by Chromium's own event names. */
  drawn: Record<string, number>;
  /** The components React ran most, a second, by the start of their source. */
  rendered: [string, number][];
  /** Who asked for a frame, a second, the same way. */
  asked: [string, number][];
}

const DRAWN = [
  'FireAnimationFrame',
  'Paint',
  'PrePaint',
  'Commit',
  'RasterTask',
  'DrawFrame',
];

export interface ITraceEvent {
  ph: string;
  pid: number;
  tid: number;
  name: string;
  /** When it began, how long it took and what it cost its thread, in µs. */
  ts: number;
  dur?: number;
  tdur?: number;
  args?: {
    name?: string;
    /** A pass over the styles, and what each selector cost in it. */
    elementCount?: number;
    selector_stats?: {
      selector_timings: {
        selector: string;
        'elapsed (us)': number;
        match_attempts: number;
        match_count: number;
        fast_reject_count: number;
      }[];
    };
    dumps?: {
      process_totals?: { private_footprint_bytes?: string };
      allocators?: Record<
        string,
        { attrs?: { size?: { value: string }; effective_size?: unknown } }
      >;
    };
  };
}

const drain = async (window: IBrowser, handle: string): Promise<string> => {
  const { data, eof } = await window.browser<{ data: string; eof: boolean }>(
    'IO.read',
    { handle },
  );
  return eof ? data : data + (await drain(window, handle));
};

/** Records `run`'s stretch of the browser and hands back its events. */
export const traced = async (
  window: IBrowser,
  traceConfig: object,
  run: () => Promise<unknown>,
): Promise<ITraceEvent[]> => {
  await window.browser('Tracing.start', {
    transferMode: 'ReturnAsStream',
    traceConfig,
  });
  await run();
  const finished = window.next<{ stream: string }>('Tracing.tracingComplete');
  await window.browser('Tracing.end');
  const { stream } = await finished;
  const { traceEvents } = JSON.parse(await drain(window, stream)) as {
    traceEvents: ITraceEvent[];
  };
  await window.browser('IO.close', { handle: stream });
  return traceEvents;
};

export const readMoving = async (
  window: IBrowser,
  seconds: number,
): Promise<IMoving> => {
  const animations = await window.evaluate<string[]>(`[...new Set(
    document.getAnimations()
      .filter(({ playState }) => playState === 'running')
      .map((each) => (each.animationName ?? each.transitionProperty ?? 'script')
        + ' on ' + (each.effect?.target?.getAttribute?.('class') ?? each.effect?.target?.tagName ?? '?')
        + (each.effect?.pseudoElement ?? '')))].sort()`);
  const events = await traced(
    window,
    { includedCategories: ['devtools.timeline'] },
    () => spend(seconds),
  );
  await window.evaluate(
    'windowCost.renders = {}, windowCost.frames = {}, windowCost.isNaming = true',
  );
  await spend(seconds);
  await window.evaluate('windowCost.isNaming = false');
  const dearest = async (counted: 'renders' | 'frames') => {
    const counts = await window.evaluate<[string, number][]>(
      `Object.entries(windowCost.${counted})
        .sort(([, a], [, b]) => b - a).slice(0, 25)`,
    );
    return counts.map(([source, count]): [string, number] => [
      source,
      count / seconds,
    ]);
  };
  return {
    rendered: await dearest('renders'),
    asked: await dearest('frames'),
    animations,
    drawn: Object.fromEntries(
      DRAWN.map((name) => [
        name,
        events.filter((event) => event.name === name).length / seconds,
      ]),
    ),
  };
};

const ROLES: Record<string, string> = {
  Browser: 'main',
  Renderer: 'window',
  'GPU Process': 'graphics',
};

/**
 * Every process's memory after a collection, from Chromium's own accounts:
 * the private footprint, and the allocators' first level under it.
 */
export const readMemory = async (
  window: IBrowser,
): Promise<IProcessMemory[]> => {
  const traceEvents = await traced(
    window,
    {
      includedCategories: ['disabled-by-default-memory-infra'],
      memoryDumpConfig: { triggers: [] },
    },
    () =>
      window.browser('Tracing.requestMemoryDump', {
        deterministic: true,
        levelOfDetail: 'detailed',
      }),
  );
  const names = new Map<number, string>();
  const memory = new Map<number, IProcessMemory>();
  traceEvents.forEach(({ ph, pid, name, args }) => {
    if (ph === 'M' && name === 'process_name' && args?.name) {
      names.set(pid, args.name);
    }
  });
  traceEvents.forEach(({ ph, pid, args }) => {
    if (ph !== 'v' || !args?.dumps) {
      return;
    }
    const said = names.get(pid) ?? `process ${pid}`;
    const entry = memory.get(pid) ?? {
      role: ROLES[said] ?? said,
      privateMb: 0,
      parts: {},
    };
    const footprint = args.dumps.process_totals?.private_footprint_bytes;
    if (footprint !== undefined) {
      entry.privateMb = parseInt(footprint, 16) / MB;
    }
    Object.entries(args.dumps.allocators ?? {}).forEach(([part, { attrs }]) => {
      // Two levels say which of an allocator's heaps grew; deeper is noise.
      if (part.split('/').length <= 2 && attrs?.size !== undefined) {
        entry.parts[part] = parseInt(attrs.size.value, 16) / MB;
      }
    });
    memory.set(pid, entry);
  });
  return [...memory.values()].sort((a, b) => b.privateMb - a.privateMb);
};
