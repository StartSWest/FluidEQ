/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { holdWindow } from '../../shell/useWindowHold';

/**
 * Plays a deck, with the window held from the asking until it plays or is
 * refused. Nothing else says "playing" before the deck does, and a window put
 * away with nothing to do lets its page go: pressed on the taskbar, Play had
 * the page back, was asked of the deck, and went with the page.
 */
const playDeck = (element: HTMLMediaElement): void => {
  const letGo = holdWindow('library');
  element
    .play()
    .catch(() => undefined)
    .finally(letGo);
};

export default playDeck;
