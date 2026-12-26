/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { ACTIONS, feel, type IFelt } from './actions';
import { openBrowser, stepAside, type IBrowser } from './browser';
import BUILT from './built';
import inTurn from './inTurn';
import { openLibrary } from './library';
import { openPage } from './openPage';
import {
  countersOf,
  readMemory,
  readWork,
  readMoving,
  spend,
  type IMoving,
  type IProcessMemory,
  type IWork,
} from './readings';
import { serve, type IWindowStart } from './server';
import { said, spreadOf } from './spread';
import { readProfile, readThreads, type TThreads } from './spent';
import { press, ROUND, STATES, tab } from './states';

/**
 * What FluidEQ's window costs, from the files an installer ships: memory by
 * process, work at rest and with music, and how long it makes somebody wait.
 * See README.md for what each number is and is not.
 */

const ROOT = path.resolve(__dirname, '../..');

const option = (name: string): string | undefined => {
  const at = process.argv.indexOf(`--${name}`);
  return at === -1 ? undefined : process.argv[at + 1];
};
const has = (name: string) => process.argv.includes(`--${name}`);

const DIST = path.resolve(
  option('dist') ?? path.join(ROOT, 'release/app/dist/renderer'),
);
const RUNS = Number(option('runs') ?? 5);
const SECONDS = Number(option('seconds') ?? 5);
const ROUNDS = Number(option('rounds') ?? 20);
const ONLY = option('only')?.toLowerCase().split(',');
/** A picture of each state, and where its processor time went: folders. */
const SHOTS = option('shots');
const PROFILES = option('profile');
const OUT = path.resolve(option('out') ?? path.join(BUILT, 'result.json'));
/**
 * In software every pixel is a processor's work: a full-HD window kept twenty
 * cores busy. The smaller one draws the same things, and what is compared is
 * always one size with itself.
 */
const SIZE = has('gpu')
  ? { width: 1920, height: 1080 }
  : { width: 1280, height: 800 };

export interface IOpening {
  readyMs: number;
  scriptMs: number;
  compileMs: number;
  layoutMs: number;
  styleMs: number;
}

export interface IPageSize {
  heapMb: number;
  nodes: number;
  listeners: number;
}

const fileNameOf = (state: string) => state.replace(/[^\w]+/g, '-');

/** `name` in the folder an option names, which is made if it is not there. */
const keep = (folder: string, name: string, data: string | Buffer) => {
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, name), data);
};

/** The dialogs and notices up, so a state is what its name says. */
const OPEN = `[...document.querySelectorAll('[role="dialog"], [role="alertdialog"], dialog[open], .compact-frame')]
  .filter((each) => each.checkVisibility())
  .map((each) => (each.getAttribute('aria-label') ?? each.innerText ?? '').trim().slice(0, 60))`;

export interface IResult {
  dist: string;
  taken: string;
  computer: { cpu: string; memoryGb: number; freeGb: number; onGpu: boolean };
  /** `waitingMb`: styles linked and not read until a page needs them. */
  files: { scriptMb: number; styleMb: number; waitingMb: number };
  /** How busy the rest of the PC was in each run, percent of all of it. */
  otherLoad: number[];
  opening: IOpening[];
  states: Record<
    string,
    {
      memory: IProcessMemory[];
      work: IWork;
      moving: IMoving;
      page: IPageSize;
      open: string[];
      /** By thread, with `--profile`. */
      threads?: TThreads;
    }[]
  >;
  felt: Record<string, IFelt[]>;
  rounds: IPageSize[][];
  /** What the page asked of main and nobody answers, and what went wrong in it. */
  unanswered: string[];
  errors: string[];
}

const pageSize = async (window: IBrowser): Promise<IPageSize> => {
  // Twice: what the first collection finalises, the second gives back.
  await window.page('HeapProfiler.collectGarbage');
  await window.page('HeapProfiler.collectGarbage');
  const { JSHeapUsedSize, Nodes, JSEventListeners } = await countersOf(window);
  return {
    heapMb: JSHeapUsedSize / 1024 / 1024,
    nodes: Nodes,
    listeners: JSEventListeners,
  };
};

