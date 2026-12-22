/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { DEFAULT_THEME_GRAPH_KEY } from '../store/defaultThemeKeys';
import { defaultThemeId } from '../store/lookStoreState';
import { allowDrawnStyle } from './drawnStyles';
import { readStored, writeStored } from './graphStorage';
import { storeLookId } from './storeGraphLooks';

/**
 * WHOSE CHOICE THE GRAPH'S LOOK IS. The default theme brings a graph that the
 * scene engine draws, and it goes on by itself, at a first launch or with an
 * update. On a computer that cannot draw it the analyzer stands in
 * (`GraphTrace`), and a card saying so would open FluidEQ with a failure of
 * something nobody asked for. So the look last chosen by hand is kept, and
 * the default theme's graph is the app's own until it is that one.
 */

/** Whether the look is on because the app put it there, not the member. */
export const isLookTheApps = (lookId: string): boolean =>
  lookId === storeLookId(defaultThemeId()) &&
  readStored(DEFAULT_THEME_GRAPH_KEY) !== lookId;

/**
 * A look put on by hand (`chooseGraphLook`, the arrows). The default theme's,
 * set aside without a word until now, is tried again: whoever asks for it
 * sees it, or is told why not.
 */
export const noteLookChosen = (lookId: string) => {
  const wasTheApps = isLookTheApps(lookId);
  writeStored(DEFAULT_THEME_GRAPH_KEY, lookId);
  if (wasTheApps) {
    allowDrawnStyle(lookId);
  }
};
