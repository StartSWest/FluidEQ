/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { readStored, writeStored } from '../utils/graphStorage';
import {
  areBundledLooksKnown,
  isBundledLook,
  watchLookStore,
} from './lookStoreState';
import { wearWindowTheme, wornWindowTheme } from './wornLooks';

/**
 * THE THEME FLUIDEQ OPENS WEARING (Ivan, 2026-12-17: "I want this as a
 * default theme ... when the users install new app or even after they
 * update 2.6 or any other we wear this theme", "users can clear it as the
 * other and back to old default no dressing"). Put on once, at the first
 * launch of a FluidEQ that brings it, a new install's or an update's, as if
 * it had been chosen; from then on it is a theme like any other, and its ×
 * in the Look column takes it off for good (`takeOffWindowTheme`), back to
 * the window's own look. A window that already wears another theme keeps
 * it. "Reset all settings" forgets that it was put on (its key is under
 * `fluideq.windowTheme`, a setting), so the window wears it again.
 *
 * It comes with the app (`main/plus/bundledLooks.ts`): a build without its
 * file wears nothing, and puts it on the first time a build with it opens.
 */

/** Blued Steel, the variation of Chronograph that comes with the app. */
const DEFAULT_THEME = 'blued-steel';
/** Written the moment it is put on, or found another theme already worn. */
const OFFERED_KEY = 'fluideq.windowTheme.default';

const wearDefaultOnce = () => {
  if (
    !areBundledLooksKnown() ||
    !isBundledLook(DEFAULT_THEME) ||
    readStored(OFFERED_KEY) !== null
  ) {
    return;
  }
  // Before wearing it: wearing it is heard here again.
  writeStored(OFFERED_KEY, 'offered');
  if (wornWindowTheme() === undefined) {
    wearWindowTheme(DEFAULT_THEME);
  }
};

watchLookStore(wearDefaultOnce);
wearDefaultOnce();
