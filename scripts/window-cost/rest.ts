/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import path from 'path';
import { openBrowser, stepAside, type IBrowser } from './browser';
import type { IDrawings } from './harness/drawings';
import inTurn from './inTurn';
import { openLibrary } from './library';
import { spend } from './readings';
import { serve } from './server';

/**
 * What an eye could tell of a window at rest: how evenly the pet and the
 * graph are drawn in silence, and how soon the first drawing comes when the
 * music does. A loop that sleeps between frames has to answer both as one
 * that is awake does.
 *
 *   ts-node scripts/window-cost/rest.ts --dist <folder> [--gpu] [--turns 6]
 *
 * `--alone` and `--between` shorten its silences, to try the bench itself:
 * nothing is at rest that soon.
 */

const option = (name: string): string | undefined => {
  const at = process.argv.indexOf(`--${name}`);
  return at === -1 ? undefined : process.argv[at + 1];
};

const DIST = path.resolve(
  option('dist') ?? path.join(__dirname, '../../release/app/dist/renderer'),
);
const TURNS = Number(option('turns') ?? 6);
/** Past every rest there is: a scene's ten seconds, the pet's thirty. */
const ALONE = Number(option('alone') ?? 50);
/** Past a scene's rest, with some to spare. */
const BETWEEN = Number(option('between') ?? 14);

const timed = async (
  window: IBrowser,
  during: () => Promise<unknown>,
): Promise<IDrawings> => {
  await window.evaluate(
    'Object.assign(windowDrawings, { scene: [], pet: [], heard: [], isTiming: true })',
  );
  await during();
  return window.evaluate<IDrawings>(
    '(windowDrawings.isTiming = false, windowDrawings)',
  );
};

const at = (sorted: readonly number[], share: number) =>
  sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))];

const printGaps = (name: string, moments: readonly number[]) => {
  const gaps = moments
    .slice(1)
    .map((moment, index) => moment - moments[index])
    .sort((a, b) => a - b);
  if (gaps.length === 0) {
    process.stdout.write(`${name}: not drawn\n`);
    return;
  }
  const mean = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
  const spread = Math.sqrt(
    gaps.reduce((sum, gap) => sum + (gap - mean) ** 2, 0) / gaps.length,
  );
  process.stdout.write(
    `${name}: ${gaps.length + 1} drawn, a gap of ${mean.toFixed(1)} ms give or take ${spread.toFixed(1)}; ` +
      `shortest ${gaps[0].toFixed(1)}, one in ten over ${at(gaps, 0.9).toFixed(1)}, longest ${gaps[gaps.length - 1].toFixed(1)}\n`,
  );
};

const run = async () => {
  stepAside();
  const library = openLibrary();
  const server = await serve(DIST, library, option('looks'));
  const window = await openBrowser({
    isOnGpu: process.argv.includes('--gpu'),
    port: server.port,
    width: 1920,
    height: 1080,
  });
  try {
    const loaded = window.next('Page.loadEventFired');
    await window.page('Page.navigate', { url: server.address({}) });
    await loaded;
    await spend(ALONE);
    const still = await timed(window, () => spend(10));
    process.stdout.write(`Left alone ${ALONE} s, then watched for 10\n`);
    printGaps('  the pet', still.pet);
    printGaps('  the graph', still.scene);

    process.stdout.write('\nMusic after a silence, ms\n');
    await inTurn(
      Array.from({ length: TURNS }, (_, turn) => turn),
      async () => {
        let played = 0;
        const woken = await timed(window, async () => {
          played = await window.evaluate<number>('windowSound.play()');
          await spend(1.5);
        });
        await window.evaluate('windowSound.hush()');
        const [heard] = woken.heard as (number | undefined)[];
        if (heard === undefined) {
          throw new Error('The capture never heard the music.');
        }
        const after = woken.scene.filter((moment) => moment >= heard);
        process.stdout.write(
          `  heard ${(heard - played).toFixed(0)} after it began, ${
            after.length === 0
              ? 'and no graph drawn for it'
              : `drawn ${(after[0] - heard).toFixed(1)} after that; ${after.filter((moment) => moment < heard + 500).length} drawings in the first half second`
          }\n`,
        );
        await spend(BETWEEN);
      },
    );
    const errors = await window.evaluate<string[]>('windowCost.errors');
    if (errors.length > 0) {
      throw new Error(errors.join('\n'));
    }
  } finally {
    await window.close();
    await server.close();
    library.close();
  }
};

run().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.stack : error}\n`);
  process.exitCode = 1;
});