/** The share of all processors nobody was using over `run`. */
const loadDuring = async <T>(run: () => Promise<T>): Promise<[T, number]> => {
  const total = () =>
    os.cpus().reduce(
      (sum, { times }) => ({
        idle: sum.idle + times.idle,
        all:
          sum.all +
          times.idle +
          times.user +
          times.sys +
          times.irq +
          times.nice,
      }),
      { idle: 0, all: 0 },
    );
  const before = total();
  const value = await run();
  const after = total();
  return [
    value,
    100 * (1 - (after.idle - before.idle) / (after.all - before.all)),
  ];
};

const began = Date.now();
/** Where the run is, on the error stream so a result can be piped. */
const say = (what: string) =>
  process.stderr.write(
    `${((Date.now() - began) / 1000).toFixed(0).padStart(4)} s  ${what}\n`,
  );

const isWanted = (name: string) =>
  !ONLY || ONLY.some((part) => name.toLowerCase().includes(part));

const buildBridge = () => {
  const built = spawnSync(
    process.execPath,
    [
      require.resolve('webpack-cli/bin/cli.js'),
      '--config',
      path.join(__dirname, 'webpack.config.ts'),
    ],
    {
      cwd: ROOT,
      stdio: 'inherit',
      env: {
        ...process.env,
        NODE_ENV: 'production',
        TS_NODE_TRANSPILE_ONLY: 'true',
      },
    },
  );
  if (built.status !== 0) {
    throw new Error("Main's stand-in did not build.");
  }
};

/** The styles the window's page links: read as it opens, and waiting. */
const linkedStyles = (): { read: string[]; waiting: string[] } => {
  const page = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
  const links = Array.from(page.matchAll(/<link [^>]*>/g), ([link]) => ({
    file: /href="?([^"\s>]+\.css)/.exec(link)?.[1],
    isWaiting: /\sdisabled\b/.test(link),
  }));
  const files = (isWaiting: boolean) =>
    links.flatMap((link) =>
      link.file && link.isWaiting === isWaiting ? [link.file] : [],
    );
  return { read: files(false), waiting: files(true) };
};

