/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import path from 'path';
import { openBrowser, stepAside, type IBrowser } from './browser';
import inTurn from './inTurn';
import { openLibrary } from './library';
import { serve } from './server';
import { STATES, type IState } from './states';

/**
 * Whether a style still waiting for its page (`.erb/configs/
 * webpack.pageStyles.ts`) would have dressed anything already on screen. Each
 * page is opened in a window of its own, so no other page has brought its
 * styles there first, and every rule not read yet is asked what it matches:
 * a rule that matches nothing changes nothing.
 *
 *   ts-node scripts/window-cost/pageStyles.ts --dist <folder> [--gpu] [--only <word>]
 */

const option = (name: string): string | undefined => {
  const at = process.argv.indexOf(`--${name}`);
  return at === -1 ? undefined : process.argv[at + 1];
};

const DIST = path.resolve(
  option('dist') ?? path.join(__dirname, '../../release/app/dist/renderer'),
);

interface IWaiting {
  /** Rules read, and those of them that dress something. */
  read: number;
  dressing: number;
  /** Rules waiting, and those of them that would. */
  waiting: number;
  missed: string[];
}

/**
 * Run in the page. A selector is asked for without its states and its
 * pseudo-elements, so what matters only under the pointer counts as well. A
 * sheet made here and given to nothing is read and never drawn with.
 */
const ASK = `(async () => {
  const anyState = (selector) => selector
    .replace(/::[\\w-]+(?:\\([^()]*\\))?/g, ':is(*)')
    .replace(/:(?!is|not|where|has|nth|lang|dir)[a-z-]+(?![\\w(-])/g, ':is(*)');
  const matches = (selector) => document.querySelector(anyState(selector)) !== null;
  const rulesOf = (list) => [...list].flatMap((rule) =>
    rule instanceof CSSStyleRule ? [rule]
      : rule.cssRules && !(rule instanceof CSSKeyframesRule) ? rulesOf(rule.cssRules) : []);
  const motionsOf = (list) => [...list].filter((rule) => rule instanceof CSSKeyframesRule).map(({ name }) => name);
  const links = [...document.querySelectorAll('link[rel="stylesheet"]')];
  const read = links.filter((link) => !link.disabled).flatMap((link) => [...link.sheet.cssRules]);
  const waiting = [];
  for (const link of links.filter((each) => each.disabled)) {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(await (await fetch(link.href)).text());
    waiting.push(...sheet.cssRules);
  }
  const known = new Set(motionsOf(read));
  const moving = new Set([...document.querySelectorAll('*')].flatMap((each) =>
    ['', '::before', '::after'].flatMap((part) => getComputedStyle(each, part).animationName.split(', '))));
  return {
    read: rulesOf(read).length,
    dressing: rulesOf(read).filter((rule) => matches(rule.selectorText)).length,
    waiting: rulesOf(waiting).length,
    missed: [
      ...rulesOf(waiting).map((rule) => rule.selectorText).filter(matches),
      ...motionsOf(waiting).filter((name) => moving.has(name) && !known.has(name)).map((name) => '@keyframes ' + name),
    ],
  };
})()`;

/** A window left on one page, which it opens on: that page's styles alone. */
const pageState = (place: string): IState => ({
  name: `page: ${place}`,
  start: {
    music: true,
    plus: true,
    settings: { 'fluideq.workspaceTab': place },
  },
});

const PLACES: readonly IState[] = [
  ...STATES.filter(({ name }) =>
    [
      'just opened, quiet',
      'EQ, a scene on the graph',
      'compact player',
    ].includes(name),
  ),
  ...[
    'presets',
    'convolution',
    'games',
    'mic',
    'config',
    'dsp',
    'share',
    'community',
    'forum',
    'video',
    'library',
    'karaoke',
  ].map(pageState),
  {
    name: "dialog: What's New",
    start: { settings: { 'fluideq.featureTourDismissed': '0.0.0' } },
  },
  {
    name: 'dialog: Help',
    start: {},
    reach: async (window) => {
      const each = { key: 'F1', windowsVirtualKeyCode: 112 };
      await window.page('Input.dispatchKeyEvent', {
        type: 'rawKeyDown',
        ...each,
      });
      await window.page('Input.dispatchKeyEvent', { type: 'keyUp', ...each });
    },
  },
];

const settle = async (window: IBrowser, frames: number) => {
  await window.evaluate('windowCost.startFrames()');
  await window.evaluate(`windowCost.stopFrames(${frames})`);
};

const run = async () => {
  stepAside();
  const library = openLibrary();
  const server = await serve(DIST, library, option('looks'));
  let missed = 0;
  let fallen = 0;
  try {
    const wanted = PLACES.filter(({ name }) =>
      name.includes(option('only') ?? ''),
    );
    await inTurn(wanted, async ({ name, start, reach }) => {
      const window = await openBrowser({
        isOnGpu: process.argv.includes('--gpu'),
        port: server.port,
        width: 1280,
        height: 800,
      });
      try {
        const loaded = window.next('Page.loadEventFired');
        await window.page('Page.navigate', { url: server.address(start) });
        await loaded;
        await settle(window, 30);
        await reach?.(window);
        await settle(window, 30);
        // A page that fell over has nothing on it to miss a style.
        const errors = await window.evaluate<string[]>('windowCost.errors');
        if (errors.length > 0) {
          fallen += 1;
          process.stdout.write(
            `${name.padEnd(26)} NOT ASKED, it fell over: ${errors[0].split('\n')[0]}\n`,
          );
          return;
        }
        const found = await window.evaluate<IWaiting>(ASK);
        missed += found.missed.length;
        process.stdout.write(
          `${name.padEnd(26)} ${String(found.read).padStart(6)} read, ${found.dressing} of them dressing something; ${found.waiting} waiting, ${found.missed.length} of them missed\n${found.missed
            .slice(0, 10)
            .map((each) => `    ${each.slice(0, 160)}\n`)
            .join('')}`,
        );
      } finally {
        await window.close();
      }
    });
  } finally {
    await server.close();
    library.close();
  }
  if (missed > 0 || fallen > 0) {
    process.exitCode = 1;
  }
};

run().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.stack : error}\n`);
  process.exitCode = 1;
});
