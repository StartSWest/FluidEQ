/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What the page takes for "the window is put away" (`shell/windowAway.ts`):
 * main's word, never the browser's alone, which calls a covered window hidden
 * too; and never away while the page is seen, whatever main last said.
 */

import { WINDOW_PUT_AWAY_CHANNEL } from 'common/windowMode';

type TStore = typeof import('renderer/shell/windowAway');

let fromMain: ((isPutAway: unknown) => void) | undefined;
let answer: (state: unknown) => void = () => {};
let isHidden = false;
/** How many times main's line was listened to. */
let lines = 0;

const turns = async () => {
  for (let turn = 0; turn < 6; turn += 1) {
    await Promise.resolve();
  }
};
const sight = (hidden: boolean) => {
  isHidden = hidden;
  document.dispatchEvent(new Event('visibilitychange'));
};
/** The store as a page that has just loaded has it. */
const load = (): TStore => {
  let store: TStore | undefined;
  jest.isolateModules(() => {
    // eslint-disable-next-line global-require, @typescript-eslint/no-require-imports -- its state is the page's, begun again for each case
    store = require('renderer/shell/windowAway') as TStore;
  });
  if (!store) {
    throw new Error('the store did not load');
  }
  return store;
};

beforeEach(() => {
  fromMain = undefined;
  isHidden = false;
  lines = 0;
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    get: () => isHidden,
  });
  Object.assign(window, {
    electron: {
      ipcRenderer: {
        on: (channel: string, listener: (isPutAway: unknown) => void) => {
          if (channel === WINDOW_PUT_AWAY_CHANNEL) {
            fromMain = listener;
            lines += 1;
          }
          return () => undefined;
        },
        getWindowState: () =>
          new Promise((resolve) => {
            answer = resolve;
          }),
      },
    },
  });
});

afterEach(() => {
  Reflect.deleteProperty(window, 'electron');
  Reflect.deleteProperty(document, 'hidden');
});

it('is not away until main says so, and tells who watches each change once', () => {
  const store = load();
  const told = jest.fn();
  store.watchWindowPutAway(told);
  expect(store.isWindowPutAway()).toBe(false);

  fromMain?.(true);
  expect(store.isWindowPutAway()).toBe(true);
  fromMain?.(true);
  fromMain?.(false);
  expect(told.mock.calls).toEqual([[true], [false]]);
});

it('does not take a window that another one covers for one put away', () => {
  const store = load();
  const told = jest.fn();
  store.watchWindowPutAway(told);
  // The browser calls it hidden; main has said nothing.
  sight(true);
  expect(store.isWindowPutAway()).toBe(false);
  expect(told).not.toHaveBeenCalled();
});

it('takes main’s word for a window that starts in the tray and calls itself visible', () => {
  const store = load();
  store.watchWindowPutAway(jest.fn());
  expect(document.hidden).toBe(false);
  fromMain?.(true);
  expect(store.isWindowPutAway()).toBe(true);
});

it('asks once as it loads, and keeps what main has said meanwhile', async () => {
  const store = load();
  store.watchWindowPutAway(jest.fn());
  answer({ isPutAway: true });
  await turns();
  expect(store.isWindowPutAway()).toBe(true);

  // Control: an answer that arrives after main's own word changes nothing.
  const later = load();
  later.watchWindowPutAway(jest.fn());
  fromMain?.(false);
  answer({ isPutAway: true });
  await turns();
  expect(later.isWindowPutAway()).toBe(false);
});

it('reads a main that says nothing of it as a window that is up', async () => {
  const store = load();
  store.watchWindowPutAway(jest.fn());
  answer({ mode: 'app' });
  await turns();
  expect(store.isWindowPutAway()).toBe(false);
});

it('is never away while the page is seen, and is again once it is not', () => {
  const store = load();
  const told = jest.fn();
  store.watchWindowPutAway(told);
  fromMain?.(true);
  sight(true);
  expect(told.mock.calls).toEqual([[true]]);

  // In sight, and main's "back" never came.
  sight(false);
  expect(store.isWindowPutAway()).toBe(false);
  // Out of sight with main still saying away: it is.
  sight(true);
  expect(store.isWindowPutAway()).toBe(true);
  expect(told.mock.calls).toEqual([[true], [false], [true]]);
});

it('listens to main once, however many watch', () => {
  const store = load();
  const first = jest.fn();
  const second = jest.fn();
  store.watchWindowPutAway(first);
  store.watchWindowPutAway(second);
  expect(lines).toBe(1);
  fromMain?.(true);
  expect(first).toHaveBeenCalledTimes(1);
  expect(second).toHaveBeenCalledTimes(1);
});

it('stops telling who no longer watches', () => {
  const store = load();
  const told = jest.fn();
  const forget = store.watchWindowPutAway(told);
  forget();
  fromMain?.(true);
  expect(told).not.toHaveBeenCalled();
});