const run = async () => {
  stepAside();
  if (!has('skip-build')) {
    buildBridge();
  }
  const library = openLibrary();
  const server = await serve(DIST, library, option('looks'));
  const sizeMb = (...files: string[]) =>
    files.reduce(
      (sum, file) => sum + fs.statSync(path.join(DIST, file)).size,
      0,
    ) /
    1024 /
    1024;
  const styles = linkedStyles();
  const result: IResult = {
    dist: DIST,
    taken: new Date().toISOString(),
    computer: {
      cpu: os.cpus()[0].model,
      memoryGb: Math.round(os.totalmem() / 1024 ** 3),
      freeGb: Math.round(os.freemem() / 1024 ** 3),
      onGpu: has('gpu'),
    },
    files: {
      scriptMb: sizeMb('renderer.js'),
      styleMb: sizeMb(...styles.read),
      waitingMb: sizeMb(...styles.waiting),
    },
    otherLoad: [],
    opening: [],
    states: {},
    felt: {},
    rounds: [],
    unanswered: [],
    errors: [],
  };

  /** A browser of its own for each reading, closed whatever happens in it. */
  const inWindow = async <T>(
    start: IWindowStart,
    read: (window: IBrowser) => Promise<T>,
  ): Promise<T> => {
    const window = await openBrowser({
      executable: option('chrome'),
      isOnGpu: has('gpu'),
      port: server.port,
      ...SIZE,
    });
    try {
      await openPage(window, server, start);
      await window.evaluate('windowCost.startFrames()');
      await window.evaluate('windowCost.stopFrames(30)');
      const counters = await countersOf(window);
      // Two openings are behind a look that was chosen.
      if (start.look === undefined) {
        result.opening.push({
          readyMs: await window.evaluate<number>('windowCost.readyAt ?? -1'),
          scriptMs: counters.ScriptDuration * 1000,
          compileMs: counters.V8CompileDuration * 1000,
          layoutMs: counters.LayoutDuration * 1000,
          styleMs: counters.RecalcStyleDuration * 1000,
        });
      }
      const value = await read(window);
      const said = await window.evaluate<{
        unanswered: string[];
        errors: string[];
      }>(
        '({ unanswered: [...(self.fluidEqHarness?.unanswered ?? [])], errors: windowCost.errors })',
      );
      result.unanswered = [
        ...new Set([...result.unanswered, ...said.unanswered]),
      ].sort();
      result.errors = [...new Set([...result.errors, ...said.errors])];
      // Kept as it goes: a run cut short still has what it had read.
      fs.mkdirSync(path.dirname(OUT), { recursive: true });
      fs.writeFileSync(OUT, `${JSON.stringify(result, undefined, 1)}\n`);
      return value;
    } finally {
      await window.close();
    }
  };

  try {
    for (let turn = 0; turn < RUNS; turn += 1) {
      const [, load] = await loadDuring(async () => {
        await inTurn(
          STATES.filter((state) => isWanted(state.name)),
          ({ name, start, reach, aloneFor = 0 }) =>
            inWindow(start, async (window) => {
              say(`${name}: open`);
              await reach?.(window);
              await spend(aloneFor);
              // What an arrival sets off is over before the rest is read.
              await readWork(window, SECONDS);
              const work = await readWork(window, SECONDS);
              if (SHOTS) {
                const { data } = await window.page<{ data: string }>(
                  'Page.captureScreenshot',
                  { format: 'png' },
                );
                keep(
                  SHOTS,
                  `${fileNameOf(name)}.png`,
                  Buffer.from(data, 'base64'),
                );
              }
              const moving = await readMoving(window, Math.min(SECONDS, 3));
              say(`${name}: its memory`);
              const memory = await readMemory(window);
              const page = await pageSize(window);
              const open = await window.evaluate<string[]>(OPEN);
              // Last: looking this closely costs something itself.
              const threads = PROFILES
                ? await readThreads(window, SECONDS)
                : undefined;
              if (PROFILES) {
                keep(
                  PROFILES,
                  `${fileNameOf(name)}.cpuprofile`,
                  JSON.stringify(await readProfile(window, SECONDS)),
                );
              }
              (result.states[name] ??= []).push({
                memory,
                work,
                moving,
                page,
                open,
                threads,
              });
            }),
        );
        if (isWanted('felt')) {
          await inWindow({ music: true }, async (window) => {
            await inTurn(ACTIONS, async (action) => {
              say(action.name);
              (result.felt[action.name] ??= []).push(
                await feel(window, action),
              );
            });
          });
        }
      });
      result.otherLoad.push(load);
    }

    if (isWanted('rounds')) {
      await inWindow({ music: true, plus: true }, async (window) => {
        const sizes: IPageSize[] = [await pageSize(window)];
        for (let round = 0; round < ROUNDS; round += 1) {
          say(`round ${round + 1} of ${ROUNDS}`);
          await inTurn(ROUND, async (place) => {
            await window.evaluate('windowCost.startFrames()');
            await press(window, tab(place));
            await window.evaluate('windowCost.stopFrames()');
          });
          sizes.push(await pageSize(window));
        }
        result.rounds.push(sizes);
      });
    }
  } finally {
    // Whatever happened in it: a server left listening is a process left
    // running with the library's file open.
    await server.close();
    library.close();
  }
  return result;
};

