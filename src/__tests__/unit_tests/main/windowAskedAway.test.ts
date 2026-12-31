/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Something asked of a window put away whose page sleeps, the way Next is
 * asked from the taskbar: the page is had back, told, and not let go again on
 * the word it had said before it was told. The page's keeper and who decides,
 * joined as main joins them.
 */

import { WINDOW_REST_KEEP_CHANNEL } from '../../../common/windowMode';
import { createWindowPage, type IWindowPage } from '../../../main/windowPage';
import {
  createWindowUnload,
  type IWindowUnload,
} from '../../../main/windowUnload';

const ASK = 'an-asking';
const APP = 'file:///app/index.html';
const SLEEPER = 'data:text/html;charset=utf-8,asleep';
let page: IWindowPage;
let unload: IWindowUnload;
// The page keeps the picture it is given, and the window reports where it is.
const send = jest.fn((channel: string, ..._args: unknown[]) => {
  if (channel === WINDOW_REST_KEEP_CHANNEL) {
    page.pictureKept(true);
  }
});
const loadURL = jest.fn((url: string) => {
  page.navigating(url);
  page.navigated(url);
  return Promise.resolve();
});

const turns = async () => {
  for (let turn = 0; turn < 12; turn += 1) {
    // eslint-disable-next-line no-await-in-loop -- one turn after another, on purpose
    await Promise.resolve();
  }
};
/** The page's word, as main hears it: its arrival first. */
const pageSays = async (holds: 'library'[], answered = 0) => {
  page.arrived();
  unload.pageSaid(holds, answered);
  await turns();
};
const askings = () =>
  send.mock.calls
    .filter(([channel]) => channel === ASK)
    .map(([, n]) => Number(n));

beforeEach(async () => {
  send.mockClear();
  loadURL.mockClear();
  page = createWindowPage({
    contents: {
      send,
      loadURL,
      isDestroyed: () => false,
      setBackgroundThrottling: () => undefined,
      capturePage: () =>
        Promise.resolve({ isEmpty: () => true, toJPEG: () => Buffer.from('') }),
    },
    appUrl: () => APP,
    sleeperUrl: () => SLEEPER,
    endPageWork: () => Promise.resolve(),
    isAway: () => true,
    isMinimized: () => true,
    isQuitting: () => false,
    onTold: () => send(ASK, unload.asked()),
    log: () => undefined,
  });
  unload = createWindowUnload({
    unload: () => {
      page.letGo().catch(() => undefined);
    },
    stay: () => page.stay(),
    log: () => undefined,
  });
  await pageSays([]);
  unload.putAway(true);
  await pageSays([]);
  unload.pageLeft();
});

it('wakes the page for a press and waits for what came of it', async () => {
  expect(page.isAsleep()).toBe(true);
  page.toApp('taskbar', 'next');
  expect(loadURL).toHaveBeenLastCalledWith(APP);
  loadURL.mockClear();

  await pageSays([]);
  expect(send.mock.calls.slice(-2)).toEqual([
    ['taskbar', 'next'],
    [ASK, askings()[0]],
  ]);
  expect(loadURL).not.toHaveBeenCalled();
  await pageSays(['library'], askings()[0]);
  expect(loadURL).not.toHaveBeenCalled();
  // Control: the song over, the page goes as it always did.
  await pageSays([], askings()[0]);
  expect(loadURL.mock.calls).toEqual([[SLEEPER]]);
});

it('keeps a page that takes something up while it is on its way out', async () => {
  page.toApp('taskbar', 'toggle');
  await pageSays([]);
  loadURL.mockClear();
  unload.pageSaid([], askings()[0]);
  // On its way, and the next word crosses it.
  unload.pageSaid(['library'], askings()[0]);
  await turns();
  expect(loadURL).not.toHaveBeenCalled();
  expect(page.isAsleep()).toBe(false);
});
