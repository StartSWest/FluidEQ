/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IBrowser } from './browser';
import { spend, traced } from './readings';

/**
 * Where the processor's time goes, once a state is known to be dear: which
 * of Chromium's threads spent it, and which functions of the page's script.
 * Both slow what they look at a little, so they are read apart from the rest
 * and only when asked for (`--profile`).
 */

/** Percent of one core, by process and thread, the dearest first. */
export type TThreads = [string, number][];

const PROCESSES: Record<string, string> = {
  Browser: 'browser',
  Renderer: 'window',
  'GPU Process': 'graphics',
};

/** Chromium numbers the threads of a pool; the pool is what is of interest. */
const poolOf = (thread: string) => thread.replace(/[\d/]+$/, '');

export const readThreads = async (
  window: IBrowser,
  seconds: number,
): Promise<TThreads> => {
  const events = await traced(
    window,
    { includedCategories: ['toplevel'] },
    () => spend(seconds),
  );
  const processes = new Map<number, string>();
  const threads = new Map<string, string>();
  events.forEach(({ ph, pid, tid, name, args }) => {
    if (ph !== 'M' || !args?.name) {
      return;
    }
    if (name === 'process_name') {
      processes.set(pid, PROCESSES[args.name] ?? args.name);
    } else if (name === 'thread_name') {
      threads.set(`${pid}/${tid}`, poolOf(args.name));
    }
  });
  const spent = new Map<string, number>();
  // A task that runs a loop of its own holds the tasks of that loop: only
  // the outer one counts, or they would be counted twice.
  const until = new Map<string, number>();
  events
    .filter(({ ph, tdur }) => ph === 'X' && tdur !== undefined)
    .sort((a, b) => a.ts - b.ts)
    .forEach(({ pid, tid, ts, dur = 0, tdur = 0 }) => {
      const at = `${pid}/${tid}`;
      if (ts < (until.get(at) ?? 0)) {
        return;
      }
      until.set(at, ts + dur);
      const name = `${processes.get(pid) ?? pid}: ${threads.get(at) ?? tid}`;
      spent.set(name, (spent.get(name) ?? 0) + tdur);
    });
  return [...spent]
    .map(([name, us]): [string, number] => [name, us / 1e4 / seconds])
    .filter(([, percent]) => percent >= 0.1)
    .sort(([, a], [, b]) => b - a);
};

/**
 * The page's main thread sampled every half millisecond, as DevTools writes
 * it: `spentBy.ts` says which of the app's functions the time went to.
 */
export const readProfile = async (
  window: IBrowser,
  seconds: number,
): Promise<object> => {
  await window.page('Profiler.enable');
  await window.page('Profiler.setSamplingInterval', { interval: 500 });
  await window.page('Profiler.start');
  await spend(seconds);
  const { profile } = await window.page<{ profile: object }>('Profiler.stop');
  await window.page('Profiler.disable');
  return profile;
};