const print = (result: IResult) => {
  const line = (...cells: string[]) =>
    process.stdout.write(`| ${cells.join(' | ')} |\n`);
  const { computer, files, otherLoad, opening } = result;
  process.stdout.write(
    `${computer.cpu}, ${computer.memoryGb} GB (${computer.freeGb} free), ${computer.onGpu ? 'its graphics card' : 'software graphics'}\n` +
      `script ${files.scriptMb.toFixed(2)} MB, styles ${files.styleMb.toFixed(2)} MB (${files.waitingMb.toFixed(2)} more with its pages); PC busy ${said(spreadOf(otherLoad.length ? otherLoad : [0]))} %\n\n`,
  );
  const of = <T>(rows: readonly T[], pick: (row: T) => number) =>
    said(spreadOf(rows.map(pick)));
  if (opening.length > 0) {
    line('opening, ms', 'painted', 'script', 'compile', 'style', 'layout');
    line('---', '---', '---', '---', '---', '---');
    line(
      `${opening.length} openings`,
      of(opening, ({ readyMs }) => readyMs),
      of(opening, ({ scriptMs }) => scriptMs),
      of(opening, ({ compileMs }) => compileMs),
      of(opening, ({ styleMs }) => styleMs),
      of(opening, ({ layoutMs }) => layoutMs),
    );
    process.stdout.write('\n');
  }
  line(
    'state',
    'window MB',
    'graphics MB',
    'JS heap MB',
    'nodes',
    'window %',
    'graphics %',
    'commits/s',
    'styles/s',
    'layouts/s',
  );
  line(...Array.from({ length: 10 }, () => '---'));
  Object.entries(result.states).forEach(([name, rows]) => {
    const memoryOf =
      (role: string) =>
      ({ memory }: (typeof rows)[number]) =>
        memory.find((each) => each.role === role)?.privateMb ?? 0;
    line(
      name,
      of(rows, memoryOf('window')),
      of(rows, memoryOf('graphics')),
      of(rows, ({ page }) => page.heapMb),
      of(rows, ({ page }) => page.nodes),
      of(rows, ({ work }) => work.cpu.renderer ?? 0),
      of(rows, ({ work }) => work.cpu.GPU ?? 0),
      of(rows, ({ work }) => work.perSecond.commits),
      of(rows, ({ work }) => work.perSecond.styles),
      of(rows, ({ work }) => work.perSecond.layouts),
    );
  });
  process.stdout.write('\n');
  line(
    'what moves by itself',
    'drawn a second',
    'animations running',
    'dialogs up',
  );
  line('---', '---', '---', '---');
  Object.entries(result.states).forEach(([name, [{ moving, open }]]) =>
    line(
      name,
      Object.entries(moving.drawn)
        .map(([what, rate]) => `${what} ${rate.toFixed(0)}`)
        .join(', '),
      moving.animations.join('; ') || 'none',
      open.join('; ') || 'none',
    ),
  );
  process.stdout.write('\n');
  Object.entries(result.states).forEach(([name, [{ threads }]]) => {
    if (threads) {
      process.stdout.write(
        `${name}, percent of a core by thread: ${threads
          .slice(0, 14)
          .map(([thread, percent]) => `${thread} ${percent.toFixed(1)}`)
          .join(', ')}\n\n`,
      );
    }
  });
  line('felt, ms', 'answer', 'longest gap', 'longest frame', 'work');
  line('---', '---', '---', '---', '---');
  Object.entries(result.felt).forEach(([name, rows]) =>
    line(
      name,
      of(rows, ({ answerMs }) => answerMs),
      of(rows, ({ longestGapMs }) => longestGapMs),
      of(rows, ({ longestFrameMs }) => longestFrameMs),
      of(rows, ({ workMs }) => workMs),
    ),
  );
  if (result.errors.length > 0) {
    process.stdout.write(
      `\nWENT WRONG IN THE PAGE, so its numbers are not a window's:\n${result.errors.join('\n')}\n`,
    );
  }
  result.rounds.forEach((sizes) => {
    process.stdout.write('\n');
    line('round of every page', 'JS heap MB', 'nodes', 'listeners');
    line('---', '---', '---', '---');
    sizes.forEach(({ heapMb, nodes, listeners }, round) => {
      if (round % 5 === 0 || round === 1 || round === sizes.length - 1) {
        line(
          String(round),
          heapMb.toFixed(1),
          String(nodes),
          String(listeners),
        );
      }
    });
  });
};

if (require.main === module) {
  run()
    .then(print)
    .catch((error: unknown) => {
      process.stderr.write(`${error instanceof Error ? error.stack : error}\n`);
      process.exitCode = 1;
    });
}
