/**
 * @jest-environment node
 */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * When main calls the window put away (`main/windowAway.ts`): minimised or in
 * the tray, and never while it has not been put on the screen yet, which
 * every launch begins as.
 */

import {
  isWindowPutAway,
  watchWindowPutAway,
  type IAwayWindow,
} from '../../../main/windowAway';

type TEvent = Parameters<IAwayWindow['on']>[0];

/** A window that answers what it is set to, and says what it is told to. */
const fakeWindow = (isVisible = false) => {
  const heard = new Map<TEvent, () => void>();
  const now = { isMinimized: false, isVisible, isDestroyed: false };
  const window: IAwayWindow = {
    isMinimized: () => now.isMinimized,
    isVisible: () => now.isVisible,
    isDestroyed: () => now.isDestroyed,
    on: (event, listener) => heard.set(event, listener),
  };
  return {
    window,
    now,
    emit: (event: TEvent) => heard.get(event)?.(),
  };
};

it('does not call a window away before its launch is settled', () => {
  const { window } = fakeWindow();
  // Made unseen, as every window is until its page has drawn.
  expect(isWindowPutAway(window)).toBe(false);
  // Control: the same window, settled, is away.
  watchWindowPutAway(window, jest.fn());
  expect(isWindowPutAway(window)).toBe(true);
});

it('says a window that starts in the tray is away, at once', () => {
  const { window } = fakeWindow();
  const say = jest.fn();
  watchWindowPutAway(window, say);
  expect(say.mock.calls).toEqual([[true]]);
});

it('says nothing of a window that was shown, until it is put away', () => {
  const { window, now, emit } = fakeWindow(true);
  const say = jest.fn();
  watchWindowPutAway(window, say);
  expect(say).not.toHaveBeenCalled();
  emit('show');
  expect(say).not.toHaveBeenCalled();

  now.isMinimized = true;
  emit('minimize');
  expect(say.mock.calls).toEqual([[true]]);
  now.isMinimized = false;
  emit('restore');
  expect(say.mock.calls).toEqual([[true], [false]]);

  // Closed to the tray, and opened from it.
  now.isVisible = false;
  emit('hide');
  now.isVisible = true;
  emit('show');
  expect(say.mock.calls).toEqual([[true], [false], [true], [false]]);
});

it('does not call a window back that is shown while still minimised', () => {
  const { window, now, emit } = fakeWindow(true);
  const say = jest.fn();
  watchWindowPutAway(window, say);
  now.isMinimized = true;
  emit('minimize');
  // The tray opens it: shown, and not yet up from the taskbar.
  emit('show');
  expect(say.mock.calls).toEqual([[true]]);
  now.isMinimized = false;
  emit('restore');
  expect(say.mock.calls).toEqual([[true], [false]]);
});

it('reads it again as the window takes the keyboard', () => {
  const { window, now, emit } = fakeWindow(true);
  const say = jest.fn();
  watchWindowPutAway(window, say);
  now.isVisible = false;
  emit('hide');
  // Back by a way neither `show` nor `restore` reported.
  now.isVisible = true;
  emit('focus');
  expect(say.mock.calls).toEqual([[true], [false]]);
});

it('is watched once, however often it is asked', () => {
  const { window, now, emit } = fakeWindow(true);
  const first = jest.fn();
  const second = jest.fn();
  watchWindowPutAway(window, first);
  watchWindowPutAway(window, second);
  now.isVisible = false;
  emit('hide');
  expect(first).toHaveBeenCalledTimes(1);
  expect(second).not.toHaveBeenCalled();
});

it('never calls a window that is gone away', () => {
  const { window, now } = fakeWindow();
  watchWindowPutAway(window, jest.fn());
  now.isDestroyed = true;
  expect(isWindowPutAway(window)).toBe(false);
});
