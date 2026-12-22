/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import path from 'path';
import { openBrowser, stepAside, type IBrowser } from './browser';
import inTurn from './inTurn';
import { openLibrary } from './library';
import { readMemory, type IProcessMemory } from './readings';
import { serve } from './server';

/**
 * What trying one visualizer after another leaves in memory. The window goes
 * through them as somebody does with the space bar, each until it is drawn,
 * back over the same ones, and last to the graph's own style. A second window
 * goes as many steps through styles alone and ends on the same one: a window
 * open for minutes grows by itself, and only the difference is the scenes'.
 *
 *   ts-node scripts/window-cost/scenes.ts --dist <folder> [--scenes 12] [--every 4] [--gpu] [--keep]
 *
 * `--keep` is its control: no scene's worker is ever ended, and the memory has
 * to climb with each. Without the card a scene is drawn by Windows' own
 * software driver: the window's memory compares, the graphics process's only
 * with itself.
 */

const option = (name: string): string | undefined => {
  const at = process.argv.indexOf(`--${name}`);
  return at === -1 ? undefined : process.argv[at + 1];
};

const DIST = path.resolve(
  option('dist') ?? path.join(__dirname, '../../release/app/dist/renderer'),
);
const SCENES = Number(option('scenes') ?? 12);
const EVERY = Number(option('every') ?? 4);
/** Parts smaller than this moved with the run, not with the scenes. */
const PART_MB = 1.5;

const of = (memory: readonly IProcessMemory[], role: string) =>
  memory.find((each) => each.role === role);

const FRAME = 'new Promise((resolve) => requestAnimationFrame(resolve))';
const LOOK = "localStorage.getItem('fluideq-graph-style')";

/**
 * The look on the graph, once the scene after `last` has drawn and faded in
 * over it: the one before is let go two frames after that.
 */
const shown = (last: number) => `(async () => {
  for (const began = performance.now(); windowDrawings.drawers <= ${last}; ) {
    if (performance.now() - began > 20000) throw new Error('no scene drew on ' + ${LOOK});
    await ${FRAME};
  }
  await Promise.all(document.getAnimations()
    .filter((each) => each.effect?.target?.tagName === 'CANVAS')
    .map((each) => each.finished.catch(() => undefined)));
  for (let turn = 0; turn < 4; turn += 1) await ${FRAME};
  return ${LOOK};
})()`;

/** A dump now and then comes without a process's parts: asked for again. */
const read = async (window: IBrowser): Promise<IProcessMemory[]> => {
  const memory = await readMemory(window);
  const isWhole = ['window', 'graphics'].every(
    (role) => Object.keys(of(memory, role)?.parts ?? {}).length > 0,
  );
  return isWhole ? memory : read(window);
};

const rested = async (window: IBrowser) => {
  await window.evaluate('windowCost.startFrames()');
  await window.evaluate('windowCost.stopFrames(60)');
};

const space = async (window: IBrowser, isBack: boolean) => {
  const key = {
    key: ' ',
    code: 'Space',
    windowsVirtualKeyCode: 32,
    modifiers: isBack ? 2 : 0,
  };
  await window.page('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...key });
  await window.page('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
};

const print = (when: string, memory: readonly IProcessMemory[]) => {
  const mb = (role: string) => of(memory, role)?.privateMb.toFixed(1);
  const workers = of(memory, 'window')?.parts['v8/workers'] ?? 0;
  process.stdout.write(
    `${when.padEnd(34)} window ${mb('window')} MB (its workers' script ${workers.toFixed(1)}), graphics ${mb('graphics')} MB\n`,
  );
};

/** The parts of a process that grew, the dearest first. */
const printGrown = (
  role: string,
  before: readonly IProcessMemory[],
  after: readonly IProcessMemory[],
) => {
  const was = of(before, role)?.parts ?? {};
  const grown = Object.entries(of(after, role)?.parts ?? {})
    // A part's own pieces are named by numbers that mean nothing outside.
    .filter(([part]) => !/[\dA-F]{8,}/i.test(part) && part !== 'global')
    .map(([part, mb]): [string, number] => [part, mb - (was[part] ?? 0)])
    .filter(([, mb]) => Math.abs(mb) >= PART_MB)
    .sort(([, a], [, b]) => b - a)
    .map(([part, mb]) => `${part} ${mb.toFixed(1)}`);
  process.stdout.write(`  ${role}: ${grown.join(', ') || 'nothing'}\n`);
};

const run = async () => {
  stepAside();
  const library = openLibrary();
  const server = await serve(DIST, library, option('looks'));
  const inWindow = async <T>(
    style: string,
    look: (window: IBrowser) => Promise<T>,
  ): Promise<T> => {
    const window = await openBrowser({
      isOnGpu: process.argv.includes('--gpu'),
      canDrawScenes: true,
      port: server.port,
      width: 1280,
      height: 800,
    });
    try {
      if (process.argv.includes('--keep')) {
        await window.page('Page.addScriptToEvaluateOnNewDocument', {
          source:
            'window.keptWorkers = []; Worker.prototype.terminate = function () { keptWorkers.push(this); };',
        });
      }
      const loaded = window.next('Page.loadEventFired');
      await window.page('Page.navigate', {
        url: server.address({
          music: true,
          plus: true,
          scenes: SCENES,
          settings: {
            'fluideq-graph-style': style,
            // By hand, and nothing prepared ahead.
            'fluideq-graph-auto-cycle-seconds': '0',
          },
        }),
      });
      await loaded;
      await rested(window);
      const answer = await look(window);
      const errors = await window.evaluate<string[]>('windowCost.errors');
      if (errors.length > 0) {
        process.stdout.write(`WENT WRONG: ${errors.slice(0, 3).join('\n')}\n`);
        process.exitCode = 1;
      }
      return answer;
    } finally {
      await window.close();
    }
  };
  try {
    const tried = await inWindow(
      'premium:window-cost-lights',
      async (window) => {
        await window.evaluate(shown(0));
        print('the first scene', await read(window));
        const seen = new Set<string>();
        const steps = Array.from({ length: SCENES - 1 }, (_, at) => at + 1);
        const through = (isBack: boolean, name: string) =>
          inTurn(steps, async (at) => {
            const last = await window.evaluate<number>(
              'windowDrawings.drawers',
            );
            await space(window, isBack);
            seen.add(await window.evaluate<string>(shown(last)));
            if (at % EVERY === 0 || at === steps.length) {
              print(`${name}, ${at} of ${steps.length}`, await read(window));
            }
          });
        await through(false, 'on through them');
        await through(true, 'back over the same');
        process.stdout.write(`${seen.size} different scenes drawn\n`);
        // Before the first scene stands a style of the graph's own.
        await space(window, true);
        await rested(window);
        return {
          look: await window.evaluate<string>(LOOK),
          memory: await read(window),
        };
      },
    );
    print(`then ${tried.look}`, tried.memory);
    const never = await inWindow(tried.look, async (window) => {
      await inTurn(
        Array.from({ length: 2 * (SCENES - 1) }, (_, at) => at),
        async (at) => {
          await space(window, at < SCENES - 1);
          await rested(window);
        },
      );
      const look = await window.evaluate<string>(LOOK);
      if (look !== tried.look) {
        throw new Error(`The styles ended on ${look}`);
      }
      return read(window);
    });
    print('as many steps through styles', never);
    process.stdout.write('left behind by the scenes, MB\n');
    printGrown('window', never, tried.memory);
    printGrown('graphics', never, tried.memory);
  } finally {
    await server.close();
    library.close();
  }
};

run().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.stack : error}\n`);
  process.exitCode = 1;
});
