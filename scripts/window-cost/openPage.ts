/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IBrowser } from './browser';
import type { IServer, IWindowStart } from './server';

/** The look on the graph, as the window keeps it. */
export const LOOK = "localStorage.getItem('fluideq-graph-style')";

const settled = async (window: IBrowser) => {
  await window.evaluate('windowCost.startFrames()');
  await window.evaluate('windowCost.stopFrames(60)');
};

const loaded = async (window: IBrowser, method: string, asked: object) => {
  const load = window.next('Page.loadEventFired');
  await window.page(method, asked);
  await load;
};

/**
 * Until the first opening has put on the theme FluidEQ comes with, where this
 * window has one to put on (`--looks`).
 */
const DRESSED = `(async () => {
  const packs = await (await fetch('/looks/index.json')).json();
  for (const began = performance.now();
    packs.length > 0 && localStorage.getItem('fluideq.windowTheme.default') === null; ) {
    if (performance.now() - began > 20000) throw new Error('no theme was put on');
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
})()`;

/**
 * The window opened in the state asked for.
 *
 * A look on the graph takes two openings. The first of all puts on the theme
 * FluidEQ comes with, and its graph over whatever was there: a visualizer
 * seeded into it was never the one measured. So the look is chosen after the
 * theme, as anybody chooses it, and the window is opened again with it on.
 */
export const openPage = async (
  window: IBrowser,
  server: IServer,
  start: IWindowStart,
) => {
  await loaded(window, 'Page.navigate', { url: server.address(start) });
  if (start.look === undefined) {
    return;
  }
  await window.evaluate(DRESSED);
  await window.evaluate(
    `localStorage.setItem('fluideq-graph-style', ${JSON.stringify(start.look)})`,
  );
  await loaded(window, 'Page.reload', {});
  await settled(window);
  const look = await window.evaluate<string>(LOOK);
  if (look !== start.look) {
    throw new Error(`The graph was asked for ${start.look} and has ${look}`);
  }
};
