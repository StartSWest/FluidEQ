/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { readStored, writeStored } from '../utils/graphStorage';
import {
  areBundledLooksKnown,
  defaultThemeId,
  isDefaultThemeKnown,
  learnDefaultTheme,
  ownedLookPack,
  watchLookStore,
} from './lookStoreState';
import {
  DEFAULT_THEME,
  DEFAULT_THEME_ID_KEY,
  DEFAULT_THEME_KEY,
  DEFAULT_THEME_REMOVED,
} from './defaultThemeKeys';
import { noteDefaultColours, ownChoicesOver } from './ownChoices';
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
 *
 * Which theme it is can change (Ivan, 2026-12-21: "que lo cambie desde el
 * admin cuando quiera"; `main/plus/defaultLook.ts`): a window still wearing
 * the last default puts on the new one, under whatever its member has chosen
 * over the last (`ownChoices.ts`). One that wears another theme, or whose
 * member took the default off, is left as it is.
 */

const wearDefault = () => {
  const id = defaultThemeId();
  const pack = ownedLookPack(id);
  if (!areBundledLooksKnown() || !isDefaultThemeKnown() || pack === undefined) {
    return;
  }
  const said = readStored(DEFAULT_THEME_KEY);
  if (said === DEFAULT_THEME_REMOVED) {
    return;
  }
  const last = readStored(DEFAULT_THEME_ID_KEY) ?? DEFAULT_THEME;
  const worn = wornWindowTheme();
  // Before wearing it: wearing it is heard here again.
  if (said === null) {
    writeStored(DEFAULT_THEME_KEY, 'offered');
  }
  if (last !== id) {
    writeStored(DEFAULT_THEME_ID_KEY, id);
  }
  if (said === null && worn === undefined) {
    wearWindowTheme(id, 'store');
  } else if (said !== null && last !== id && worn === last) {
    const putBack = ownChoicesOver(last, ownedLookPack(last));
    wearWindowTheme(id, 'store');
    putBack();
  }
  if (wornWindowTheme() === id) {
    noteDefaultColours(pack);
  }
};

watchLookStore(wearDefault);
wearDefault();
learnDefaultTheme().catch(() => undefined);
