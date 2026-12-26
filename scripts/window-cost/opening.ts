/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import fs from 'fs';
import path from 'path';
import { openBrowser, stepAside, type IBrowser } from './browser';
import BUILT from './built';
import { openLibrary } from './library';
import { spend, traced, type ITraceEvent } from './readings';
import { serve } from './server';

/**
 * What the window does while it opens, once `measure.ts` has said how long it
 * takes: its passes over the styles and the selectors they spent it on, and
 * a profile of its script for `spentBy.ts`. Two openings, because Chromium's
 * account of its selectors slows the script it would be profiled with.
 *
 *   ts-node scripts/window-cost/opening.ts --dist <folder> --out <folder> [--gpu]
 */

const option = (name: string): string | undefined => {
  const at = process.argv.indexOf(`--${name}`);
  return at === -1 ? undefined : process.argv[at + 1];
};

const DIST = path.resolve(
  option('dist') ?? path.join(__dirname, '../../release/app/dist/renderer'),
);
const OUT = path.resolve(option('out') ?? path.join(BUILT, 'opening'));

interface ISelectorTime {
  selector: string;
  'elapsed (us)': number;
  match_attempts: number;
  match_count: number;
  fast_reject_count: number;
}

const settled = async (window: IBrowser, address: string) => {
  const loaded = window.next('Page.loadEventFired');
  await window.page('Page.navigate', { url: address });
  await loaded;
  await window.evaluate('windowCost.startFrames()');
  await window.evaluate('windowCost.stopFrames(30)');
};

const printStyles = (events: readonly ITraceEvent[]) => {
  const passes = events
    .filter(({ name, dur = 0 }) => name === 'UpdateLayoutTree' && dur > 1000)
    .sort((a, b) => a.ts - b.ts);
  process.stdout.write('\nPasses over the styles of more than 1 ms\n');
  passes.forEach(({ dur = 0, args }) =>
    process.stdout.write(
      `${(dur / 1000).toFixed(1).padStart(8)} ms  ${args?.elementCount ?? '?'} elements\n`,
    ),
  );
  const spent = new Map<string, ISelectorTime>();
  events.forEach(({ name, args }) => {
    if (name !== 'SelectorStats') {
      return;
    }
    args?.selector_stats?.selector_timings.forEach((timing) => {
      const so = spent.get(timing.selector);
      if (!so) {
        spent.set(timing.selector, { ...timing });
        return;
      }
      so['elapsed (us)'] += timing['elapsed (us)'];
      so.match_attempts += timing.match_attempts;
      so.match_count += timing.match_count;
      so.fast_reject_count += timing.fast_reject_count;
    });
  });
  const all = [...spent.values()].sort(
    (a, b) => b['elapsed (us)'] - a['elapsed (us)'],
  );
  const total = all.reduce((sum, each) => sum + each['elapsed (us)'], 0);
  process.stdout.write(
    `\n${all.length} selectors asked, ${(total / 1000).toFixed(0)} ms between them\n` +
      '      ms   asked  matched  selector\n',
  );
  all
    .slice(0, 60)
    .forEach((each) =>
      process.stdout.write(
        `${(each['elapsed (us)'] / 1000).toFixed(2).padStart(8)} ${String(each.match_attempts).padStart(7)} ${String(each.match_count).padStart(8)}  ${each.selector.slice(0, 150)}\n`,
      ),
    );
  fs.writeFileSync(
    path.join(OUT, 'selectors.json'),
    JSON.stringify(all, undefined, 1),
  );
};

const run = async () => {
  stepAside();
  fs.mkdirSync(OUT, { recursive: true });
  const library = openLibrary();
  const server = await serve(DIST, library, option('looks'));
  const inWindow = async (read: (window: IBrowser) => Promise<void>) => {
    const window = await openBrowser({
      isOnGpu: process.argv.includes('--gpu'),
      port: server.port,
      width: 1920,
      height: 1080,
    });
    try {
      await read(window);
    } finally {
      await window.close();
    }
  };
  try {
    await inWindow(async (window) => {
      const events = await traced(
        window,
        {
          includedCategories: [
            'devtools.timeline',
            'disabled-by-default-devtools.timeline',
            'disabled-by-default-blink.debug',
          ],
        },
        async () => {
          await settled(window, server.address({}));
          await spend(1);
        },
      );
      printStyles(events);
    });
    await inWindow(async (window) => {
      await window.page('Profiler.enable');
      await window.page('Profiler.setSamplingInterval', { interval: 500 });
      await window.page('Profiler.start');
      await settled(window, server.address({}));
      const { profile } = await window.page<{ profile: object }>(
        'Profiler.stop',
      );
      fs.writeFileSync(
        path.join(OUT, 'opening.cpuprofile'),
        JSON.stringify(profile),
      );
    });
  } finally {
    await server.close();
    library.close();
  }
};

run().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.stack : error}\n`);
  process.exitCode = 1;
});
