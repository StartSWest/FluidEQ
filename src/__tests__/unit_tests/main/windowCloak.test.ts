/**
 * @jest-environment node
 */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The window off the screen for as long as anything wants it there
 * (`main/windowCloak.ts`): a switch between the app and the player and a
 * return from being put away each say their own reason, and the window is
 * seen when none is left.
 */

jest.mock('../../../main/windowDwm', () => ({
  setWindowCloaked: jest.fn(() => true),
}));

/* eslint-disable import/first */
import type { BrowserWindow } from 'electron';
import {
  cloakWindow,
  createWindowCloak,
  isWindowCloaked,
  watchWindowCloak,
} from '../../../main/windowCloak';
import { setWindowCloaked } from '../../../main/windowDwm';
/* eslint-enable import/first */

const made = ({ takes = true } = {}) => {
  const set = jest.fn((isOn: boolean) => isOn && takes);
  const changed = jest.fn();
  return { cloak: createWindowCloak(set, changed), set, changed };
};

it('takes the window off the screen for a reason and puts it back when that reason ends', () => {
  const { cloak, set, changed } = made();
  expect(cloak.isOn()).toBe(false);
  expect(cloak.hold('return', true)).toBe(true);
  expect(cloak.isOn()).toBe(true);
  expect(cloak.hold('return', false)).toBe(false);
  expect(cloak.isOn()).toBe(false);
  expect(set.mock.calls).toEqual([[true], [false]]);
  // Whoever stands round the window is told of each.
  expect(changed).toHaveBeenCalledTimes(2);
});

it('keeps it off the screen until the last reason ends', () => {
  const { cloak, set, changed } = made();
  // Back from the tray into a window that then switches to the player.
  cloak.hold('return', true);
  cloak.hold('switch', true);
  cloak.hold('return', false);
  expect(cloak.isOn()).toBe(true);
  expect(set.mock.calls).toEqual([[true]]);
  expect(changed).toHaveBeenCalledTimes(1);

  cloak.hold('switch', false);
  expect(cloak.isOn()).toBe(false);
  expect(set.mock.calls).toEqual([[true], [false]]);
  expect(changed).toHaveBeenCalledTimes(2);
});

it('does nothing for a reason said twice, or ended when it was never said', () => {
  const { cloak, set, changed } = made();
  cloak.hold('switch', false);
  expect(set).not.toHaveBeenCalled();
  cloak.hold('switch', true);
  cloak.hold('switch', true);
  expect(set).toHaveBeenCalledTimes(1);
  cloak.hold('switch', false);
  cloak.hold('switch', false);
  expect(set.mock.calls).toEqual([[true], [false]]);
  expect(changed).toHaveBeenCalledTimes(2);
});

it('holds nothing where the cloak does not take', () => {
  const { cloak, set, changed } = made({ takes: false });
  expect(cloak.hold('return', true)).toBe(false);
  expect(cloak.isOn()).toBe(false);
  expect(changed).not.toHaveBeenCalled();
  // And nothing is taken off that was never put on.
  cloak.hold('return', false);
  expect(set.mock.calls).toEqual([[true]]);
});

describe('each window has one', () => {
  const windowOf = () => ({}) as BrowserWindow;

  it('is cloaked through Windows’ own switch, and known to whoever asks', () => {
    const one = windowOf();
    const other = windowOf();
    const watcher = jest.fn();
    watchWindowCloak(watcher);
    expect(isWindowCloaked(one)).toBe(false);

    expect(cloakWindow(one, 'return', true)).toBe(true);
    expect(setWindowCloaked).toHaveBeenLastCalledWith(one, true);
    expect(isWindowCloaked(one)).toBe(true);
    expect(isWindowCloaked(other)).toBe(false);
    expect(watcher).toHaveBeenCalledTimes(1);

    cloakWindow(one, 'return', false);
    expect(setWindowCloaked).toHaveBeenLastCalledWith(one, false);
    expect(isWindowCloaked(one)).toBe(false);
    expect(watcher).toHaveBeenCalledTimes(2);
  });
});
