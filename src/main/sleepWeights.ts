/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * WHAT EACH SLEEP GAVE BACK, IN ONE LINE OF THE LOG: the window's page, the
 * graphics and all of FluidEQ, as they stood when the page was about to be
 * let go and as they stand with the window asleep. What a FluidEQ weighs is
 * made of that copy's theme, scene and library: a page of 290 MB on a bench
 * was one of 890 in a real window (2026-12-27), and nothing on the bench
 * could say so.
 *
 * With the graphics process ended (`graphicsRest.ts`) the second reading is
 * taken once another is up in its place: before, the line would say there is
 * none.
 *
 * What a process has asked for as its own, where Windows says it, and what it
 * has in memory elsewhere: not the column Task Manager opens on, which is
 * smaller.
 */

export interface IWeighedProcess {
  type: string;
  pid: number;
  /** In kilobytes, both. */
  memory: { privateBytes?: number; workingSetSize: number };
}

export interface ISleepWeightsDeps {
  /** Every process of FluidEQ's that Electron knows. */
  processes: () => readonly IWeighedProcess[];
  /** The one the window's page runs in now. */
  pagePid: () => number | undefined;
  log: (message: string) => void;
}

export interface ISleepWeights {
  /** The window's page is about to be let go. */
  leaving: () => void;
  /** The window sleeps, and what it still holds is what it will hold. */
  asleep: () => void;
}

const megabytesIn = (processes: readonly IWeighedProcess[]): number =>
  Math.round(
    processes.reduce(
      (sum, { memory }) => sum + (memory.privateBytes ?? memory.workingSetSize),
      0,
    ) / 1024,
  );

export const createSleepWeights = ({
  processes,
  pagePid,
  log,
}: ISleepWeightsDeps): ISleepWeights => {
  const weigh = (): string => {
    const all = processes();
    const page = pagePid();
    return [
      `page ${megabytesIn(all.filter(({ pid }) => pid === page))}`,
      `graphics ${megabytesIn(all.filter(({ type }) => type === 'GPU'))}`,
      `all ${megabytesIn(all)}`,
    ].join(', ');
  };
  let before: string | undefined;

  return {
    leaving: () => {
      before = weigh();
    },
    asleep: () => {
      if (before !== undefined) {
        log(`MB held as the window slept: ${before}; now ${weigh()}.`);
        before = undefined;
      }
    },
  };
};
