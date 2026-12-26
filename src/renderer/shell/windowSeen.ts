/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { WINDOW_SEEN_CHANNEL } from 'common/windowMode';
import { afterNextFrame } from '../player/windowModeStore';

/**
 * Tells main each time the page starts being seen: at launch, back from the
 * taskbar, out from behind another window (`WINDOW_SEEN_CHANNEL` says what
 * for). Said once a frame of it is on the screen: Chromium gives a page that
 * is seen again its own normal priority on the way, and would undo what is
 * asked before that.
 */
const watchWindowSeen = (): (() => void) => {
  const say = async () => {
    if (document.hidden) {
      return;
    }
    await afterNextFrame();
    window.electron?.ipcRenderer.sendMessage(WINDOW_SEEN_CHANNEL, []);
  };
  document.addEventListener('visibilitychange', say);
  say();
  return () => document.removeEventListener('visibilitychange', say);
};

export default watchWindowSeen;
