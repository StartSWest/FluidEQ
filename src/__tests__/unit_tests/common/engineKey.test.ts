/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The on/off key as the sound core is given it: Windows' own numbers for
 * the key the listener picked. The core decides a second time which keys
 * may be held at all (`native/core/src/keys.cpp`), and its test
 * (`core_keys_test.cpp`, "which keys may be held") holds the same keys to
 * the same answers as this table, one for one: a key this side offers and
 * that side refuses would be a key that can be picked and never works.
 */

import { engineKeyProblem, hotKeyOf } from '../../../common/engineKey';

const ALT = 1;
const CONTROL = 2;
const SHIFT = 4;
const WIN = 8;

describe('the on/off key in Windows’ numbers', () => {
  it.each([
    // A key with a real modifier.
    ['Control+E', CONTROL, 0x45],
    ['Super+9', WIN, 0x39],
    ['Control+Alt+F5', CONTROL + ALT, 0x74],
    // Keys nothing types with stand alone.
    ['F13', 0, 0x7c],
    ['Shift+F24', SHIFT, 0x87],
    // Every modifier at once, and the two ends of each run of keys.
    ['Control+Alt+Shift+Super+F1', CONTROL + ALT + SHIFT + WIN, 0x70],
    ['Control+A', CONTROL, 0x41],
    ['Control+Z', CONTROL, 0x5a],
    ['Control+0', CONTROL, 0x30],
    ['Control+Shift+E', CONTROL + SHIFT, 0x45],
  ])('%s is held as modifiers %i and key %i', (accelerator, modifiers, key) => {
    expect(engineKeyProblem(accelerator)).toBeUndefined();
    expect(hotKeyOf(accelerator)).toEqual({ modifiers, key });
  });

  it.each([
    // E and Shift+E are typing; F5 and Shift+F12 are other programs' keys.
    ['E', 'modifier'],
    ['Shift+E', 'modifier'],
    ['F5', 'modifier'],
    ['Shift+F12', 'modifier'],
    // Control+Alt+E is AltGr+E: the euro sign, with Shift added too.
    ['Control+Alt+E', 'altgr'],
    ['Control+Alt+Shift+9', 'altgr'],
    // Not a key FluidEQ offers, or not written the one way a key is.
    ['Control+Space', 'invalid'],
    ['Control+MediaNextTrack', 'invalid'],
    ['Alt+Control+E', 'invalid'],
    ['Control+Control+E', 'invalid'],
    ['Control+F25', 'invalid'],
    ['', 'invalid'],
  ])('%s is no key to hold: %s', (accelerator, problem) => {
    expect(engineKeyProblem(accelerator)).toBe(problem);
    expect(hotKeyOf(accelerator)).toBeUndefined();
  });
});
