/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The page asleep (`shell/pageRest.ts`): it asks main what is wanted as soon
 * as it listens, shows the picture it is given, and wakes on main's word or
 * on being seen or touched, whichever comes first, once.
 */

import {
  WINDOW_REST_PICTURE_CHANNEL,
  WINDOW_REST_READY_CHANNEL,
  WINDOW_REST_SHOWN_CHANNEL,
  WINDOW_WAKE_CHANNEL,
  WINDOW_WOKE_CHANNEL,
} from 'common/windowMode';
import {
  dropRestPicture,
  isPageAsleep,
  sleepUntilWoken,
} from 'renderer/shell/pageRest';

const PICTURE = 'data:image/jpeg;base64,AAAA';

const heard = new Map<string, (...args: unknown[]) => void>();
const stopped: string[] = [];
const sent: string[] = [];
let isHidden = true;
let decoded: Promise<void> = Promise.resolve();

const turns = async () => {
  for (let turn = 0; turn < 6; turn += 1) {
    await Promise.resolve();
  }
};
const fromMain = (channel: string, ...args: unknown[]) =>
  heard.get(channel)?.(...args);
const picture = () => document.getElementById('window-rest-picture');
/** The sleep begun, and whether it has ended. */
const asleep = () => {
  const state = { isWoken: false };
  sleepUntilWoken()
    .then(() => {
      state.isWoken = true;
      return undefined;
    })
    .catch(() => undefined);
  return state;
};

beforeEach(() => {
  heard.clear();
  stopped.length = 0;
  sent.length = 0;
  isHidden = true;
  decoded = Promise.resolve();
  document.body.replaceChildren();
  window.history.replaceState(null, '', '/index.html?windowMode=player&rest=1');
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    get: () => isHidden,
  });
  // jsdom opens no pictures.
  Object.assign(HTMLImageElement.prototype, { decode: () => decoded });
  Object.assign(window, {
    electron: {
      ipcRenderer: {
        on: (channel: string, listener: (...args: unknown[]) => void) => {
          heard.set(channel, listener);
          return () => {
            stopped.push(channel);
            heard.delete(channel);
          };
        },
        sendMessage: (channel: string) => sent.push(channel),
      },
    },
  });
});

afterEach(() => {
  // One left asleep by its test would wake in the next one, and speak there.
  fromMain(WINDOW_WAKE_CHANNEL);
  Reflect.deleteProperty(window, 'electron');
  Reflect.deleteProperty(document, 'hidden');
});

it('knows it was loaded to sleep by its address, and the app by its own', () => {
  expect(isPageAsleep()).toBe(true);
  window.history.replaceState(null, '', '/index.html?windowMode=player');
  expect(isPageAsleep()).toBe(false);
});

it('asks main what is wanted once it listens, and stays asleep until told', async () => {
  const state = asleep();
  await turns();
  expect(sent).toEqual([WINDOW_REST_READY_CHANNEL]);
  // Listening before it asked: the answer cannot come to nobody.
  expect([...heard.keys()].sort()).toEqual(
    [WINDOW_REST_PICTURE_CHANNEL, WINDOW_WAKE_CHANNEL].sort(),
  );
  expect(state.isWoken).toBe(false);
});

it('shows the picture it is given over everything, and says once it is drawn', async () => {
  asleep();
  fromMain(WINDOW_REST_PICTURE_CHANNEL, PICTURE);
  expect(picture()?.getAttribute('src')).toBe(PICTURE);
  expect(picture()?.style.pointerEvents).toBe('none');
  await turns();
  expect(sent).toEqual([WINDOW_REST_READY_CHANNEL, WINDOW_REST_SHOWN_CHANNEL]);
  // Given again, it is not laid twice.
  fromMain(WINDOW_REST_PICTURE_CHANNEL, PICTURE);
  expect(document.querySelectorAll('img')).toHaveLength(1);
});

it('shows nothing where main has no picture, or one that cannot be opened', async () => {
  asleep();
  fromMain(WINDOW_REST_PICTURE_CHANNEL, '');
  expect(picture()).toBeNull();

  decoded = Promise.reject(new Error('not a picture'));
  fromMain(WINDOW_REST_PICTURE_CHANNEL, PICTURE);
  await turns();
  expect(picture()).toBeNull();
  expect(sent).toEqual([WINDOW_REST_READY_CHANNEL]);
});

it('wakes on main’s word: stops listening, and a reload opens the app', async () => {
  const state = asleep();
  fromMain(WINDOW_REST_PICTURE_CHANNEL, PICTURE);
  fromMain(WINDOW_WAKE_CHANNEL);
  await turns();
  expect(state.isWoken).toBe(true);
  expect(stopped.sort()).toEqual(
    [WINDOW_REST_PICTURE_CHANNEL, WINDOW_WAKE_CHANNEL].sort(),
  );
  expect(window.location.search).toBe('?windowMode=player');
  // The picture stays over the app until the app has drawn itself.
  expect(picture()).not.toBeNull();
  // Main told it: it does not tell main back.
  expect(sent).not.toContain(WINDOW_WOKE_CHANNEL);

  dropRestPicture();
  expect(picture()).toBeNull();
});

it('wakes by itself as it comes into sight, and says so', async () => {
  const state = asleep();
  // Out of sight still: an event of nothing changing wakes nobody.
  document.dispatchEvent(new Event('visibilitychange'));
  await turns();
  expect(state.isWoken).toBe(false);

  isHidden = false;
  document.dispatchEvent(new Event('visibilitychange'));
  await turns();
  expect(state.isWoken).toBe(true);
  expect(sent).toEqual([WINDOW_REST_READY_CHANNEL, WINDOW_WOKE_CHANNEL]);
});

it('does not take calling itself visible for being seen', async () => {
  // A window that starts in the tray says "visible" until it is shown once.
  isHidden = false;
  const state = asleep();
  await turns();
  expect(state.isWoken).toBe(false);
});

it('wakes by itself when a pointer or a key reaches it', async () => {
  const touched = asleep();
  window.dispatchEvent(new Event('pointerdown'));
  await turns();
  expect(touched.isWoken).toBe(true);

  sent.length = 0;
  window.history.replaceState(null, '', '/index.html?rest=1');
  const typed = asleep();
  window.dispatchEvent(new Event('keydown'));
  await turns();
  expect(typed.isWoken).toBe(true);
  expect(sent).toEqual([WINDOW_REST_READY_CHANNEL, WINDOW_WOKE_CHANNEL]);
});

it('wakes once, whatever comes after', async () => {
  asleep();
  fromMain(WINDOW_WAKE_CHANNEL);
  isHidden = false;
  document.dispatchEvent(new Event('visibilitychange'));
  window.dispatchEvent(new Event('pointerdown'));
  await turns();
  expect(sent).toEqual([WINDOW_REST_READY_CHANNEL]);
});

it('is not left asleep where there is nobody to wake it', async () => {
  Reflect.deleteProperty(window, 'electron');
  const state = asleep();
  await turns();
  expect(state.isWoken).toBe(true);
});
